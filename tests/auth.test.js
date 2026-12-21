/**
 * Basic authentication tests
 * Run with: npm test
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');

describe('Authentication Security', () => {
  test('JWT_SECRET must be set', () => {
    expect(process.env.JWT_SECRET).toBeDefined();
    expect(process.env.JWT_SECRET).not.toBe('secret');
    expect(process.env.JWT_SECRET).not.toBe('password');
    expect(process.env.JWT_SECRET).not.toBe('CHANGE_THIS_TO_A_STRONG_RANDOM_SECRET');
  });

  test('JWT_SECRET should be strong (at least 32 characters)', () => {
    if (process.env.JWT_SECRET) {
      expect(process.env.JWT_SECRET.length).toBeGreaterThanOrEqual(32);
    }
  });

  test('JWT token verification requires secret', () => {
    const token = jwt.sign({ id: 'test' }, 'test-secret');
    expect(() => {
      jwt.verify(token, process.env.JWT_SECRET || 'different-secret');
    }).toThrow();
  });
});
