// config/index.js
import dotenv from 'dotenv';
dotenv.config();

export default {
  jwt: {
    secret: process.env.JWT_SECRET || 'development-fallback-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '90d'
  },
  mongo: {
    uri: process.env.MONGO_URI,
    dbName: process.env.MONGO_DB_NAME
  },
  port: process.env.PORT || 5000
};