import crypto from 'crypto';
import User from '../models/user.js';
import { signToken, createSendToken } from '../utils/jwt.js';
import { sendVerificationEmail, sendWelcomeEmail } from '../utils/email.js';

const generateVerificationCode = () => {
  return crypto.randomInt(100000, 999999).toString();
};

// Register new user
export const register = async (req, res) => {
  try {
    console.log('Registration request body:', req.body); // Debug log
    
    // Check if req.body exists
    if (!req.body) {
      return res.status(400).json({
        status: 'fail',
        message: 'No data received in request body'
      });
    }

    const { name, email, password, contact_number } = req.body;
    
    // Check if required fields exist
    if (!name || !email || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide name, email, and password'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        status: 'fail',
        message: 'User already exists with this email.'
      });
    }

    // Create new user
    const newUser = await User.create({
      name,
      email,
      password,
      contact_number: contact_number || '',
      verification_code: generateVerificationCode(),
      verification_expires: Date.now() + 10 * 60 * 1000 // 10 minutes
    });

    console.log('User created successfully:', newUser.email); // Debug log

    // Send verification email
    try {
      await sendVerificationEmail(newUser, newUser.verification_code);
      console.log('Verification email sent to:', newUser.email); // Debug log
    } catch (error) {
      console.error('Email sending failed:', error); // Debug log
      // If email fails, delete the user and return error
      await User.findByIdAndDelete(newUser._id);
      return res.status(500).json({
        status: 'error',
        message: 'There was an error sending the verification email. Please try again.'
      });
    }

    // Generate token
    const token = signToken(newUser._id);

    res.status(201).json({
      status: 'success',
      message: 'Account created successfully. Please check your email for verification code.',
      data: {
        user: {
          id: newUser._id,
          name: newUser.name,
          email: newUser.email,
          contact_number: newUser.contact_number
        },
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error); // Debug log
    
    // Handle duplicate email error
    if (error.code === 11000) {
      return res.status(400).json({
        status: 'fail',
        message: 'User already exists with this email.'
      });
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(el => el.message);
      return res.status(400).json({
        status: 'fail',
        message: errors.join('. ')
      });
    }
    
    res.status(500).json({ // Changed to 500 for server errors
      status: 'error',
      message: 'Internal server error during registration'
    });
  }
};

// Verify email with code
export const verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;

    // Check if required fields exist
    if (!email || !code) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide email and verification code'
      });
    }

    const user = await User.findOne({ 
      email, 
      verification_code: code,
      verification_expires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid verification code or code has expired.'
      });
    }

    // Mark email as verified and clear verification code
    user.email_verified = true;
    user.verification_code = undefined;
    user.verification_expires = undefined;
    user.updated_at = new Date();
    await user.save({ validateBeforeSave: false });

    // Send welcome email
    try {
      await sendWelcomeEmail(user);
      console.log('Welcome email sent to:', user.email); // Debug log
    } catch (error) {
      console.error('Error sending welcome email:', error);
      // Don't fail the verification if welcome email fails
    }

    createSendToken(user, 200, res, 'Email verified successfully.');
  } catch (error) {
    console.error('Email verification error:', error); // Debug log
    res.status(500).json({
      status: 'error',
      message: 'Internal server error during email verification'
    });
  }
};

// Login user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email and password exist
    if (!email || !password) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide email and password.'
      });
    }

    // Check if user exists and password is correct
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({
        status: 'fail',
        message: 'Incorrect email or password.'
      });
    }

    // Check password
    const isPasswordCorrect = await user.correctPassword(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        status: 'fail',
        message: 'Incorrect email or password.'
      });
    }

    // Check if email is verified
    if (!user.email_verified) {
      return res.status(401).json({
        status: 'fail',
        message: 'Please verify your email before logging in.'
      });
    }

    createSendToken(user, 200, res, 'Logged in successfully.');
  } catch (error) {
    console.error('Login error:', error); // Debug log
    res.status(500).json({
      status: 'error',
      message: 'Internal server error during login'
    });
  }
};

// Resend verification code
export const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide an email address'
      });
    }

    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'No user found with this email address.'
      });
    }

    if (user.email_verified) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email is already verified.'
      });
    }

    // Generate new verification code
    const verificationCode = generateVerificationCode();
    user.verification_code = verificationCode;
    user.verification_expires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save({ validateBeforeSave: false });

    // Send verification email
    await sendVerificationEmail(user, verificationCode);
    console.log('Resent verification email to:', user.email); // Debug log

    res.status(200).json({
      status: 'success',
      message: 'Verification code sent successfully.'
    });
  } catch (error) {
    console.error('Resend verification error:', error); // Debug log
    res.status(500).json({
      status: 'error',
      message: 'Internal server error while resending verification'
    });
  }
};

// Get current user
export const getMe = async (req, res) => {
  try {
    // req.user is set by the auth middleware
    const user = await User.findById(req.user.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        user
      }
    });
  } catch (error) {
    console.error('Get user error:', error); // Debug log
    res.status(500).json({
      status: 'error',
      message: 'Internal server error while fetching user data'
    });
  }
};

// Update user profile
export const updateMe = async (req, res) => {
  try {
    const { name, contact_number } = req.body;

    // Check if there's data to update
    if (!name && !contact_number) {
      return res.status(400).json({
        status: 'fail',
        message: 'Please provide data to update'
      });
    }
    
    // Filter allowed fields
    const filteredBody = {};
    if (name) filteredBody.name = name;
    if (contact_number !== undefined) filteredBody.contact_number = contact_number;
    
    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      filteredBody,
      {
        new: true,
        runValidators: true
      }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully.',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    console.error('Update user error:', error); // Debug log
    res.status(500).json({
      status: 'error',
      message: 'Internal server error while updating profile'
    });
  }
};