const net = require('net');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

let inflightStart = null;

function isLocalHostname(hostname) {
  if (!hostname) return false;
  const normalized = String(hostname).trim().toLowerCase().replace(/^\[|\]$/g, '');
  return normalized === '127.0.0.1' || normalized === 'localhost' || normalized === '::1';
}

function parseLocalMongoTarget(mongoUri) {
  if (!mongoUri || typeof mongoUri !== 'string') return null;
  if (mongoUri.startsWith('mongodb+srv://')) return null;
  try {
    const parsed = new URL(mongoUri);
    // Skip replica-set multi-host URIs
    if (mongoUri.includes(',')) return null;
    if (!isLocalHostname(parsed.hostname)) return null;
    const port = Number(parsed.port) || 27017;
    return { hostname: parsed.hostname, port };
  } catch {
    return null;
  }
}

function checkTcpOnce(host, port, timeoutMs = 500) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch {}
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

async function isPortOpen(hostname, port) {
  const host = String(hostname || '127.0.0.1').replace(/^\[|\]$/g, '');
  if (host === 'localhost') {
    if (await checkTcpOnce('127.0.0.1', port)) return true;
    return await checkTcpOnce('::1', port);
  }
  return await checkTcpOnce(host, port);
}

function findMongodBinary() {
  const fromEnv = process.env.MONGOD_PATH && String(process.env.MONGOD_PATH).trim();
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;

  if (process.platform === 'win32') {
    const baseDirs = [
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'MongoDB', 'Server'),
      path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'MongoDB', 'Server'),
    ];
    for (const base of baseDirs) {
      try {
        if (!fs.existsSync(base)) continue;
        const versions = fs.readdirSync(base, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name)
          .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
        for (const ver of versions) {
          const exe = path.join(base, ver, 'bin', 'mongod.exe');
          if (fs.existsSync(exe)) return exe;
        }
      } catch {}
    }
    return 'mongod.exe';
  }

  return 'mongod';
}

function isWritableDir(dirPath) {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    const probe = path.join(dirPath, `.write-probe-${process.pid}`);
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function resolveWritableDbPath() {
  const candidates = [
    process.env.MONGO_DB_PATH && path.resolve(process.env.MONGO_DB_PATH),
    path.resolve(__dirname, '..', 'data', 'db'),
    path.join(
      process.env.LOCALAPPDATA || process.env.APPDATA || os.homedir() || os.tmpdir(),
      'HospitalManagement',
      'mongodb-data'
    ),
  ].filter(Boolean);

  for (const dir of candidates) {
    if (isWritableDir(dir)) return dir;
  }
  throw new Error('No writable directory available for local MongoDB dbPath');
}

function readTail(filePath, lines = 15) {
  try {
    if (!fs.existsSync(filePath)) return '';
    const content = fs.readFileSync(filePath, 'utf8');
    return content.split(/\r?\n/).filter(Boolean).slice(-lines).join('\n');
  } catch {
    return '';
  }
}

async function startLocalMongoInternal(mongoUri) {
  const target = parseLocalMongoTarget(mongoUri);
  if (!target) return { managed: false, ready: false };

  if (await isPortOpen(target.hostname, target.port)) {
    return { managed: false, ready: true };
  }

  const mongodBin = findMongodBinary();
  const dbPath = resolveWritableDbPath();
  const logPath = path.join(dbPath, 'mongod.log');

  console.log(`[hospital-db] Port ${target.port} not reachable; starting local mongod (${mongodBin}) with dbPath="${dbPath}"`);

  let exited = false;
  let exitInfo = null;
  let spawnErr = null;

  const args = [
    '--dbpath', dbPath,
    '--port', String(target.port),
    '--bind_ip', '127.0.0.1',
    '--logpath', logPath,
    '--logappend',
  ];

  const child = spawn(mongodBin, args, {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });

  child.on('error', (err) => {
    spawnErr = err;
    exited = true;
  });
  child.on('exit', (code, signal) => {
    exitInfo = { code, signal };
    exited = true;
  });
  child.unref();

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (spawnErr) {
      console.error('[hospital-db] Failed to spawn local mongod:', spawnErr.message || spawnErr);
      return { managed: true, ready: false, error: spawnErr.message || String(spawnErr) };
    }
    if (await isPortOpen('127.0.0.1', target.port)) {
      console.log(`[hospital-db] Local mongod is ready on 127.0.0.1:${target.port} (pid=${child.pid})`);
      return { managed: true, ready: true, pid: child.pid, dbPath };
    }
    if (exited) {
      const tail = readTail(logPath);
      console.error('[hospital-db] Local mongod exited early:', exitInfo, tail ? `\n${tail}` : '');
      return { managed: true, ready: false, error: `mongod exited (${exitInfo?.code ?? exitInfo?.signal ?? 'unknown'})` };
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  const tail = readTail(logPath);
  console.warn('[hospital-db] Timed out waiting for local mongod to open port', target.port, tail ? `\n${tail}` : '');
  return { managed: true, ready: false, error: 'Timed out starting mongod' };
}

async function ensureLocalMongoRunning(mongoUri) {
  if (!inflightStart) {
    inflightStart = startLocalMongoInternal(mongoUri).finally(() => {
      inflightStart = null;
    });
  }
  return inflightStart;
}

module.exports = {
  ensureLocalMongoRunning,
  parseLocalMongoTarget,
};
