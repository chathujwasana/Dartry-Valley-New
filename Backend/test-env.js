// test-env.js
import dotenv from 'dotenv';
dotenv.config();

console.log('Testing environment variables:');
console.log('PORT:', process.env.PORT);
console.log('MONGO_URI exists:', !!process.env.MONGO_URI);
console.log('MONGO_DB_NAME:', process.env.MONGO_DB_NAME);
console.log('JWT_SECRET exists:', !!process.env.JWT_SECRET);
console.log('JWT_EXPIRES_IN:', process.env.JWT_EXPIRES_IN);