/**
 * Basic security tests (no framework required)
 * Run with: node tests/security-check.js
 */

require('dotenv').config({ path: '../server/.env' });

console.log('=== Security Configuration Check ===\n');

const checks = {
  'JWT_SECRET is set': process.env.JWT_SECRET !== undefined,
  'JWT_SECRET is not default placeholder': !['CHANGE_THIS_TO_A_STRONG_RANDOM_SECRET', 'secret', 'password', '123456'].includes(process.env.JWT_SECRET || ''),
  'JWT_SECRET is strong enough': (process.env.JWT_SECRET || '').length >= 32,
  'NODE_ENV is set': process.env.NODE_ENV !== undefined,
  'MongoDB URI is set': process.env.HOSPITAL_MONGO_URI !== undefined,
};

let passed = 0;
let failed = 0;

for (const [check, result] of Object.entries(checks)) {
  if (result) {
    console.log(`✅ ${check}`);
    passed++;
  } else {
    console.log(`❌ ${check}`);
    failed++;
  }
}

console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);

if (failed > 0) {
  console.log('\n⚠️  Security configuration issues detected!');
  console.log('Fix before deploying to production.');
  process.exit(1);
} else {
  console.log('\n✅ All security checks passed!');
  process.exit(0);
}
