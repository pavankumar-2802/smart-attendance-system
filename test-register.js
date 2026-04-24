import http from 'http';

const registerData = JSON.stringify({
  name: 'Test User 2',
  email: 'test2@example.com',
  password: 'password',
  role: 'student',
  department: 'CS'
});

const req = http.request({
  hostname: 'localhost',
  port: 3001,
  path: '/api/auth/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(registerData)
  }
}, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    console.log('Register Status:', res.statusCode);
    console.log('Register Headers:', res.headers);
    console.log('Register Body:', data);
    
    const cookies = res.headers['set-cookie'];
    if (!cookies) {
      console.log('No cookies set!');
      return;
    }
    const cookie = cookies[0].split(';')[0];
    
    // Now enroll face
    const enrollData = JSON.stringify({
      descriptors: [[0.1, 0.2, 0.3]]
    });
    
    const enrollReq = http.request({
      hostname: 'localhost',
      port: 3001,
      path: '/api/enrollment/face',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(enrollData),
        'Cookie': cookie
      }
    }, (res2) => {
      let data2 = '';
      res2.on('data', (chunk) => data2 += chunk);
      res2.on('end', () => {
        console.log('Enroll Status:', res2.statusCode);
        console.log('Enroll Body:', data2);
      });
    });
    enrollReq.write(enrollData);
    enrollReq.end();
  });
});
req.write(registerData);
req.end();
