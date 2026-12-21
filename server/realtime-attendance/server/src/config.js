const path = require('path');
const dotenv = require('dotenv');

// Load env from module root (realtime-attendance/.env)
const envPath = path.join(__dirname, '..', '..', '.env');
dotenv.config({ path: envPath });

function getEnv(name, defaultValue) {
  if (process.env[name] !== undefined && process.env[name] !== '') {
    return process.env[name];
  }
  return defaultValue;
}

const DB_URL = getEnv('DB_URL', 'mongodb://localhost:27017/hospital_attendance');
const HTTP_PORT = parseInt(getEnv('HTTP_PORT', getEnv('SOCKET_PORT', '4000')), 10);
const SOCKET_PORT = HTTP_PORT;

module.exports = {
  DB_URL,
  HTTP_PORT,
  SOCKET_PORT,
  DEVICE_IP: getEnv('DEVICE_IP', '192.168.1.201'),
  DEVICE_PORT: parseInt(getEnv('DEVICE_PORT', '4370'), 10),
};
