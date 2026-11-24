const nodemailer = require('nodemailer');
const path = require('path');
const dotenv = require('dotenv');

// Explicitly load server/.env immediately on module require
try {
  dotenv.config({ path: path.join(__dirname, '../../.env'), override: true });
} catch (e) {}

let transporter = null;
let lastTaskMailConfigKey = null;

/**
 * Returns cached or newly initialized nodemailer SMTP transporter
 */
const getTransporter = () => {
  try {
    dotenv.config({ path: path.join(__dirname, '../../.env'), override: true });
  } catch (e) {}

  const host = process.env.SMTP_HOST || 'smtp.zoho.in';
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  const configKey = `${host}:${port}:${user}:${pass}`;
  if (transporter && lastTaskMailConfigKey === configKey) {
    return transporter;
  }

  if (host && user && pass) {
    const isGmail = (host && host.includes('gmail')) || (user && user.includes('@gmail.com'));

    let transportConfig;
    if (isGmail) {
      transportConfig = {
        service: 'gmail',
        auth: { user, pass },
        tls: {
          rejectUnauthorized: false,
        },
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
        tls: {
          rejectUnauthorized: false,
        },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
      };
    }

    transporter = nodemailer.createTransport(transportConfig);
    lastTaskMailConfigKey = configKey;
  }

  return transporter;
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
 * Priority color styling
 */
const getPriorityBadge = (priority = 'medium') => {
  const p = priority.toLowerCase();
  switch (p) {
    case 'urgent':
      return { bg: '#fee2e2', color: '#991b1b', text: 'URGENT' };
    case 'high':
      return { bg: '#ffedd5', color: '#9a3412', text: 'HIGH' };
    case 'low':
      return { bg: '#dcfce7', color: '#166534', text: 'LOW' };
    default:
      return { bg: '#dbeafe', color: '#1e40af', text: 'MEDIUM' };
  }
};

/**
 * Dispatch Email with SMTP or console fallback
 */
const dispatchEmail = async ({ to, cc, subject, html, text, taskTitle }) => {
  const client = getTransporter();
  const user = (process.env.SMTP_USER || '').trim();
  const from = process.env.MAIL_FROM || process.env.EMAIL_FROM || (user ? `"NEXTONE Task Management" <${user}>` : `"NEXTONE Task Management"`);

  // Generate plain text counterpart if not provided to pass anti-spam checks
  const textContent = text || (html ? html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : subject);

  console.log(`\n======================================================`);
  console.log(`[Email Dispatch] Subject: ${subject}`);
  console.log(`[Email Dispatch] To: ${to} | CC: ${cc || 'None'}`);
  console.log(`[Email Dispatch] From: ${from}`);
  console.log(`[Email Dispatch] Task: ${taskTitle}`);
  console.log(`======================================================\n`);

  if (!client || !user) {
    return {
      sent: false,
      mode: 'development_fallback',
      message: 'SMTP not configured in .env. Email simulated and logged to console.',
      to,
      subject,
    };
  }

  try {
    const fromObj = {
      name: 'NEXTONE Task Management',
      address: user,
    };

    const info = await client.sendMail({
      from: fromObj,
      sender: user,
      replyTo: user,
      to,
      cc: cc || undefined,
      subject,
      text: textContent,
      html,
    });
    console.log(`[Email Dispatch] Message sent successfully. MessageId: ${info.messageId}`);
    return {
      sent: true,
      mode: 'smtp',
      messageId: info.messageId,
    };
  } catch (err) {
    console.error(`[Email Dispatch] SMTP Delivery Error:`, err.message);
    return {
      sent: false,
      error: err.message,
    };
  }
};

/**
 * Send 24-Hours Before Due Date Reminder Email
 */
const sendTask24hReminderEmail = async (task, user, manager = null) => {
  if (!user || !user.email) return null;

  const priorityBadge = getPriorityBadge(task.priority);
  const formattedDueDate = formatDateTime(task.dueDate);
  const subject = `Reminder: Task "${task.title}" is due tomorrow`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${subject}</title>
    </head>
    <body style="margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9;">
      <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
        <!-- Top Bar -->
        <tr>
          <td style="background-color: #d97706; padding: 16px 24px; text-align: center;">
            <span style="color: #ffffff; font-size: 13px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase;">
              ⏰ DEADLINE ALERT • 24 HOURS REMAINING
            </span>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding: 32px 28px;">
            <h2 style="margin: 0 0 12px; color: #0f172a; font-size: 20px; font-weight: 700;">
              Hello ${user.name || 'Team Member'},
            </h2>
            <p style="margin: 0 0 24px; color: #475569; font-size: 15px; line-height: 1.6;">
              This is a reminder that your assigned task is approaching its deadline in <strong>24 hours</strong>. Please review and complete it on schedule to maintain your performance score.
            </p>

            <!-- Task Detail Box -->
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 24px;">
              <tr>
                <td style="padding: 16px 20px;">
                  <table border="0" cellpadding="0" cellspacing="0" width="100%">
                    <tr>
                      <td style="padding-bottom: 12px;">
                        <span style="font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 600;">Task Title</span>
                        <div style="font-size: 17px; font-weight: 700; color: #1e293b; margin-top: 4px;">
                          ${task.title}
                        </div>
                      </td>
                    </tr>
                    ${task.description ? `
                    <tr>
                      <td style="padding-bottom: 12px;">
                        <span style="font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 600;">Description</span>
                        <div style="font-size: 14px; color: #334155; margin-top: 4px;">
                          ${task.description}
                        </div>
                      </td>
                    </tr>` : ''}
                    <tr>
                      <td style="padding-bottom: 12px;">
                        <table border="0" cellpadding="0" cellspacing="0" width="100%">
                          <tr>
                            <td width="50%">
                              <span style="font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 600;">Due Date & Time</span>
                              <div style="font-size: 15px; font-weight: 700; color: #b45309; margin-top: 4px;">
                                ${formattedDueDate}
                              </div>
                            </td>
                            <td width="50%">
                              <span style="font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 600;">Priority</span>
                              <div style="margin-top: 4px;">
                                <span style="background-color: ${priorityBadge.bg}; color: ${priorityBadge.color}; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 6px;">
                                  ${priorityBadge.text}
                                </span>
                              </div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    ${manager ? `
                    <tr>
                      <td>
                        <span style="font-size: 12px; color: #64748b; text-transform: uppercase; font-weight: 600;">Assigned By</span>
                        <div style="font-size: 14px; color: #1e293b; margin-top: 2px;">
                          ${manager.name || manager.email}
                        </div>
                      </td>
                    </tr>` : ''}
                  </table>
                </td>
              </tr>
            </table>

            <!-- Doer Score Warning Notice -->
            <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 4px; margin-bottom: 24px;">
              <strong style="color: #92400e; font-size: 14px;">🎯 Doer Score Protection:</strong>
              <div style="color: #78350f; font-size: 13px; margin-top: 4px;">
                Complete this task on time to earn full <strong>100 points</strong>. If delayed past the deadline, your score drops to 50 points or 0.
              </div>
            </div>

            <p style="margin: 0; color: #64748b; font-size: 13px;">
              Need an extension? Please contact your reporting manager promptly.
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 24px; text-align: center;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              © ${new Date().getFullYear()} Nexton Task Tracking System • Automated Notification
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  return await dispatchEmail({
    to: user.email,
    cc: manager?.email,
    subject,
    html,
    taskTitle: task.title,
  });
};

/**
 * Send Overdue / Delayed Task Email
 */
const sendTaskOverdueEmail = async (task, user, manager = null) => {
  if (!user || !user.email) return null;

  const formattedDueDate = formatDateTime(task.dueDate);
  const subject = `Update Required: Task "${task.title}" has exceeded deadline`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${subject}</title>
    </head>
    <body style="margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9;">
      <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
        <!-- Top Bar -->
        <tr>
          <td style="background-color: #dc2626; padding: 16px 24px; text-align: center;">
            <span style="color: #ffffff; font-size: 13px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase;">
              ⚠️ OVERDUE TASK ALERT
            </span>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding: 32px 28px;">
            <h2 style="margin: 0 0 12px; color: #0f172a; font-size: 20px; font-weight: 700;">
              Hello ${user.name || 'Team Member'},
            </h2>
            <p style="margin: 0 0 24px; color: #475569; font-size: 15px; line-height: 1.6;">
              Your task <strong>"${task.title}"</strong> has exceeded its deadline (${formattedDueDate}) and has been marked as <strong style="color: #dc2626;">DELAYED</strong>.
            </p>

            <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 14px 16px; border-radius: 4px; margin-bottom: 24px;">
              <strong style="color: #991b1b; font-size: 14px;">Immediate Action Required:</strong>
              <div style="color: #7f1d1d; font-size: 13px; margin-top: 4px;">
                Please submit your completion proof or update remarks immediately to minimize penalty on your monthly performance score.
              </div>
            </div>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 24px; text-align: center;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              © ${new Date().getFullYear()} Nexton Task Tracking System • Automated Notification
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  return await dispatchEmail({
    to: user.email,
    cc: manager?.email,
    subject,
    html,
    taskTitle: task.title,
  });
};

module.exports = {
  getTransporter,
  sendTask24hReminderEmail,
  sendTaskOverdueEmail,
  dispatchEmail,
};
