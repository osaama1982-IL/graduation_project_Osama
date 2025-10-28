const { spawn } = require('child_process');
const path = require('path');

// Change to backend directory
const backendPath = path.join(__dirname, 'backend');
process.chdir(backendPath);

console.log('Starting backend server...');
console.log('Backend directory:', backendPath);

// Start the backend server
const backend = spawn('node', ['index.js'], {
  stdio: 'inherit',
  shell: true,
  cwd: backendPath
});

backend.on('error', (err) => {
  console.error('Failed to start backend:', err);
});

backend.on('close', (code) => {
  console.log(`Backend process exited with code ${code}`);
});