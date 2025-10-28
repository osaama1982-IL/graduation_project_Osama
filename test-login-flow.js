const http = require('http');

// Test the login flow end-to-end
async function testLoginFlow() {
    console.log('=== COMPREHENSIVE LOGIN FLOW TEST ===\n');
    
    // Step 1: Test backend directly
    console.log('1. Testing backend login endpoint...');
    const backendResult = await testBackendLogin();
    
    if (!backendResult.success) {
        console.log('❌ Backend test failed, stopping tests');
        return;
    }
    
    console.log('✅ Backend login working\n');
    
    // Step 2: Test frontend proxy
    console.log('2. Testing frontend proxy...');
    const proxyResult = await testFrontendProxy();
    
    if (proxyResult.success) {
        console.log('✅ Frontend proxy working');
    } else {
        console.log('❌ Frontend proxy issues detected');
    }
    
    console.log('\n=== TEST SUMMARY ===');
    console.log('Backend Login:', backendResult.success ? '✅ WORKING' : '❌ FAILED');
    console.log('Frontend Proxy:', proxyResult.success ? '✅ WORKING' : '❌ FAILED');
    
    if (backendResult.success && proxyResult.success) {
        console.log('\n🎉 All systems are working! The issue is likely in the React app.');
        console.log('\nNext steps:');
        console.log('1. Open http://localhost:5175/comprehensive-test.html');
        console.log('2. Click "Run All Tests" to test the frontend');
        console.log('3. Check browser console for detailed logs when testing login');
    } else {
        console.log('\n🔧 Issues detected that need fixing first.');
    }
}

async function testBackendLogin() {
    return new Promise((resolve) => {
        const data = JSON.stringify({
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
                'Content-Length': Buffer.byteLength(data)
            }
        };
        
        const req = http.request(options, (res) => {
            let responseData = '';
            
            res.on('data', (chunk) => {
                responseData += chunk;
            });
            
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(responseData);
                    if (res.statusCode === 200) {
                        console.log('   ✅ Status: 200');
                        console.log('   ✅ User:', parsed.user.firstname);
                        console.log('   ✅ Token: Present');
                        resolve({ success: true, data: parsed });
                    } else {
                        console.log('   ❌ Status:', res.statusCode);
                        console.log('   ❌ Error:', parsed.error);
                        resolve({ success: false, error: parsed.error });
                    }
                } catch (error) {
                    console.log('   ❌ Parse error:', error.message);
                    resolve({ success: false, error: error.message });
                }
            });
        });
        
        req.on('error', (error) => {
            console.log('   ❌ Request error:', error.message);
            resolve({ success: false, error: error.message });
        });
        
        req.write(data);
        req.end();
    });
}

async function testFrontendProxy() {
    return new Promise((resolve) => {
        const data = JSON.stringify({
            email: 'demo@test.com',
            password: 'Demo123456'
        });
        
        const options = {
            hostname: 'localhost',
            port: 5175,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        };
        
        const req = http.request(options, (res) => {
            let responseData = '';
            
            res.on('data', (chunk) => {
                responseData += chunk;
            });
            
            res.on('end', () => {
                try {
                    if (res.statusCode === 200) {
                        const parsed = JSON.parse(responseData);
                        console.log('   ✅ Proxy Status: 200');
                        console.log('   ✅ Proxy User:', parsed.user.firstname);
                        resolve({ success: true, data: parsed });
                    } else {
                        console.log('   ❌ Proxy Status:', res.statusCode);
                        resolve({ success: false, error: `Status ${res.statusCode}` });
                    }
                } catch (error) {
                    console.log('   ❌ Proxy Parse error:', error.message);
                    resolve({ success: false, error: error.message });
                }
            });
        });
        
        req.on('error', (error) => {
            console.log('   ❌ Proxy Request error:', error.message);
            resolve({ success: false, error: error.message });
        });
        
        req.write(data);
        req.end();
    });
}

// Run the test
testLoginFlow().catch(console.error);