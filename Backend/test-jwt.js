import jwt from 'jsonwebtoken';

const payload = { userId: 'test-user', email: 'test@example.com' };
const secret = 'fIjWM/xvlnEnDgGZaQps11NyHMJOjJBidp16K6fepLiV1RQa1LtmSgxBktfYkFtUPw8BljVcSnFQKI+EkuTX/g==';

try {
  const token = jwt.sign(payload, secret, { expiresIn: '90d' });
  console.log('✅ JWT Token generated successfully:');
  console.log(token);
  
  // Verify the token
  const decoded = jwt.verify(token, secret);
  console.log('✅ Token verified successfully:');
  console.log(decoded);
} catch (error) {
  console.log('❌ Error:', error.message);
}