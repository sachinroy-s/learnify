# Learnify — Deployment Guide (Vercel + Render + MongoDB Atlas)

## 1. External Services Required
1. **MongoDB Atlas:** M0/M10 cluster, database user, IP allowlist (or `0.0.0.0/0` with strong credentials for Render).
2. **Cloudinary:** Cloud name, API key, API secret. Configure upload presets / authenticated delivery.
3. **Razorpay:** Test/Live Key ID, Key Secret, and Webhook Secret pointing to `https://<render-api>/api/v1/payments/webhook`.
4. **Email Provider:** SMTP / Resend / Brevo credentials for transactional emails.

## 2. Environment Variables

### Backend (`server/.env`)
- `NODE_ENV=production`
- `PORT=5000`
- `MONGO_URI=mongodb+srv://...`
- `CLIENT_URL=https://learnify.vercel.app`
- `JWT_ACCESS_SECRET=<64-char-hex>`
- `JWT_REFRESH_SECRET=<64-char-hex>`
- `JWT_ACCESS_EXPIRES_IN=15m`
- `JWT_REFRESH_EXPIRES_IN=7d`
- `CLOUDINARY_CLOUD_NAME=...`
- `CLOUDINARY_API_KEY=...`
- `CLOUDINARY_API_SECRET=...`
- `RAZORPAY_KEY_ID=...`
- `RAZORPAY_KEY_SECRET=...`
- `RAZORPAY_WEBHOOK_SECRET=...`
- `SMTP_HOST=...`, `SMTP_PORT=...`, `SMTP_USER=...`, `SMTP_PASS=...`, `EMAIL_FROM=...`

### Frontend (`client/.env`)
- `VITE_API_BASE_URL=https://<render-api>/api/v1`
- `VITE_RAZORPAY_KEY_ID=...` (public key only — never put `KEY_SECRET` in frontend)

## 3. Platform Configuration
- **Render (Backend):** Root directory `server`, Build `npm install`, Start `npm start`, Health Check `/api/v1/health`. Enable `trust proxy` in Express so `secure` cookies work behind Render's TLS terminator.
- **Vercel (Frontend):** Root directory `client`, Build `npm run build`, Output `dist`, add `vercel.json` rewrite `/* -> /index.html` for React Router SPA routing.
