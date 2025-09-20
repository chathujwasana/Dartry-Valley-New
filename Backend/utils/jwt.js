import jwt from 'jsonwebtoken';
import config from '../config/index.js';

export const signToken = (id) => {
  return jwt.sign({ id }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
};

export const verifyToken = (token) => {
  return new Promise((resolve, reject) => {
    jwt.verify(token, config.jwt.secret, (err, decoded) => {
      if (err) {
        reject(err);
      } else {
        resolve(decoded);
      }
    });
  });
};

// Create token and send response
export const createSendToken = (user, statusCode, res, message) => {
  const token = signToken(user._id);
  
  // Remove password and sensitive data from output
  user.password = undefined;
  user.verification_code = undefined;
  user.verification_expires = undefined;

  res.status(statusCode).json({
    status: 'success',
    message,
    data: {
      user,
      token
    }
  });
};