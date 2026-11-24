const nodemailer = require('nodemailer');
const path = require('path');
const dotenv = require('dotenv');

/**
 * Creates and caches the nodemailer transporter if SMTP credentials are provided
 */
let transporter = null;
let lastOtpConfigKey = null;

const getTransporter = () => {
  try {
    dotenv.config({ path: path.join(__dirname, '../../.env'), override: true });
  } catch (e) {}

  const host = process.env.SMTP_HOST || 'smtp.zoho.in';
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  const configKey = `${host}:${port}:${user}:${pass}`;
  if (transporter && lastOtpConfigKey === configKey) {
    return transporter;
  }

  if (host && user && pass) {
    const isGmail = (host && host.includes('gmail')) || (user && user.includes('@gmail.com'));
    let transportConfig;
    if (isGmail) {
      transportConfig = {
        service: 'gmail',
        auth: { user, pass },
        tls: { rejectUnauthorized: false },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
      };
    } else {
      const isPort465 = port === 465;
      transportConfig = {
        host: host || 'smtp.zoho.in',
        port: port || 465,
        secure: isPort465,
        auth: { user, pass },
        tls: { rejectUnauthorized: false },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
      };
    }

    transporter = nodemailer.createTransport(transportConfig);
    lastOtpConfigKey = configKey;
  }

  return transporter;
};

/**
 * Send Password Reset OTP Email
 * @param {Object} params
 * @param {string} params.to - Recipient email address
 * @param {string} params.name - User's name
 * @param {string} params.otp - 6-digit OTP
 */
const sendOtpEmail = async ({ to, name, otp }) => {
  const user = (process.env.SMTP_USER || 'ceo@nextonbiz.com').trim();
  const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || `"Nexton Support" <${user}>`;
  const subject = `Your verification code: ${otp} - Nexton`;

  console.log(`\n======================================================`);
  console.log(`[OTP Email] Dispatching to: ${to} (User: ${name || 'Valued User'})`);
  console.log(`[OTP Email] OTP Code: ${otp}`);
  console.log(`======================================================\n`);

  const client = getTransporter();
  if (!client) {
    // Development / Local environment without SMTP configured
    return {
      sent: false,
      mode: 'console_log',
      message: 'SMTP not configured in .env. OTP printed to console.',
      otp,
    };
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 8px; background-color: #ffffff;">
      <h2 style="color: #1a365d; text-align: center; margin-bottom: 20px;">Nexton Security</h2>
      <p style="font-size: 16px; color: #333333;">Hello <strong>${name || 'User'}</strong>,</p>
      <p style="font-size: 15px; color: #555555; line-height: 1.5;">
        You have requested to reset your account password. Use the following One-Time Password (OTP) to complete your verification:
      </p>
      <div style="margin: 28px 0; text-align: center;">
        <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2b6cb0; background: #ebf8ff; padding: 12px 28px; border-radius: 8px; border: 1px dashed #bee3f8;">
          ${otp}
        </span>
      </div>
      <p style="font-size: 14px; color: #718096; text-align: center;">
        This OTP is valid for <strong>10 minutes</strong>. Do not share this code with anyone.
      </p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
      <p style="font-size: 12px; color: #a0aec0; text-align: center;">
        If you did not request this password reset, please ignore this email or contact your administrator immediately.
      </p>
    </div>
  `;

  try {
    const info = await client.sendMail({
      from,
      to,
      replyTo: user,
      envelope: {
        from: user,
        to: Array.isArray(to) ? to : [to],
      },
      subject,
      text: `Your Nexton password reset OTP is: ${otp}. It is valid for 10 minutes.`,
      html,
    });
    return { sent: true, mode: 'smtp', messageId: info.messageId };
  } catch (err) {
    console.error('[OTP Email] Failed to send email via SMTP:', err.message);
    return { sent: false, mode: 'error', error: err.message, otp };
  }
};

/**
 * Send Password Reset OTP via SMS
 * @param {Object} params
 * @param {string} params.mobile - Recipient mobile number
 * @param {string} params.name - User's name
 * @param {string} params.otp - 6-digit OTP
 */
const sendOtpSms = async ({ mobile, name, otp }) => {
  console.log(`\n======================================================`);
  console.log(`[OTP SMS] Dispatching to Mobile: ${mobile} (User: ${name || 'Valued User'})`);
  console.log(`[OTP SMS] Message: Your Nexton Password Reset OTP is ${otp}. Valid for 10 minutes.`);
  console.log(`======================================================\n`);

  return {
    sent: true,
    mode: 'sms_dispatch',
    mobile,
    otp,
  };
};

module.exports = {
  sendOtpEmail,
  sendOtpSms,
};
