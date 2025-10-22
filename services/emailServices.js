// emailServices.js

import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASS
  }
});


export async function sendApprovalEmail(userEmail, userName) {
  const mailOptions = {
    from: `"SmartAgri Support" <${process.env.EMAIL_USER}>`,
    to: userEmail,
    replyTo: process.env.EMAIL_USER,
    subject: '🎉 Congratulations! Your Farmer Account Has Been Approved',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #2ecc71;">Hello ${userName},</h2>
        <p>Your farmer registration has been <strong>approved</strong> by the Agri Officer!</p>
        <p>You can now log in and start listing your fresh produce for buyers.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="http://localhost:5173/login" style="background-color: #2ecc71; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-size: 16px;">Log In Now</a>
        </div>
        <p>If you have any questions, contact our support team.</p>
        <p>Best regards,<br><strong>SmartAgri Team</strong></p>
        <hr>
        <small style="color: #888;">This is an automated message. Please do not reply directly.</small>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Approval email sent to ${userEmail}`);
    return true;
  } catch (error) {
    console.error("Error sending approval email:", error);
    return false;
  }
}

export async function sendVerificationEmail(email, token, userType = 'user') {
  const verifyUrl = `${process.env.BASE_URL}/verify-email?token=${token}`;

  const roleLabel = userType === 'officer' ? 'Agri Officer/Admin' : 'user';

  const mailOptions = {
    from: `"SmartAgri Support" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Verify Your SmartAgri Account',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #2ecc71;">Welcome to SmartAgri!</h2>
        <p>You have registered as a <strong>${roleLabel}</strong>.</p>
        <p>Please verify your email address to activate your account.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verifyUrl}" 
             style="background-color: #2ecc71; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-size: 16px;">
            Verify Email Address
          </a>
        </div>
        <p><small>This link expires in 24 hours.</small></p>
        <p>If you did not register, please ignore this email.</p>
        <p>Best regards,<br><strong>SmartAgri Team</strong></p>
        <hr>
        <small style="color: #888;">This is an automated message. Please do not reply directly.</small>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Verification email sent to ${email}`);
    return true;
  } catch (error) {
    console.error("Error sending verification email:", error);
    return false;
  }
}

export async function sendPasswordResetEmail(email, token) {
  const resetUrl = `${process.env.BASE_URL}/reset-password/${token}`;

  const mailOptions = {
    from: `"SmartAgri Support" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'SmartAgri - Password Reset',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #2ecc71;">Password Reset Request</h2>
        <p>You recently requested to reset your password for your SmartAgri account.</p>
        <p>Click the button below to choose a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" 
             style="background-color: #2ecc71; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-size: 16px;">
            Reset Password
          </a>
        </div>
        <p><strong>Note:</strong> This link expires in 1 hour. If you didn’t request a password reset, please ignore this email or contact support.</p>
        <p>We’re here to help,<br><strong>SmartAgri Team</strong></p>
        <hr style="border-top: 1px solid #eee;" />
        <small style="color: #888;">
          This is an automated message. Please do not reply directly.<br>
          © 2025 SmartAgri – Agricultural Product Management System
        </small>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email}`);
    return true;
  } catch (error) {
    console.error("Error sending password reset email:", error);
    return false;
  }
}

// === NEW FUNCTIONS: BLOCK / UNBLOCK EMAILS ===
// Added without modifying any existing code

// Template for blocked account
function getBlockEmailHtml(role) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Your Account Has Been Deactivated</title>
  <style>
    body { font-family: 'Segoe UI', sans-serif; background: #f8f9fa; color: #333; line-height: 1.6; }
    .container { max-width: 600px; margin: 30px auto; padding: 30px; background: white; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { text-align: center; color: #d32f2f; }
    .content { margin: 20px 0; }
    .footer { margin-top: 30px; font-size: 0.9em; color: #666; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>⚠️ Account Deactivated</h2>
    </div>
    <div class="content">
      <p>Dear Valued ${role.charAt(0).toUpperCase() + role.slice(1)},</p>
      <p>We regret to inform you that your SmartAgri account has been deactivated by the administrator.</p>
      <p>If you believe this is a mistake, please contact support at <a href="mailto:support@smartagri.lk">support@smartagri.lk</a>.</p>
      <p>Thank you for being part of our community.</p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} SmartAgri. All rights reserved.
    </div>
  </div>
</body>
</html>`;
}

// Template for unblocked account
function getUnblockEmailHtml(role) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Your Account Has Been Reactivated</title>
  <style>
    body { font-family: 'Segoe UI', sans-serif; background: #f8f9fa; color: #333; line-height: 1.6; }
    .container { max-width: 600px; margin: 30px auto; padding: 30px; background: white; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { text-align: center; color: #388e3c; }
    .content { margin: 20px 0; }
    .footer { margin-top: 30px; font-size: 0.9em; color: #666; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>✅ Account Reactivated</h2>
    </div>
    <div class="content">
      <p>Hello ${role.charAt(0).toUpperCase() + role.slice(1)},</p>
      <p>Good news! Your SmartAgri account has been reactivated. You can now log in and continue using the platform.</p>
      <p><a href="${process.env.BASE_URL}/login" style="color:#388e3c;">Login Now</a></p>
      <p>We’re happy to have you back!</p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} SmartAgri. All rights reserved.
    </div>
  </div>
</body>
</html>`;
}

/**
 * Sends email notification when user is blocked or unblocked
 * @param {string} to - Recipient email
 * @param {string} status - 'blocked' or 'unblocked'
 * @param {string} role - User role (farmer, buyer, driver, agriOfficer)
 */
export async function sendAccountStatusEmail(to, status, role) {
  let subject, html;

  if (status === 'blocked') {
    subject = "Your SmartAgri Account Has Been Deactivated";
    html = getBlockEmailHtml(role);
  } else if (status === 'unblocked') {
    subject = "Your SmartAgri Account Has Been Reactivated";
    html = getUnblockEmailHtml(role);
  } else {
    console.warn("Invalid status type:", status);
    return false;
  }

  const mailOptions = {
    from: `"SmartAgri Support" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ ${status === 'blocked' ? 'Blocked' : 'Unblocked'} email sent to ${to}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send ${status} email to ${to}:`, error);
    return false;
  }
}

/**
 * Sends email notification when user deactivates their own account
 * @param {string} to - Recipient email
 * @param {string} userName - Full name of the user
 * @param {string} role - User role (farmer, buyer, driver, agriOfficer)
 */
export async function sendDeactivationEmail(to, userName, role) {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Your Account Has Been Deactivated</title>
  <style>
    body { font-family: 'Segoe UI', sans-serif; background: #f8f9fa; color: #333; line-height: 1.6; }
    .container { max-width: 600px; margin: 30px auto; padding: 30px; background: white; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
    .header { text-align: center; color: #d32f2f; }
    .content { margin: 20px 0; }
    .footer { margin-top: 30px; font-size: 0.9em; color: #666; text-align: center; }
    .highlight { background-color: #fff3cd; padding: 12px; border-left: 4px solid #ffc107; margin: 15px 0; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>⚠️ Account Deactivated</h2>
    </div>
    <div class="content">
      <p>Dear ${userName},</p>
      <p>We have successfully deactivated your SmartAgri account as requested.</p>

      <p>If you ever wish to reactivate your account, please contact our support team at <a href="mailto:support@smartagri.lk">support@smartagri.lk</a>.</p>
      <p>Thank you for being part of SmartAgri!</p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} SmartAgri. All rights reserved.
    </div>
  </div>
</body>
</html>`;

  const mailOptions = {
    from: `"SmartAgri Support" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Your SmartAgri Account Has Been Deactivated",
    html
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ Deactivation email sent to ${to}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send deactivation email to ${to}:`, error);
    return false;
  }
}

export async function sendReplyEmail(userEmail, subject, replyMessage) {
  const mailOptions = {
    from: `"SmartAgri Support" <${process.env.EMAIL_USER}>`,
    to: userEmail,
    replyTo: process.env.EMAIL_USER,

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #2ecc71;">Hello,</h2>
        <p>Thank you for contacting SmartAgri. Here is a reply from our support team:</p>
        <div style="background-color: #f9f9f9; padding: 15px; border-left: 4px solid #2ecc71; margin: 20px 0; font-style: italic;">
          "${replyMessage}"
        </div>
        <p>If you need further assistance, feel free to reply to this email or contact us again through the platform.</p>
        <p>Best regards,<br><strong>SmartAgri Support Team</strong></p>
        <hr>
        <small style="color: #888;">This is an automated message. Please do not reply directly.</small>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Reply email sent to ${userEmail}`);
    return true;
  } catch (error) {
    console.error("Error sending reply email:", error);
    return false;
  }
}