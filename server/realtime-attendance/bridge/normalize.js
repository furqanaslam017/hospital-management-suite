function parseTimestamp(tsRaw) {
  if (!tsRaw) {
    return new Date();
  }

  if (tsRaw instanceof Date) {
    return isNaN(tsRaw.getTime()) ? new Date() : tsRaw;
  }

  if (typeof tsRaw === 'number') {
    // many ZKTeco devices return Unix seconds
    const d = tsRaw > 1e12 ? new Date(tsRaw) : new Date(tsRaw * 1000);
    return isNaN(d.getTime()) ? new Date() : d;
  }

  if (typeof tsRaw === 'string') {
    const d = new Date(tsRaw);
    return isNaN(d.getTime()) ? new Date() : d;
  }

  return new Date();
}

function detectPunchType(log) {
  const typeField =
    log?.type !== undefined && log?.type !== null
      ? log.type
      : log?.eventType !== undefined && log?.eventType !== null
      ? log.eventType
      : log?.inOutMode !== undefined && log?.inOutMode !== null
      ? log.inOutMode
      : log?.state;

  if (typeof typeField === 'number') {
    // most K50 firmwares: 0=in,1=out
    return typeField === 1 ? 'OUT' : 'IN';
  }

  if (typeof typeField === 'string') {
    const t = typeField.toLowerCase();
    if (t.includes('out') || t === '1') return 'OUT';
    if (t.includes('in') || t === '0') return 'IN';
  }

  return 'UNKNOWN';
}

function normalizeLog(log, deviceId) {
  const userId = String(
    log?.deviceUserId ??
      log?.userId ??
      log?.uid ??
      log?.user_id ??
      ''
  );

  if (!userId) return null;

  const tsRaw =
    log?.timestamp ??
    log?.attendanceTime ??
    log?.recordTime ??
    log?.dateTime ??
    log?.time;

  const ts = parseTimestamp(tsRaw);
  const punchType = detectPunchType(log);

  return {
    deviceId,
    userId,
    timestamp: ts.toISOString(),
    deviceType: 'ZKTeco',
    punchType,
    raw: log,
  };
}

function normalizeLogs(logs, deviceId) {
  return (logs || [])
    .map((l) => normalizeLog(l, deviceId))
    .filter((x) => !!x);
}

module.exports = {
  normalizeLog,
  normalizeLogs,
};
