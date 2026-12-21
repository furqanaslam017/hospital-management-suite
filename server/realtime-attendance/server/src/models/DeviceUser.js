const mongoose = require('mongoose');

const DeviceUserSchema = new mongoose.Schema(
  {
    deviceUserId: { type: String, required: true, unique: true },
    biometricId: { type: String },
    deviceId: { type: String },
    firstSeenAt: { type: Date },
    lastPunchAt: { type: Date },
    punchCount: { type: Number, default: 0 },
    mappedEmployeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('DeviceUser', DeviceUserSchema);
