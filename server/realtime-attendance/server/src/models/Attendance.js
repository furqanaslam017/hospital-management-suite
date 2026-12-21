const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema(
  {
    deviceId: { type: String, required: true },
    deviceUserId: { type: String, required: true, index: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    employeeCode: { type: String },
    employeeName: { type: String },
    department: { type: String },
    timestamp: { type: Date, required: true, index: true },
    punchType: { type: String, enum: ['IN', 'OUT', 'UNKNOWN'], default: 'UNKNOWN' },
    date: { type: String, index: true }, // YYYY-MM-DD
    meta: { type: mongoose.Schema.Types.Mixed },
    receivedAt: { type: Date, default: Date.now },
    ackAt: { type: Date },
    ackBy: { type: String },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Attendance', AttendanceSchema);
