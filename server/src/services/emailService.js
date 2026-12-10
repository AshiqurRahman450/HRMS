import nodemailer from 'nodemailer';
import EmailLog from '../models/EmailLog.js';
import { env } from '../config/env.js';
import { getCompanySettings } from './settingsService.js';
import { renderTemplateString } from '../utils/helpers.js';

let cachedTransporter = null;

function getTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return cachedTransporter;
}

function wrapEmailLayout(htmlContent, companyName = 'ALPHA ELEVATORS') {
  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#f4f7fa; padding:24px; color:#1e293b;">
    <div style="max-width:640px; margin:0 auto; background:#ffffff; border-radius:10px; overflow:hidden; border:1px solid #e2e8f0;">
      <div style="background:#0F2942; padding:20px 28px; border-bottom:4px solid #00B4BD;">
        <h2 style="margin:0; color:#ffffff; font-size:20px; letter-spacing:1.5px;">${companyName}</h2>
        <p style="margin:4px 0 0; color:#94a3b8; font-size:12px;">Human Resource Management System</p>
      </div>
      <div style="padding:28px; line-height:1.65; font-size:14px;">
        ${htmlContent}
      </div>
      <div style="background:#f8fafc; padding:16px 28px; border-top:1px solid #e2e8f0; font-size:11px; color:#64748b;">
        RANALPHA ELEVATORS PRIVATE LIMITED &bull; 99, A-Block, Annanagar, Anna Nagar East, Chennai 600 102.<br/>
        www.alphaelevators.in &bull; info@alphaelevators.in &bull; +91 8015129224
      </div>
    </div>
  </div>`;
}

export async function sendEmail({
  to,
  cc = '',
  subject,
  htmlBody,
  templateKey = 'custom',
  attachments = [],
  relatedCandidateRef = null,
  triggeredBy = null,
}) {
  const settings = await getCompanySettings();
  const fullHtml = wrapEmailLayout(htmlBody, settings.companyName);

  const emailLog = await EmailLog.create({
    to,
    cc,
    subject,
    templateKey,
    htmlBody: fullHtml,
    attachments: attachments.map((a) => ({ filename: a.filename, path: a.path })),
    status: 'Queued',
    attempts: 0,
    relatedCandidateRef,
    triggeredBy,
  });

  return attemptEmailDelivery(emailLog);
}

export async function sendTemplatedEmail({
  to,
  cc = '',
  templateKey,
  variables = {},
  subjectOverride = null,
  attachments = [],
  relatedCandidateRef = null,
  triggeredBy = null,
}) {
  const settings = await getCompanySettings();
  const template = settings.emailTemplates.find((t) => t.key === templateKey);
  if (!template) {
    throw new Error(`Email template "${templateKey}" not found in CompanySettings`);
  }
  const subject = subjectOverride || renderTemplateString(template.subject, variables);
  const htmlBody = renderTemplateString(template.body, variables);
  return sendEmail({
    to,
    cc,
    subject,
    htmlBody,
    templateKey,
    attachments,
    relatedCandidateRef,
    triggeredBy,
  });
}

export async function attemptEmailDelivery(emailLog) {
  const transporter = getTransporter();
  emailLog.attempts += 1;

  if (!transporter) {
    // Graceful development/sandbox mode when SMTP env vars are not configured
    emailLog.status = 'Simulated';
    emailLog.sentAt = new Date();
    emailLog.messageId = `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    emailLog.lastError = '';
    emailLog.nextRetryAt = null;
    await emailLog.save();
    console.log(`[EmailService] SIMULATED email to ${emailLog.to} | Subject: ${emailLog.subject}`);
    return emailLog;
  }

  try {
    const info = await transporter.sendMail({
      from: `"${env.SMTP_FROM_NAME}" <${env.SMTP_FROM_EMAIL}>`,
      to: emailLog.to,
      cc: emailLog.cc || undefined,
      subject: emailLog.subject,
      html: emailLog.htmlBody,
      attachments: emailLog.attachments || [],
    });

    emailLog.status = 'Sent';
    emailLog.sentAt = new Date();
    emailLog.messageId = info.messageId || '';
    emailLog.previewUrl = nodemailer.getTestMessageUrl(info) || '';
    emailLog.lastError = '';
    emailLog.nextRetryAt = null;
    await emailLog.save();
    return emailLog;
  } catch (err) {
    emailLog.status = 'Failed';
    emailLog.lastError = err.message || 'SMTP delivery failed';
    if (emailLog.attempts < emailLog.maxAttempts) {
      const backoffMinutes = emailLog.attempts * 5;
      emailLog.nextRetryAt = new Date(Date.now() + backoffMinutes * 60 * 1000);
    } else {
      emailLog.nextRetryAt = null;
    }
    await emailLog.save();
    console.error(`[EmailService] Failed email to ${emailLog.to}: ${emailLog.lastError}`);
    return emailLog;
  }
}

export async function processEmailRetries() {
  const now = new Date();
  const pending = await EmailLog.find({
    status: 'Failed',
    nextRetryAt: { $lte: now },
    $expr: { $lt: ['$attempts', '$maxAttempts'] },
  }).limit(25);

  let retried = 0;
  for (const log of pending) {
    await attemptEmailDelivery(log);
    retried += 1;
  }
  return retried;
}
