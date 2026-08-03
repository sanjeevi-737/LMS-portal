import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

const createTransporter = () => {
  if (!env.SMTP_HOST || !env.SMTP_PORT) return null;
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
};

let transporter = createTransporter();

export const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    const plain = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    logger.info(`[EMAIL::DEV] to=${to} subject="${subject}" body="${plain.slice(0, 300)}"`);
    return { dev: true };
  }
  return transporter.sendMail({ from: env.MAIL_FROM, to, subject, html });
};

const layout = (title, body) => `
<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background:#4f46e5;padding:24px 32px;">
                <h1 style="margin:0;color:#ffffff;font-size:20px;">${title}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;color:#334155;font-size:15px;line-height:1.6;">${body}</td>
            </tr>
            <tr>
              <td style="padding:24px 32px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;">
                LMS - Learn Anything, Anywhere
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

const primaryButton = (href, label) => `
  <a href="${href}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;margin:16px 0;">${label}</a>`;

export const sendVerificationEmail = async (user, token) => {
  const url = `${env.EMAIL_VERIFICATION_URL}?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;
  const body = `
    <p>Hi ${user.name},</p>
    <p>Thanks for signing up. Please confirm your email address to activate your account.</p>
    ${primaryButton(url, 'Verify Email')}
    <p style="font-size:13px;color:#64748b;">This link expires in 24 hours. If you did not create this account, you can safely ignore this email.</p>`;
  await sendEmail({ to: user.email, subject: 'Verify your email address', html: layout('Verify your email', body) });
};

export const sendPasswordResetEmail = async (user, token) => {
  const url = `${env.PASSWORD_RESET_URL}?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;
  const body = `
    <p>Hi ${user.name},</p>
    <p>We received a request to reset your password. Click below to choose a new one.</p>
    ${primaryButton(url, 'Reset Password')}
    <p style="font-size:13px;color:#64748b;">This link expires in 15 minutes. If you did not request this, you can safely ignore this email.</p>`;
  await sendEmail({ to: user.email, subject: 'Reset your password', html: layout('Reset your password', body) });
};

export const sendCourseStatusEmail = async (user, course, { status, note }) => {
  const approved = status === 'approved';
  const body = `
    <p>Hi ${user.name},</p>
    <p>${approved
      ? `Great news — your course "<strong>${course.title}</strong>" has been approved and is now live for students.`
      : `Your course "<strong>${course.title}</strong>" was not approved.`}</p>
    ${!approved && note ? `<p style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px 16px;color:#7f1d1d;">Reason: ${note}</p>` : ''}
    <p>You can review your course in the instructor portal.</p>
    ${primaryButton(`${env.CLIENT_URL}/instructor/courses/${course._id}`, 'Open Course Editor')}
    <p style="font-size:13px;color:#64748b;">No action is needed for approved courses. For rejected courses, address the reason above and resubmit.</p>`;
  await sendEmail({
    to: user.email,
    subject: approved ? 'Your course was approved' : 'Your course was not approved',
    html: layout(approved ? 'Course approved' : 'Course not approved', body),
  });
};
