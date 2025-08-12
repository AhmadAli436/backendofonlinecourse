import Stripe from 'stripe';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import dotenv from 'dotenv';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const frontendUrl = process.env.FRONTEND_URL.replace(/\/$/, "");

const createPaymentSession = async (req, res) => {
  const { courseId } = req.body;
  try {
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ msg: 'Course not found' });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: course.title,
            },
            unit_amount: course.price * 100,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${frontendUrl}/courses/${courseId}?payment=success`,
      cancel_url: `${frontendUrl}/courses/${courseId}?payment=cancel`,
      metadata: {
        courseId: course._id.toString(),
        userId: req.user.id,
      },
    });

    // Create a pending enrollment
    await Enrollment.findOneAndUpdate(
      { student: req.user.id, course: courseId },
      { student: req.user.id, course: courseId, status: 'paid' },
      { upsert: true, new: true }
    );

    res.json({ id: session.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

const webhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error(err);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const { courseId, userId } = session.metadata;

    await Enrollment.findOneAndUpdate(
      { student: userId, course: courseId },
      { status: 'paid', enrolledAt: new Date() }
    );
  }

  res.json({ received: true });
};

export { createPaymentSession, webhook };