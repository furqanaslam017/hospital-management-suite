// Basic sanity test for bridge normalization

const { normalizeLog, normalizeLogs } = require('../bridge/normalize');

function run() {
  const sample = {
    deviceUserId: 123,
    timestamp: '2025-11-17T08:12:23.000Z',
    type: 0,
  };

  const one = normalizeLog(sample, 'K40-192.168.1.201:4370');
  if (!one) {
    console.error('normalizeLog returned null');
    process.exit(1);
  }

  if (one.userId !== '123') {
    console.error('Expected userId "123", got', one.userId);
    process.exit(1);
  }

  if (one.punchType !== 'IN') {
    console.error('Expected punchType IN, got', one.punchType);
    process.exit(1);
  }

  const many = normalizeLogs([sample], 'K40-192.168.1.201:4370');
  if (!Array.isArray(many) || many.length !== 1) {
    console.error('normalizeLogs failed, expected 1 item');
    process.exit(1);
  }

  console.log('bridge.normalize.test: OK');
}

run();
