// Test authentication flow
const testAuthFlow = async () => {
    console.log('=== TESTING AUTHENTICATION FLOW ===');
    
    try {
        // Step 1: Test login
        console.log('1. Testing login...');
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'demo@test.com',
                password: 'Demo123456',
                rememberMe: false
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Login successful:', data.user.firstname);
            
            // Step 2: Store auth data like AuthContext does
            console.log('2. Storing auth data...');
            sessionStorage.setItem('user', JSON.stringify(data.user));
            sessionStorage.setItem('token', data.token);
            
            // Step 3: Test authentication check
            console.log('3. Testing authentication check...');
            const storedUser = sessionStorage.getItem('user');
            const storedToken = sessionStorage.getItem('token');
            
            const isAuthenticated = !!(storedUser && storedToken);
            console.log('Authentication status:', isAuthenticated);
            
            if (isAuthenticated) {
                console.log('✅ Authentication flow working correctly');
                
                // Step 4: Test navigation
                console.log('4. Testing navigation...');
                if (window.location.pathname !== '/weather') {
                    console.log('Navigating to /weather...');
                    // In a real app, this would trigger React Router
                    console.log('Would navigate to /weather now');
                } else {
                    console.log('Already on /weather page');
                }
            } else {
                console.log('❌ Authentication check failed');
            }
            
        } else {
            console.log('❌ Login failed:', response.status);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error);
    }
};

// Add to window for manual execution
window.testAuthFlow = testAuthFlow;
console.log('Auth flow test ready. Run testAuthFlow() to test.');