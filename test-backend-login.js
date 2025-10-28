const http = require('http');

const testData = JSON.stringify({
  email: 'demo@test.com',
  password: 'Demo123456'
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(testData)
  }
};

console.log('Testing backend login endpoint...');
console.log('Request:', options);
console.log('Data:', testData);

const req = http.request(options, (res) => {
  console.log('Status:', res.statusCode);
  console.log('Headers:', res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response body:', data);
    try {
      const parsed = JSON.parse(data);
      console.log('Parsed response:', parsed);
      
      if (res.statusCode === 200) {
        console.log('✅ Backend login successful!');
        console.log('User:', parsed.user);
        console.log('Token present:', !!parsed.token);
      } else {
        console.log('❌ Backend login failed:', parsed.error);
      }
    } catch (error) {
      console.log('❌ Failed to parse response:', error.message);
    }
  });
});

req.on('error', (error) => {
  console.log('❌ Request error:', error.message);
});

req.write(testData);
req.end();