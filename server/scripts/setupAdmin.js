/**
 * Setup script to create the first admin user
 * Run this after fresh installation: node server/scripts/setupAdmin.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || process.env.HOSPITAL_MONGO_URI || 'mongodb://127.0.0.1:27017/hospital';

async function setupAdmin() {
  try {
    await mongoose.connect(mongoUri);
    console.log('[setup] Connected to MongoDB');

    // Check if admin already exists
    const User = require('../models/User');
    const existingAdmin = await User.findOne({ username: 'admin' });
    
    if (existingAdmin) {
      console.log('[setup] Admin user already exists. Skipping creation.');
      console.log('[setup] To reset admin, delete the user from the database first.');
      process.exit(0);
    }

    // Prompt for admin credentials
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const ask = (question) => new Promise(resolve => rl.question(question, resolve));

    console.log('\n=== Hospital Management Suite - First Admin Setup ===\n');
    
    const username = await ask('Enter admin username (default: admin): ') || 'admin';
    const password = await ask('Enter admin password (min 6 characters): ');
    const confirmPassword = await ask('Confirm password: ');
    const name = await ask('Enter admin full name: ');

    rl.close();

    if (password.length < 6) {
      console.error('[setup] Password must be at least 6 characters');
      process.exit(1);
    }

    if (password !== confirmPassword) {
      console.error('[setup] Passwords do not match');
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const admin = await User.create({
      username,
      passwordHash,
      name,
      role: 'admin'
    });

    console.log('\n[setup] Admin user created successfully!');
    console.log('[setup] Username:', username);
    console.log('[setup] You can now login with these credentials.');
    console.log('\n⚠️  IMPORTANT: Store these credentials securely. There is no password recovery mechanism yet.\n');

    process.exit(0);
  } catch (err) {
    console.error('[setup] Error:', err.message);
    process.exit(1);
  }
}

setupAdmin();
