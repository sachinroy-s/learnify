import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

/**
 * Send a transactional email. Falls back to console logging in dev/test when SMTP is not configured.
 */
export async function sendEmail({ to, subject, html, text }) {
  const activeTransporter = getTransporter();
  if (!activeTransporter) {
    if (env.NODE_ENV === 'development') {
      console.log(`[Email Dev Fallback] To: ${to} | Subject: ${subject}\n${text || html}`);
    }
    return { mocked: true };
  }

  return activeTransporter.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });
}
