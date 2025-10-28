// React Login Form Test
// Run this in the browser console on the login page

const testReactLogin = async () => {
    console.log('=== TESTING REACT LOGIN FORM ===');
    
    // Check if we're on the login page
    if (window.location.pathname !== '/login') {
        console.log('❌ Not on login page. Navigate to /login first.');
        return;
    }
    
    // Fill the form
    const emailInput = document.querySelector('input[type="email"]');
    const passwordInput = document.querySelector('input[type="password"]');
    const submitButton = document.querySelector('button[type="submit"]');
    
    if (!emailInput || !passwordInput || !submitButton) {
        console.log('❌ Could not find form elements');
        return;
    }
    
    console.log('✅ Found form elements');
    
    // Fill with test credentials
    emailInput.value = 'demo@test.com';
    passwordInput.value = 'Demo123456';
    
    // Trigger React events
    emailInput.dispatchEvent(new Event('input', { bubbles: true }));
    passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
    
    console.log('✅ Filled form with test credentials');
    
    // Submit the form
    console.log('🚀 Submitting form...');
    submitButton.click();
    
    // Monitor for success/error messages
    setTimeout(() => {
        const errorDiv = document.querySelector('[style*="color: #721c24"]');
        const successDiv = document.querySelector('[style*="color: green"]');
        
        if (errorDiv && errorDiv.textContent.trim()) {
            console.log('❌ Login error:', errorDiv.textContent);
        } else if (successDiv && successDiv.textContent.trim()) {
            console.log('✅ Login success:', successDiv.textContent);
        } else {
            console.log('ℹ️ No immediate feedback, check browser console for detailed logs');
        }
    }, 2000);
};

// Test navigation
const testReactNavigation = () => {
    console.log('=== TESTING REACT NAVIGATION ===');
    
    // Try to navigate to weather page
    window.location.hash = '#/weather';
    setTimeout(() => {
        if (window.location.pathname === '/weather') {
            console.log('✅ Navigation to /weather successful');
        } else {
            console.log('❌ Navigation failed, still on:', window.location.pathname);
            // Try direct navigation
            window.location.href = '/weather';
        }
    }, 1000);
};

// Export functions to window for manual execution
window.testReactLogin = testReactLogin;
window.testReactNavigation = testReactNavigation;

console.log('React test functions loaded:');
console.log('- testReactLogin() - Test the React login form');
console.log('- testReactNavigation() - Test React Router navigation');