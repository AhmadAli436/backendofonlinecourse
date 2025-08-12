import jwt from 'jsonwebtoken';

const protect = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ msg: 'No token' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Invalid token' });
  }
};

const instructorOnly = (req, res, next) => {
  if (req.user.role !== 'instructor') return res.status(403).json({ msg: 'Instructor access only' });
  next();
};

export { protect, instructorOnly };