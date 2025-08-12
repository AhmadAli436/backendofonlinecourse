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
