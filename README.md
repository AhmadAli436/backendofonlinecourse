Online Course Platform Backend
Backend API for a platform where instructors sell live online courses, with secure cloud storage (AWS S3), payment processing (Stripe), and live streaming (Mux).
Features

User authentication (register/login for instructors and students).
Instructors: Create courses, upload materials (PDFs/videos), start live streams.
Students: Purchase courses, access materials (signed URLs), join live streams (signed playback).
Secure access: JWT-based auth, enrollment checks for materials and streams.

Tech Stack

Node.js, Express, MongoDB (Mongoose), AWS S3, Stripe, Mux, JWT.

Setup Instructions
Prerequisites

Node.js v18+
MongoDB (local or MongoDB Atlas)
AWS account (for S3 bucket)
Stripe account (for payments)
Mux account (for live streaming)

 .env copy all and paste
 MONGO_URI=mongodb+srv://ahmadbaig7072:ozpaPiCR6xrViaxg@cluster0.jbyz3ed.mongodb.net/
JWT_SECRET=mye_jwt_secret
AWS_ACCESS_KEY_ID=AKIAZKRDJHYG6SVKEFUP
AWS_REGION=eu-north-1
AWS_SECRET_ACCESS_KEY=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
AWS_S3_BUCKET=myproject-data-storage-test
STRIPE_SECRET_KEY=sk_test_51RCj5mQWbXUGCfvOxC2zsn0kk6rHR8XkT77Uk2x2WJkegk76gboPwfVR6G3ueBc9fQpylXhrJgMlLxPnzPO63bMM00cyAY7zSn

STRIPE_WEBHOOK_SECRET=whsec_vNDidjpz3cxoEIXTfhCIKM5l9X6vliWY
MUX_ACCESS_TOKEN_ID=29e58d94-b4ec-477d-be0a-75a7b2652f96
MUX_ACCESS_TOKEN_SECRET=FS/QbyGmRksnx3KQO8hH3SKT30p+NY4bvFmO5+2iky8NVegzMH91Km2LCe+yqOu13w2QbDna9Dw

FRONTEND_URL=http://localhost:5173

<<<<<<<<<<<<<<<<<<<<<<<<<<<<>>>>>>>>>>>>>>>>>>>>>>>>>>>>
Installation
npm install
npm start

Runs on http://localhost:5000.
API Endpoints

Auth: POST /api/auth/register, /api/auth/login
Courses: POST /api/courses (create), POST /api/courses/:courseId/upload (upload material), GET /api/courses (list), GET /api/courses/:courseId/material/:materialId/url (get signed URL)
Payments: POST /api/payments/create-session, POST /api/payments/webhook
Streams: POST /api/streams/create, GET /api/streams/:courseId/url

Notes

Webhook endpoint (/api/payments/webhook) requires raw body; use ngrok for local testing.
Instructors use stream key in external tools (e.g., OBS) for Mux streaming.
