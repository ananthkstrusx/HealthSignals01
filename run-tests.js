
// This is a helper script that can be used to run tests outside of package.json
console.log('Running tests for the dashboard and auth modules...');

// Update path to include dashboard tests
require('jest').run(['src/tests/dashboard', 'src/tests/auth']);
