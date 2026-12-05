const nodemailer = require('nodemailer');
const path = require('path');
const dotenv = require('dotenv');

let cachedTransporter = null;
let lastSmtpConfigKey = null;

/**
 * Creates and caches the nodemailer transporter using environment variables
 */
const getTransporter = () => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    try {
      dotenv.config({ path: path.join(__dirname, '../../.env') });
    } catch (e) { }
  }

  const rawUser = (process.env.SMTP_USER || '').trim();
  const isGmailUser = rawUser.toLowerCase().includes('@gmail.com');
  const host = (process.env.SMTP_HOST || (isGmailUser ? 'smtp.gmail.com' : 'smtp.zoho.in')).trim();
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT.toString().trim(), 10) : (isGmailUser ? 587 : 465);
  const user = rawUser;
  const pass = (process.env.SMTP_PASS || '').trim().replace(/\s+/g, '');

  if (!user || !pass) {
    console.warn(`[emailService] Warning: SMTP_USER or SMTP_PASS not set (host=${host}, port=${port}).`);
  }

  const configKey = `${host}:${port}:${user}:${pass ? 'set' : 'empty'}`;
  if (cachedTransporter && lastSmtpConfigKey === configKey) {
    return cachedTransporter;
  }

  const isPort465 = port === 465;
  const transportConfig = {
    host,
    port,
    secure: isPort465,
    requireTLS: !isPort465,
    auth: { user, pass },
    tls: {
      rejectUnauthorized: false,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  };

  cachedTransporter = nodemailer.createTransport(transportConfig);
  lastSmtpConfigKey = configKey;
  return cachedTransporter;
};

const logSmtpError = (context, err, to = '') => {
  const host = (process.env.SMTP_HOST || 'unset').trim();
  const port = (process.env.SMTP_PORT || 'unset').trim();
  console.error(
    `[${context}] SMTP Error (host=${host}, port=${port}, to=${to || 'N/A'}, code=${err?.code || 'N/A'}, responseCode=${err?.responseCode || 'N/A'}, command=${err?.command || 'N/A'}):`,
    err?.message || err
  );
};

/**
 * Verifies SMTP connection configuration
 */
const verifySmtpConnection = async () => {
  try {
    const transporter = getTransporter();
    if (!transporter) return { success: false, message: 'Transporter not configured' };
    await transporter.verify();
    console.log(`[emailService] SMTP connection verified successfully (host=${process.env.SMTP_HOST || 'default'}, port=${process.env.SMTP_PORT || 'default'}).`);
    return { success: true, message: 'SMTP connection verified successfully' };
  } catch (error) {
    logSmtpError('emailService:Verify', error);
    return { success: false, error: error.message, code: error.code };
  }
};

/**
 * Helper to format date in readable format
 */
const formatDateTime = (dateVal) => {
  if (!dateVal) return 'N/A';
  const d = new Date(dateVal);
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Priority color badge helper
 */
const getPriorityBadge = (priority = 'medium') => {
  const p = (priority || 'medium').toLowerCase();
  switch (p) {
    case 'urgent':
      return { bg: '#fee2e2', color: '#991b1b', border: '#fecaca', label: 'URGENT' };
    case 'high':
      return { bg: '#ffedd5', color: '#9a3412', border: '#fed7aa', label: 'HIGH' };
    case 'low':
      return { bg: '#dcfce7', color: '#166534', border: '#bbf7d0', label: 'LOW' };
    default:
      return { bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe', label: 'MEDIUM' };
  }
};

/**
 * Send Password Reset Email with single-use secure link
 * @param {Object} params
 * @param {string} params.to - Recipient email
 * @param {string} params.name - User full name
 * @param {string} params.resetUrl - Full URL to frontend reset password page
 * @param {number} [params.expiresInMinutes=30] - Expiry duration
 */
/**
 * Send Password Reset Email with single-use secure link AND 6-digit OTP code
 * @param {Object} params
 * @param {string} params.to - Recipient email
 * @param {string} params.name - User full name
 * @param {string} params.resetUrl - Full URL to frontend reset password page
 * @param {string} [params.otp] - 6-digit OTP code
 * @param {number} [params.expiresInMinutes=10] - Expiry duration
 */
const sendPasswordResetEmail = async ({ to, name, resetUrl, otp, expiresInMinutes = 10 }) => {
  const from = process.env.EMAIL_FROM || process.env.MAIL_FROM || `"NEXTONE Security" <${process.env.SMTP_USER || 'noreply@nextone.com'}>`;
  const recipientName = name || 'User';

  console.log(`[emailService:PasswordReset] Preparing password reset email & OTP for ${to}`);

  const otpDisplayHtml = otp
    ? `
      <div style="background: #f0fdf4; border: 2px dashed #16a34a; border-radius: 12px; padding: 22px 16px; text-align: center; margin: 24px 0;">
        <div style="font-size: 13px; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">
          Your 6-Digit Verification OTP
        </div>
        <div style="font-size: 38px; font-weight: 900; letter-spacing: 12px; color: #15803d; font-family: 'Courier New', Courier, monospace; padding: 6px 0;">
          ${otp}
        </div>
        <div style="font-size: 12px; color: #166534; margin-top: 4px;">
          Enter this OTP code on the reset page. Valid for <strong>${expiresInMinutes} minutes</strong>.
        </div>
      </div>
    `
    : '';

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your NEXTONE Password</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; }
        .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
        .header { background: linear-gradient(135deg, #1e3a8a 0%, #2E6FA0 100%); padding: 32px 24px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
        .header p { margin: 6px 0 0; font-size: 13px; opacity: 0.9; }
        .body { padding: 32px 28px; color: #334155; line-height: 1.6; }
        .greeting { font-size: 17px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
        .message { font-size: 14px; margin-bottom: 18px; color: #475569; }
        .btn-wrapper { text-align: center; margin: 20px 0; }
        .btn { display: inline-block; background-color: #2E6FA0; color: #ffffff !important; text-decoration: none; font-weight: 700; font-size: 14.5px; padding: 13px 32px; border-radius: 8px; box-shadow: 0 4px 12px rgba(46, 111, 160, 0.28); }
        .btn:hover { background-color: #245a84; }
        .info-box { background-color: #eff6ff; border-left: 4px solid #3b82f6; padding: 12px 16px; border-radius: 6px; font-size: 12.5px; color: #1e40af; margin-bottom: 24px; }
        .url-box { background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 12px; border-radius: 6px; font-size: 11.5px; color: #64748b; word-break: break-all; margin-top: 16px; }
        .footer { background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center; font-size: 12px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>NEXTONE</h1>
          <p>Enterprise Task & Workflow Management</p>
        </div>
        <div class="body">
          <div class="greeting">Hello ${recipientName},</div>
          <p class="message">
            We received a request to reset the password for your NEXTONE account associated with <strong>${to}</strong>.
          </p>
          
          ${otpDisplayHtml}

          <div style="text-align: center; margin: 18px 0 10px;">
            <p style="font-size: 13px; color: #64748b; margin-bottom: 10px;">
              Alternatively, you can click the button below to reset your password directly:
            </p>
            <div class="btn-wrapper">
              <a href="${resetUrl}" class="btn" target="_blank" rel="noopener noreferrer">
                Reset My Password Directly
              </a>
            </div>
          </div>

          <div class="info-box">
            <strong>Security Notice:</strong> If you did not request a password reset, please ignore this email or notify your system administrator immediately. Your current password remains completely secure.
          </div>
          <p style="font-size: 12px; color: #64748b; margin-bottom: 4px;">If the button above does not work, copy and paste this link into your browser:</p>
          <div class="url-box">
            <a href="${resetUrl}" style="color: #2E6FA0; text-decoration: underline;" target="_blank">${resetUrl}</a>
          </div>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} NEXTONE Task Management. All rights reserved.<br>
          This is an automated system email. Please do not reply directly to this message.
        </div>
      </div>
      
    </body>
    </html>
  `;

  const text = `
Hello ${recipientName},

We received a request to reset the password for your NEXTONE account associated with ${to}.

${otp ? `Your 6-Digit Password Reset OTP is: ${otp}\n(Valid for ${expiresInMinutes} minutes)\n\n` : ''}
Or click the link below to set your new password directly:
${resetUrl}

If you did not request a password reset, please ignore this email. Your account remains secure.

© ${new Date().getFullYear()} NEXTONE Task Management.
  `.trim();

  try {
    const transporter = getTransporter();
    const subject = otp
      ? `Your NEXTONE verification code is ${otp}`
      : 'Password Reset Request - NEXTONE';

    const user = (process.env.SMTP_USER || 'nextonbiz@gmail.com').trim();
    const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || `"NEXTONE Security" <${user}>`;

    const info = await transporter.sendMail({
      from,
      to,
      replyTo: user,
      subject,
      text,
      html,
    });

    console.log(`[emailService:PasswordReset] Email dispatched successfully to ${to}. Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    logSmtpError('emailService:PasswordReset', err, to);
    if (err.message && err.message.includes('Application-specific password required')) {
      console.warn('[emailService] IMPORTANT: Gmail requires an App Password (16 characters) instead of account password.');
    }
    return { success: false, error: err.message };
  }
};

/**
 * Send Task Due Reminder Email to Assigned User
 * @param {Object} params
 * @param {Object} params.task - Task mongoose document / object
 * @param {Object} params.user - Assigned user object (must have email)
 * @param {Object} [params.assignedBy] - Manager / Creator user object
 * @param {string} [params.reminderNote] - Optional custom message or alert note
 */
const sendTaskReminderEmail = async ({ task, user, assignedBy, reminderNote }) => {
  if (!user || !user.email) {
    console.warn(`[emailService:TaskReminder] Cannot send reminder: assigned user has no email address. (Task: ${task?._id})`);
    return { success: false, reason: 'missing_user_email' };
  }

  const userEmail = (process.env.SMTP_USER || 'ceo@nextonbiz.com').trim();
  const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || `"Nexton" <${userEmail}>`;
  const frontendUrl = process.env.FRONTEND_URL || 'https://nextone-product-ydyq.vercel.app';
  const taskUrl = `${frontendUrl}/tasks/${task._id || task.id}`;

  const taskTitle = task.title || 'Untitled Task';
  const taskCode = task.code || `TSK-${(task._id || '').toString().slice(-4).toUpperCase()}`;
  const taskDesc = task.description || '';
  const dueFormatted = formatDateTime(task.dueDate || task.scheduledDate);
  const priorityBadge = getPriorityBadge(task.priority);
  const creatorName = assignedBy?.name || 'Management';

  console.log(`[emailService:TaskReminder] Sending reminder for task "${taskTitle}" (${taskCode}) to ${user.email}`);

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Task Due Reminder - NEXTONE</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
        .header { background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); padding: 28px 24px; color: #ffffff; }
        .badge-reminder { display: inline-block; background-color: #f59e0b; color: #ffffff; font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; margin-bottom: 8px; }
        .header h1 { margin: 0; font-size: 21px; font-weight: 800; letter-spacing: -0.3px; }
        .header p { margin: 6px 0 0; font-size: 13px; opacity: 0.85; }
        .body { padding: 28px 24px; color: #334155; line-height: 1.6; }
        .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
        .task-card { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin: 20px 0; }
        .task-title { font-size: 17px; font-weight: 800; color: #0f172a; margin: 0 0 8px 0; }
        .task-meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 14px; padding-top: 14px; border-top: 1px solid #e2e8f0; }
        .meta-item { font-size: 12.5px; }
        .meta-label { color: #64748b; font-weight: 600; display: block; margin-bottom: 2px; }
        .meta-value { color: #0f172a; font-weight: 700; }
        .priority-pill { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
        .btn-wrapper { text-align: center; margin: 28px 0 16px; }
        .btn { display: inline-block; background-color: #2E6FA0; color: #ffffff !important; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 8px; box-shadow: 0 4px 12px rgba(46, 111, 160, 0.28); }
        .btn:hover { background-color: #245a84; }
        .footer { background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 24px; text-align: center; font-size: 12px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <span class="badge-reminder">Task Due Reminder</span>
          <h1>Action Required: Upcoming Due Date</h1>
          <p>NEXTONE Automated Task Monitoring</p>
        </div>
        <div class="body">
          <div class="greeting">Hello ${user.name || 'Team Member'},</div>
          <p style="margin-top: 0; font-size: 14px; color: #475569;">
            This is a friendly reminder that the following task assigned to you is approaching its deadline. Please ensure all deliverables are completed on time.
          </p>

          <div class="task-card">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;">
              <span style="font-size: 11.5px; font-weight: 700; color: #2E6FA0; background-color: #eff6ff; padding: 2px 7px; border-radius: 4px;">${taskCode}</span>
              <span class="priority-pill" style="background-color: ${priorityBadge.bg}; color: ${priorityBadge.color}; border: 1px solid ${priorityBadge.border};">${priorityBadge.label}</span>
            </div>
            <h2 class="task-title">${taskTitle}</h2>
            ${taskDesc ? `<p style="font-size: 13px; color: #64748b; margin: 0 0 12px 0;">${taskDesc}</p>` : ''}
            
            <div class="task-meta-grid">
              <div class="meta-item">
                <span class="meta-label">DUE DATE & TIME</span>
                <span class="meta-value" style="color: #dc2626;">${dueFormatted}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">ASSIGNED BY</span>
                <span class="meta-value">${creatorName}</span>
              </div>
            </div>
          </div>

          ${reminderNote ? `<div style="background-color: #fefce8; border: 1px solid #fef08a; padding: 10px 14px; border-radius: 6px; font-size: 12.5px; color: #854d0e; margin-bottom: 20px;"><strong>Note:</strong> ${reminderNote}</div>` : ''}

          <div class="btn-wrapper">
            <a href="${taskUrl}" class="btn" target="_blank" rel="noopener noreferrer">
              View & Complete Task in NEXTONE
            </a>
          </div>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} NEXTONE Task Management System.<br>
          This automated reminder was sent to ${user.email} because you are assigned to this task.
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
Task Due Reminder - NEXTONE

Hello ${user.name || 'Team Member'},

The following task assigned to you is approaching its due date:

Task: [${taskCode}] ${taskTitle}
Due Date: ${dueFormatted}
Priority: ${priorityBadge.label}
Assigned By: ${creatorName}
${taskDesc ? `Description: ${taskDesc}\n` : ''}

View and complete this task in NEXTONE:
${taskUrl}

© ${new Date().getFullYear()} NEXTONE Task Management System.
  `.trim();

  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from,
    to: user.email,
    replyTo: userEmail,
    envelope: {
      from: userEmail,
      to: [user.email],
    },
    subject: `Reminder: [${taskCode}] ${taskTitle} is due on ${dueFormatted}`,
    text,
    html,
  });

  console.log(`[emailService:TaskReminder] Reminder sent to ${user.email}. Message ID: ${info.messageId}`);
  return { success: true, messageId: info.messageId };
};

/**
 * Send Company Subscription Expiration Reminder Email
 * @param {Object} params
 * @param {string} params.to - Recipient email (company email or admin user)
 * @param {string} params.companyName - Company name
 * @param {Date|string} params.endDate - Expiry date
 * @param {number} params.daysRemaining - Days remaining (30, 15, 7, 1)
 */
const sendSubscriptionReminderEmail = async ({ to, companyName, endDate, daysRemaining }) => {
  const userEmail = (process.env.SMTP_USER || 'ceo@nextonbiz.com').trim();
  const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || `"Nexton" <${userEmail}>`;
  const frontendUrl = process.env.FRONTEND_URL || 'https://nextone-product-ydyq.vercel.app';
  const endFormatted = formatDateTime(endDate);

  const isCritical = daysRemaining <= 1;
  const isHigh = daysRemaining <= 7;
  const bannerBg = isCritical ? '#dc2626' : (isHigh ? '#ea580c' : '#2563eb');
  const alertTitle = isCritical
    ? 'URGENT: Subscription Expires In 1 Day!'
    : `Important: Subscription Expires in ${daysRemaining} Days`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Subscription Expiry Notice - NEXTONE</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;" cellspacing="0" cellpadding="0">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, ${bannerBg} 0%, #0f172a 100%); padding: 30px 32px; text-align: left;">
              <span style="display: inline-block; background: rgba(255,255,255,0.2); color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; border-radius: 20px; margin-bottom: 12px;">
                SUBSCRIPTION NOTICE • ${daysRemaining} DAY${daysRemaining > 1 ? 'S' : ''} LEFT
              </span>
              <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 700; line-height: 1.3;">
                ${alertTitle}
              </h1>
              <p style="margin: 8px 0 0; color: #cbd5e1; font-size: 14px;">
                Company: <strong style="color: #ffffff;">${companyName}</strong>
              </p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 32px;">
              <p style="margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: #334155;">
                Hello Administrator,
              </p>
              <p style="margin: 0 0 22px; font-size: 14.5px; line-height: 1.6; color: #475569;">
                This is an automated notification from NEXTONE regarding the subscription for <strong>${companyName}</strong>. Your subscription period is set to expire soon.
              </p>

              <!-- Subscription Info Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 14px 18px; border-bottom: 1px solid #e2e8f0; font-size: 13.5px;">
                    <strong style="color: #64748b; display: inline-block; width: 140px;">Company:</strong>
                    <span style="color: #0f172a; font-weight: 600;">${companyName}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 14px 18px; border-bottom: 1px solid #e2e8f0; font-size: 13.5px;">
                    <strong style="color: #64748b; display: inline-block; width: 140px;">Expiry Date:</strong>
                    <span style="color: #dc2626; font-weight: 700;">${endFormatted}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 14px 18px; font-size: 13.5px;">
                    <strong style="color: #64748b; display: inline-block; width: 140px;">Days Remaining:</strong>
                    <span style="background-color: ${bannerBg}20; color: ${bannerBg}; font-weight: 800; padding: 2px 8px; border-radius: 6px;">
                      ${daysRemaining} Day${daysRemaining > 1 ? 's' : ''}
                    </span>
                  </td>
                </tr>
              </table>

              <!-- Warning Callout -->
              <div style="background-color: #fff1f2; border-left: 4px solid #e11d48; padding: 14px 16px; border-radius: 6px; margin-bottom: 24px;">
                <p style="margin: 0; font-size: 13.5px; line-height: 1.5; color: #9f1239;">
                  <strong>Important Note:</strong> Once the subscription expires, all company users will be automatically restricted from logging in to the portal until renewed by a Super Administrator.
                </p>
              </div>

              <!-- CTA Button -->
              <div style="text-align: center; margin: 30px 0 10px;">
                <a href="${frontendUrl}" target="_blank" style="display: inline-block; background-color: #2E6FA0; color: #ffffff; text-decoration: none; padding: 13px 28px; border-radius: 8px; font-size: 14.5px; font-weight: 600; box-shadow: 0 2px 8px rgba(46,111,160,0.3);">
                  Open NEXTONE Portal &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center;">
              This is an automated notification from the NEXTONE Subscription Engine. Please do not reply directly to this email.
              <div style="margin-top: 6px;">&copy; ${new Date().getFullYear()} NEXTONE Task Management System. All rights reserved.</div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const text = `
Subscription Expiration Notice - NEXTONE

Company: ${companyName}
Expiry Date: ${endFormatted}
Days Remaining: ${daysRemaining} day(s)

Important: Once expired, login access for all company users will be restricted until renewed.
Please access the NEXTONE portal to review or renew:
${frontendUrl}

© ${new Date().getFullYear()} NEXTONE Task Management System.
  `.trim();

  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from,
    to,
    replyTo: userEmail,
    envelope: {
      from: userEmail,
      to: Array.isArray(to) ? to : [to],
    },
    subject: `Action Required: Subscription for ${companyName} expires in ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}`,
    text,
    html,
  });

  console.log(`[emailService:SubscriptionReminder] Alert sent to ${to} for company ${companyName}. Message ID: ${info.messageId}`);
  return { success: true, messageId: info.messageId };
};

/**
 * Generic email dispatcher
 */
const sendGenericEmail = async ({ to, subject, html, text }) => {
  const from = process.env.EMAIL_FROM || `"NEXTONE Support" <${process.env.SMTP_USER || 'noreply@nextone.com'}>`;
  const transporter = getTransporter();
  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
    return { success: true, messageId: info.messageId };
  } catch (err) {
    logSmtpError('emailService:GenericEmail', err, to);
    throw err;
  }
};

/**
 * Grouped / Digest Email for multiple tasks belonging to a single user
 * mode: 'assigned' | 'due_soon' | 'overdue'
 */
const sendGroupedTaskDigestEmail = async ({ user, tasks = [], mode = 'due_soon', assignedBy = null }) => {
  if (!user?.email || !Array.isArray(tasks) || tasks.length === 0) {
    return { success: false, skipped: true };
  }

  const count = tasks.length;
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

  const modeConfig = {
    assigned: {
      subject: `${count} New Task${count > 1 ? 's' : ''} Assigned to You — NEXTONE`,
      badgeBg: '#2E6FA0',
      heading: `${count} New Task${count > 1 ? 's' : ''} Assigned`,
      intro: `${assignedBy?.name || 'Your administrator'} assigned ${count} task${count > 1 ? 's' : ''} to you.`,
    },
    due_soon: {
      subject: `Reminder: ${count} Task${count > 1 ? 's' : ''} Due Soon — NEXTONE`,
      badgeBg: '#d97706',
      heading: `Task Due Reminder (${count} Task${count > 1 ? 's' : ''})`,
      intro: `You have ${count} pending task${count > 1 ? 's' : ''} approaching due date within the next 24 hours.`,
    },
    overdue: {
      subject: `Overdue Alert: ${count} Task${count > 1 ? 's' : ''} Delayed — NEXTONE`,
      badgeBg: '#dc2626',
      heading: `Overdue Tasks Alert (${count} Task${count > 1 ? 's' : ''})`,
      intro: `The following ${count} task${count > 1 ? 's have' : ' has'} passed the scheduled due date and ${count > 1 ? 'are' : 'is'} now marked as Delayed.`,
    },
  }[mode] || {
    subject: `${count} Task Notification${count > 1 ? 's' : ''} — NEXTONE`,
    badgeBg: '#2E6FA0',
    heading: `Task Summary (${count})`,
    intro: `Here is a summary of your ${count} task(s).`,
  };

  const priorityColors = {
    urgent: { bg: '#fee2e2', text: '#b91c1c', border: '#fecaca' },
    high: { bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' },
    medium: { bg: '#fef3c7', text: '#b45309', border: '#fde68a' },
    low: { bg: '#dbeafe', text: '#1d4ed8', border: '#bfdbfe' },
  };

  const rowsHtml = tasks
    .map((t, idx) => {
      const dueStr = t.dueDate
        ? new Date(t.dueDate).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
        : '—';
      const pKey = String(t.priority || 'medium').toLowerCase();
      const pStyle = priorityColors[pKey] || priorityColors.medium;
      const priorityLabel = pKey.charAt(0).toUpperCase() + pKey.slice(1);
      const freqLabel = String(t.frequency || 'one_time').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const attachRule = String(t.attachmentRule || 'optional').toLowerCase();
      const attachLabel =
        attachRule === 'compulsory' ? 'Proof Required' : attachRule === 'not_required' ? 'No Proof Needed' : 'Proof Optional';
      const descText = String(t.description || '').trim();
      const assignerName = t.assignedBy?.name || assignedBy?.name || 'Administrator';

      return `
        <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
          <td style="padding:14px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:700;vertical-align:top;width:32px;">${idx + 1}</td>
          <td style="padding:14px 12px;border-bottom:1px solid #e2e8f0;vertical-align:top;">
            <div style="color:#0f172a;font-weight:700;font-size:14px;margin-bottom:4px;">${t.title || 'Untitled Task'}</div>
            ${descText ? `<div style="color:#475569;font-size:12.5px;line-height:1.45;margin-bottom:6px;">${descText}</div>` : ''}
            <div style="font-size:11.5px;color:#64748b;">
              <span><strong>Frequency:</strong> ${freqLabel}</span>
              &nbsp;&bull;&nbsp;
              <span><strong>Proof:</strong> ${attachLabel}</span>
              &nbsp;&bull;&nbsp;
              <span><strong>Assigned By:</strong> ${assignerName}</span>
            </div>
          </td>
          <td style="padding:14px 12px;border-bottom:1px solid #e2e8f0;vertical-align:top;white-space:nowrap;">
            <span style="display:inline-block;padding:3px 10px;border-radius:99px;font-size:11.5px;font-weight:700;background:${pStyle.bg};color:${pStyle.text};border:1px solid ${pStyle.border};">${priorityLabel}</span>
          </td>
          <td style="padding:14px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:600;font-size:12.5px;vertical-align:top;white-space:nowrap;">${dueStr}</td>
        </tr>`;
    })
    .join('');

  const html = `
    <div style="background:#f1f5f9;padding:24px 12px;font-family:'Segoe UI',Arial,sans-serif;">
      <div style="max-width:720px;margin:0 auto;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#ffffff;box-shadow:0 4px 20px rgba(15,23,42,0.06);">
        <div style="background:${modeConfig.badgeBg};color:#ffffff;padding:22px 28px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;margin-bottom:4px;">NEXTONE Task Management</div>
          <h2 style="margin:0;font-size:20px;font-weight:800;">${modeConfig.heading}</h2>
        </div>
        <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 8px 0;">Hi <strong>${user.name || 'Team Member'}</strong>,</p>
          <p style="margin:0 0 18px 0;color:#475569;">${modeConfig.intro}</p>
          <table style="border-collapse:collapse;width:100%;font-size:13px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
            <thead>
              <tr style="background:#f1f5f9;color:#334155;text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:0.04em;">
                <th style="padding:11px 12px;border-bottom:2px solid #cbd5e1;">#</th>
                <th style="padding:11px 12px;border-bottom:2px solid #cbd5e1;">Task Details</th>
                <th style="padding:11px 12px;border-bottom:2px solid #cbd5e1;">Priority</th>
                <th style="padding:11px 12px;border-bottom:2px solid #cbd5e1;">Due Date &amp; Time</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div style="margin-top:24px;text-align:left;">
            <a href="${frontendUrl}/tasks/my-tasks" style="display:inline-block;padding:11px 24px;background:${modeConfig.badgeBg};color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;font-size:13.5px;">Open My Tasks &rarr;</a>
          </div>
        </div>
        <div style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11.5px;color:#64748b;text-align:center;">
          This is an automated summary email from NEXTONE Task Management System.
        </div>
      </div>
    </div>`;

  const text = `Hi ${user.name || 'Team Member'},\n\n${modeConfig.intro}\n\n` +
    tasks.map((t, idx) => `${idx + 1}. ${t.title} (Priority: ${t.priority || 'medium'})`).join('\n') +
    `\n\nView tasks: ${frontendUrl}/tasks/my-tasks`;

  return await sendGenericEmail({
    to: user.email,
    subject: modeConfig.subject,
    html,
    text,
  });
};

/**
 * Combined Task Summary Email per User (Newly Assigned + Due Soon + Delayed)
 */
const sendCombinedUserDigestEmail = async ({
  user,
  assignedTasks = [],
  dueSoonTasks = [],
  overdueTasks = [],
}) => {
  const totalCount = assignedTasks.length + dueSoonTasks.length + overdueTasks.length;
  if (!user?.email || totalCount === 0) {
    return { success: false, skipped: true };
  }

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const priorityColors = {
    urgent: { bg: '#fee2e2', text: '#b91c1c', border: '#fecaca' },
    high: { bg: '#ffedd5', text: '#c2410c', border: '#fed7aa' },
    medium: { bg: '#fef3c7', text: '#b45309', border: '#fde68a' },
    low: { bg: '#dbeafe', text: '#1d4ed8', border: '#bfdbfe' },
  };

  const renderSection = (title, accentColor, bgTint, list) => {
    if (!list || list.length === 0) return '';
    const rowsHtml = list
      .map((t, idx) => {
        const dueStr = t.dueDate
          ? new Date(t.dueDate).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '—';
        const pKey = String(t.priority || 'medium').toLowerCase();
        const pStyle = priorityColors[pKey] || priorityColors.medium;
        const priorityLabel = pKey.charAt(0).toUpperCase() + pKey.slice(1);
        const freqLabel = String(t.frequency || 'one_time').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        const attachRule = String(t.attachmentRule || 'optional').toLowerCase();
        const attachLabel =
          attachRule === 'compulsory' ? 'Proof Required' : attachRule === 'not_required' ? 'No Proof Needed' : 'Proof Optional';
        const descText = String(t.description || '').trim();
        const assignerName = t.assignedBy?.name || 'Administrator';

        return `
          <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding:12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:700;vertical-align:top;width:30px;">${idx + 1}</td>
            <td style="padding:12px;border-bottom:1px solid #e2e8f0;vertical-align:top;">
              <div style="color:#0f172a;font-weight:700;font-size:13.5px;margin-bottom:3px;">${t.title || 'Untitled Task'}</div>
              ${descText ? `<div style="color:#475569;font-size:12px;line-height:1.45;margin-bottom:5px;">${descText}</div>` : ''}
              <div style="font-size:11px;color:#64748b;">
                <strong>Frequency:</strong> ${freqLabel} &bull; <strong>Proof:</strong> ${attachLabel} &bull; <strong>Assigned By:</strong> ${assignerName}
              </div>
            </td>
            <td style="padding:12px;border-bottom:1px solid #e2e8f0;vertical-align:top;white-space:nowrap;">
              <span style="display:inline-block;padding:3px 9px;border-radius:99px;font-size:11px;font-weight:700;background:${pStyle.bg};color:${pStyle.text};border:1px solid ${pStyle.border};">${priorityLabel}</span>
            </td>
            <td style="padding:12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:600;font-size:12px;vertical-align:top;white-space:nowrap;">${dueStr}</td>
          </tr>`;
      })
      .join('');

    return `
      <div style="margin-bottom:22px;">
        <div style="padding:10px 14px;background:${bgTint};border-left:4px solid ${accentColor};border-radius:6px;margin-bottom:10px;font-weight:800;font-size:13.5px;color:${accentColor};">
          ${title} (${list.length})
        </div>
        <table style="border-collapse:collapse;width:100%;font-size:12.5px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background:#f1f5f9;color:#334155;text-align:left;font-size:11px;text-transform:uppercase;">
              <th style="padding:9px 12px;border-bottom:2px solid #cbd5e1;">#</th>
              <th style="padding:9px 12px;border-bottom:2px solid #cbd5e1;">Task Details</th>
              <th style="padding:9px 12px;border-bottom:2px solid #cbd5e1;">Priority</th>
              <th style="padding:9px 12px;border-bottom:2px solid #cbd5e1;">Due Date &amp; Time</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>`;
  };

  const parts = [];
  if (assignedTasks.length > 0) parts.push(`${assignedTasks.length} Assigned`);
  if (dueSoonTasks.length > 0) parts.push(`${dueSoonTasks.length} Due Soon`);
  if (overdueTasks.length > 0) parts.push(`${overdueTasks.length} Delayed`);

  const subject = `NEXTONE Task Summary: ${parts.join(', ')}`;

  const html = `
    <div style="background:#f1f5f9;padding:24px 12px;font-family:'Segoe UI',Arial,sans-serif;">
      <div style="max-width:740px;margin:0 auto;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#ffffff;box-shadow:0 4px 20px rgba(15,23,42,0.06);">
        <div style="background:#2E6FA0;color:#ffffff;padding:22px 28px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;margin-bottom:4px;">NEXTONE Task Management</div>
          <h2 style="margin:0;font-size:20px;font-weight:800;">Combined Task Summary (${totalCount} Task${totalCount > 1 ? 's' : ''})</h2>
        </div>
        <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 8px 0;">Hi <strong>${user.name || 'Team Member'}</strong>,</p>
          <p style="margin:0 0 20px 0;color:#475569;">Here is your combined summary of <strong>${parts.join(' • ')}</strong>:</p>
          ${renderSection('Newly Assigned Tasks', '#2E6FA0', '#eef5fa', assignedTasks)}
          ${renderSection('Due Soon / Due Today Tasks', '#d97706', '#fef3c7', dueSoonTasks)}
          ${renderSection('Delayed / Overdue Tasks', '#dc2626', '#fee2e2', overdueTasks)}
          <div style="margin-top:20px;">
            <a href="${frontendUrl}/tasks/my-tasks" style="display:inline-block;padding:11px 24px;background:#2E6FA0;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;font-size:13.5px;">Open My Tasks &rarr;</a>
          </div>
        </div>
        <div style="padding:14px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11.5px;color:#64748b;text-align:center;">
          Automated Combined Task Digest from NEXTONE Task Management System.
        </div>
      </div>
    </div>`;

  const text = `Hi ${user.name || 'Team Member'},\n\nTask Summary (${parts.join(', ')}).\nOpen My Tasks: ${frontendUrl}/tasks/my-tasks`;

  return await sendGenericEmail({
    to: user.email,
    subject,
    html,
    text,
  });
};

module.exports = {
  getTransporter,
  verifySmtpConnection,
  sendPasswordResetEmail,
  sendTaskReminderEmail,
  sendSubscriptionReminderEmail,
  sendGenericEmail,
  sendGroupedTaskDigestEmail,
  sendCombinedUserDigestEmail,
};
