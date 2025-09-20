import nodemailer from 'nodemailer';

// Create transporter
export const createTransporter = () => {
  return nodemailer.createTransporter({
    service: 'Gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Send email function
export const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `Dartry Valley Tea <${process.env.EMAIL_USER}>`,
      to: options.email,
      subject: options.subject,
      html: options.html
    };
    
    const result = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
};

// Send verification email
export const sendVerificationEmail = async (user, verificationCode) => {
  const subject = 'Verify Your Email Address - Dartry Valley Tea';
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #3b82f6; text-align: center;">Email Verification</h2>
      <p>Hello ${user.name},</p>
      <p>Thank you for registering with Dartry Valley Tea. Please use the verification code below to verify your email address:</p>
      <div style="background-color: #f3f4f6; padding: 20px; text-align: center; margin: 25px 0; border-radius: 8px;">
        <h1 style="color: #3b82f6; margin: 0; letter-spacing: 8px; font-size: 32px;">${verificationCode}</h1>
      </div>
      <p style="color: #6b7280; font-size: 14px; text-align: center;">This code will expire in 10 minutes.</p>
      <p>If you didn't create an account with us, please ignore this email.</p>
      <br>
      <p>Best regards,<br>The Dartry Valley Tea Team</p>
    </div>
  `;

  return await sendEmail({
    email: user.email,
    subject,
    html
  });
};

// Send welcome email
export const sendWelcomeEmail = async (user) => {
  const subject = 'Welcome to Dartry Valley Tea!';
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #3b82f6; text-align: center;">Welcome to Dartry Valley Tea!</h2>
      <p>Hello ${user.name},</p>
      <p>Thank you for verifying your email and joining the Dartry Valley Tea community!</p>
      <p>We're excited to have you on board. You can now enjoy all the features of our application.</p>
      <br>
      <p>Best regards,<br>The Dartry Valley Tea Team</p>
    </div>
  `;

  return await sendEmail({
    email: user.email,
    subject,
    html
  });
};