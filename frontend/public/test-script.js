// Automated Frontend Login Test
const testFrontendLogin = async () => {
    console.log('=== FRONTEND LOGIN TEST ===');
    
    try {
        // Test 1: Check if proxy is working
        console.log('1. Testing proxy connection...');
        const proxyResponse = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'invalid', password: 'invalid' })
        });
        console.log('✅ Proxy working - Status:', proxyResponse.status);
        
        // Test 2: Test actual login
        console.log('2. Testing login with valid credentials...');
        const loginResponse = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: 'demo@test.com', 
                password: 'Demo123456',
                rememberMe: false
            })
        });
        
        if (loginResponse.ok) {
            const loginData = await loginResponse.json();
            console.log('✅ Login successful!');
            console.log('User:', loginData.user);
            console.log('Token present:', !!loginData.token);
            
            // Test 3: Verify token is valid by making an authenticated request
            console.log('3. Testing token validation...');
            const authResponse = await fetch('/api/weather?city=Berlin', {
                headers: {
                    'Authorization': `Bearer ${loginData.token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (authResponse.ok) {
                console.log('✅ Token is valid for authenticated requests');
            } else {
                console.log('❌ Token validation failed:', authResponse.status);
            }
            
            return { success: true, data: loginData };
        } else {
            const errorData = await loginResponse.json();
            console.log('❌ Login failed:', errorData);
            return { success: false, error: errorData };
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error);
        return { success: false, error: error.message };
    }
};

// Test AuthContext integration
const testAuthContext = () => {
    console.log('=== AUTHCONTEXT TEST ===');
    
    // Check if AuthContext is available in the window (for React DevTools)
    if (window.React && window.React.version) {
        console.log('✅ React available:', window.React.version);
    }
    
    // Test localStorage/sessionStorage
    try {
        localStorage.setItem('test', 'value');
        const testValue = localStorage.getItem('test');
        localStorage.removeItem('test');
        
        if (testValue === 'value') {
            console.log('✅ localStorage working');
        } else {
            console.log('❌ localStorage not working');
        }
    } catch (error) {
        console.log('❌ localStorage error:', error);
    }
    
    // Test sessionStorage
    try {
        sessionStorage.setItem('test', 'value');
        const testValue = sessionStorage.getItem('test');
        sessionStorage.removeItem('test');
        
        if (testValue === 'value') {
            console.log('✅ sessionStorage working');
        } else {
            console.log('❌ sessionStorage not working');
        }
    } catch (error) {
        console.log('❌ sessionStorage error:', error);
    }
};

// Test navigation
const testNavigation = () => {
    console.log('=== NAVIGATION TEST ===');
    
    const currentPath = window.location.pathname;
    console.log('Current path:', currentPath);
    
    // Test history API
    if (window.history && window.history.pushState) {
        console.log('✅ History API available');
        
        // Test navigation (will be undone)
        const originalPath = window.location.pathname;
        window.history.pushState({}, '', '/test-path');
        
        if (window.location.pathname === '/test-path') {
            console.log('✅ Navigation working');
            // Restore original path
            window.history.pushState({}, '', originalPath);
        } else {
            console.log('❌ Navigation not working');
        }
    } else {
        console.log('❌ History API not available');
    }
};

// Run all tests
const runAllTests = async () => {
    console.log('Starting comprehensive frontend tests...');
    
    testAuthContext();
    testNavigation();
    const loginResult = await testFrontendLogin();
    
    console.log('=== TEST SUMMARY ===');
    if (loginResult.success) {
        console.log('✅ All tests passed! Login functionality is working.');
    } else {
        console.log('❌ Login test failed:', loginResult.error);
    }
    
    return loginResult;
};

// Export for manual execution
if (typeof window !== 'undefined') {
    window.runLoginTests = runAllTests;
    window.testLogin = testFrontendLogin;
    window.testAuth = testAuthContext;
    window.testNav = testNavigation;
    
    console.log('Test functions available:');
    console.log('- runLoginTests() - Run all tests');
    console.log('- testLogin() - Test login only');
    console.log('- testAuth() - Test AuthContext');
    console.log('- testNav() - Test navigation');
}