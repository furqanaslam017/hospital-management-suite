// Simple helper script to prepare Mongo collections and indexes for attendance module
// Usage:
//   node migrations/createAttendanceCollections.js

const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { DB_URL } = require('../server/src/config');
const Attendance = require('../server/src/models/Attendance');
const Employee = require('../server/src/models/Employee');
const DeviceUser = require('../server/src/models/DeviceUser');

async function main() {
  await mongoose.connect(DB_URL, { serverSelectionTimeoutMS: 5000 });
  console.log('Connected to Mongo at', DB_URL);

  console.log('Ensuring indexes...');
  await Attendance.init();
  await Employee.init();
  await DeviceUser.init();

  console.log('Indexes created for Attendance, Employee, DeviceUser');

  await mongoose.connection.close();
  console.log('Done.');
}

main().catch((err) => {
  console.error('Migration failed', err);
  process.exit(1);
});
