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
          <a href="https://smartagri.vercel.app/login" style="background-color: #2ecc71; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-size: 16px;">Log In Now</a>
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