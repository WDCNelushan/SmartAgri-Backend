import nodemailer from 'nodemailer';

// Configure transporter (Gmail example)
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