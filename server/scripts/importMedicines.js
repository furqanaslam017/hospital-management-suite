const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { MongoClient } = require('mongodb');
const cliProgress = require('cli-progress');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

function readConfig() {
  const configPath = path.join(__dirname, 'config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error(`Config file not found at ${configPath}`);
  }
  const raw = fs.readFileSync(configPath, 'utf8');
  return JSON.parse(raw);
}

function getField(row, candidates) {
  for (const candidate of candidates) {
    if (Object.prototype.hasOwnProperty.call(row, candidate) && row[candidate] != null && row[candidate] !== '') {
      return row[candidate];
    }
    const key = Object.keys(row).find((k) => k.toLowerCase() === String(candidate).toLowerCase());
    if (key && row[key] != null && row[key] !== '') return row[key];
  }
  return null;
}

function transformAndValidateRows(rows) {
  const validDocs = [];
  const invalidRows = [];
  const duplicateRows = [];
  const seenByName = new Map(); // key: lowercased name -> index of first doc

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const excelRowNumber = i + 2; // assuming row 1 is header

    const name = getField(row, ['name', 'Name', 'Medicine Name', 'medicineName']);
    const category = getField(row, ['category', 'Category', 'Type']);
    const manufacturer = getField(row, ['manufacturer', 'Manufacturer', 'Company']);
    const priceRaw = getField(row, ['price', 'Price', 'Unit Price', 'MRP']);
    const minStockRaw = getField(row, ['minStock', 'MinStock', 'Min Stock', 'Minimum Stock']);
    const expiryRaw = getField(row, ['expiryDate', 'Expiry Date', 'Expiry', 'Exp']);
    const batchNumber = getField(row, ['batchNumber', 'Batch Number', 'Batch']);
    const packsRaw = getField(row, ['packs', 'Packs', 'Pack']);
    const unitsPerPackRaw = getField(row, ['unitsPerPack', 'Units Per Pack', 'Units/Pack', 'Qty/Pack']);
    const salePerPackRaw = getField(row, ['salePerPack', 'Sale Per Pack', 'Sale/Pack', 'Sale Price Per Pack']);

    const errors = [];

    if (!name || String(name).trim() === '') {
      errors.push('Missing name');
    }
    if (!category || String(category).trim() === '') {
      errors.push('Missing category');
    }

    let price = null;
    if (priceRaw == null || priceRaw === '') {
      errors.push('Missing price');
    } else {
      price = Number(priceRaw);
      if (!Number.isFinite(price) || price <= 0) {
        errors.push('Invalid price (must be > 0)');
      }
    }

    let minStock = 0;
    if (minStockRaw != null && minStockRaw !== '') {
      const v = Number(minStockRaw);
      if (!Number.isNaN(v) && v >= 0) {
        minStock = v;
      }
    }

    let expiryDate = null;
    if (expiryRaw) {
      if (expiryRaw instanceof Date) {
        expiryDate = expiryRaw;
      } else {
        const d = new Date(expiryRaw);
        if (!Number.isNaN(d.getTime())) {
          expiryDate = d;
        } else {
          errors.push('Invalid expiryDate');
        }
      }
    }

    let packs = 0;
    if (packsRaw != null && packsRaw !== '') {
      const v = Number(packsRaw);
      if (!Number.isNaN(v) && v >= 0) packs = v;
    }

    let unitsPerPack = 0;
    if (unitsPerPackRaw != null && unitsPerPackRaw !== '') {
      const v = Number(unitsPerPackRaw);
      if (!Number.isNaN(v) && v >= 0) unitsPerPack = v;
    }

    let salePerPack = 0;
    if (salePerPackRaw != null && salePerPackRaw !== '') {
      const v = Number(salePerPackRaw);
      if (!Number.isNaN(v) && v >= 0) salePerPack = v;
    }

    if (errors.length) {
      invalidRows.push({ row: excelRowNumber, raw: row, reasons: errors });
      continue;
    }

    const now = new Date();
    const doc = {
      name: String(name).trim(),
      category: String(category).trim(),
      manufacturer: manufacturer ? String(manufacturer).trim() : null,
      price,
      stock: 0,
      minStock,
      expiryDate,
      batchNumber: batchNumber ? String(batchNumber).trim() : null,
      packs,
      unitsPerPack,
      salePerPack,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };

    const key = doc.name.toLowerCase();
    if (seenByName.has(key)) {
      duplicateRows.push({
        row: excelRowNumber,
        name: doc.name,
        firstOccurrenceIndex: seenByName.get(key),
      });
      continue;
    }

    seenByName.set(key, validDocs.length);
    validDocs.push(doc);
  }

  return { validDocs, invalidRows, duplicateRows };
}

async function bulkUpsertCollection(collection, docs, batchSize, label, bar, stats, chalk) {
  for (let i = 0; i < docs.length; i += batchSize) {
    const batch = docs.slice(i, i + batchSize);
    const ops = batch.map((doc) => ({
      updateOne: {
        filter: { name: doc.name },
        update: { $set: doc },
        upsert: true,
      },
    }));

    try {
      const result = await collection.bulkWrite(ops, { ordered: false });
      const inserted = result.upsertedCount || 0;
      const updated = result.modifiedCount || 0;
      stats.inserted += inserted;
      stats.updated += updated;
    } catch (err) {
      const isBulk = err && (err.writeErrors || (err.result && err.result.writeErrors));
      if (isBulk) {
        const writeErrors = err.writeErrors || (err.result && err.result.writeErrors) || [];
        for (const we of writeErrors) {
          const index = typeof we.index === 'number' ? we.index : we.err?.index;
          const failedDoc = index != null ? batch[index] : null;
          stats.errors.push({
            collection: label,
            opIndex: index,
            name: failedDoc ? failedDoc.name : null,
            code: we.code,
            message: we.errmsg || we.message || String(we),
          });
        }
        if (err.result) {
          const r = err.result;
          if (typeof r.upsertedCount === 'number') stats.inserted += r.upsertedCount;
          if (typeof r.modifiedCount === 'number') stats.updated += r.modifiedCount;
        }
      } else {
        stats.errors.push({
          collection: label,
          opIndex: null,
          name: null,
          code: err.code,
          message: err.message || String(err),
        });
      }
    }

    if (bar) {
      bar.increment(batch.length);
    }
  }
}

async function main() {
  const { default: chalk } = await import('chalk');

  const startedAt = new Date();
  console.log(chalk.cyan.bold('[import] Starting medicines import...'));

  const config = readConfig();
  const excelPath = path.resolve(__dirname, config.excelPath || '../../public/medicines.xlsx');
  const mongoUri = config.mongoUri || process.env.MONGO_URI || 'mongodb://localhost:27017';
  const dbName = config.dbName || 'hospital';
  const indoorCollectionName = config.collections?.indoor || 'indoor_medicine';
  const outdoorCollectionName = config.collections?.outdoor || 'medicine';
  const batchSize = Number(config.batchSize) || 1000;
  const logDir = path.resolve(__dirname, config.logDir || '../backups');

  if (!fs.existsSync(excelPath)) {
    throw new Error(`Excel file not found at ${excelPath}`);
  }

  console.log(chalk.blue(`[import] Reading Excel file from ${excelPath}`));
  const workbook = XLSX.readFile(excelPath, { cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('No sheets found in workbook');
  }
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: null });
  const totalRows = rows.length;

  console.log(chalk.blue(`[import] Loaded ${totalRows} rows from sheet "${sheetName}"`));

  const { validDocs, invalidRows, duplicateRows } = transformAndValidateRows(rows);
  console.log(chalk.green(`[import] Valid medicines: ${validDocs.length}`));
  console.log(chalk.yellow(`[import] Invalid rows skipped: ${invalidRows.length}`));
  console.log(chalk.yellow(`[import] Duplicate rows in Excel skipped: ${duplicateRows.length}`));

  if (!validDocs.length) {
    throw new Error('No valid medicines to import after validation and deduplication');
  }

  const client = new MongoClient(mongoUri, { maxPoolSize: 20 });

  const indoorStats = { inserted: 0, updated: 0, errors: [] };
  const outdoorStats = { inserted: 0, updated: 0, errors: [] };

  const bar = new cliProgress.SingleBar(
    {
      format: 'Importing: {value}/{total} ({percentage}%) - ETA: {eta_formatted}',
      hideCursor: true,
    },
    cliProgress.Presets.shades_classic,
  );

  bar.start(validDocs.length, 0);

  try {
    await client.connect();
    const db = client.db(dbName);
    const indoorColl = db.collection(indoorCollectionName);
    const outdoorColl = db.collection(outdoorCollectionName);

    console.log(chalk.blue(`[mongo] Connected to ${mongoUri}, db="${dbName}"`));
    console.log(chalk.blue(`[mongo] Target collections: indoor="${indoorCollectionName}", outdoor="${outdoorCollectionName}"`));

    await bulkUpsertCollection(indoorColl, validDocs, batchSize, 'indoor_medicine', bar, indoorStats, chalk);
    await bulkUpsertCollection(outdoorColl, validDocs, batchSize, 'medicine', null, outdoorStats, chalk);

    bar.stop();

    console.log(chalk.blue('[mongo] Creating indexes...'));
    await indoorColl.createIndexes([
      { key: { name: 1 } },
      { key: { category: 1 } },
      { key: { manufacturer: 1 } },
      { key: { expiryDate: 1 } },
    ]);
    await outdoorColl.createIndexes([
      { key: { name: 1 } },
      { key: { category: 1 } },
      { key: { manufacturer: 1 } },
      { key: { expiryDate: 1 } },
    ]);

    const finishedAt = new Date();
    const durationMs = finishedAt.getTime() - startedAt.getTime();

    const summary = {
      totalRows,
      validDocs: validDocs.length,
      invalidRows: invalidRows.length,
      duplicateRows: duplicateRows.length,
      indoor: {
        inserted: indoorStats.inserted,
        updated: indoorStats.updated,
        errors: indoorStats.errors.length,
      },
      outdoor: {
        inserted: outdoorStats.inserted,
        updated: outdoorStats.updated,
        errors: outdoorStats.errors.length,
      },
      startedAt,
      finishedAt,
      durationMs,
    };

    console.log(chalk.green.bold('[summary] Import completed.'));
    console.log(chalk.green(JSON.stringify(summary, null, 2)));

    fs.mkdirSync(logDir, { recursive: true });
    const ts = startedAt.toISOString().replace(/[:.]/g, '-');
    const logPath = path.join(logDir, `importMedicines_${ts}.json`);
    const logPayload = {
      summary,
      invalidRows,
      duplicateRows,
      indoorErrors: indoorStats.errors,
      outdoorErrors: outdoorStats.errors,
    };
    fs.writeFileSync(logPath, JSON.stringify(logPayload, null, 2));
    console.log(chalk.green(`[summary] Detailed log written to ${logPath}`));
  } catch (err) {
    bar.stop();
    console.error(chalk.red('[error] Import failed:'), err.message || err);
    process.exitCode = 1;
  } finally {
    await client.close().catch(() => {});
  }
}

main().catch((err) => {
  // Fallback for unexpected errors before main try/catch
  console.error('Fatal import error:', err.message || err);
  process.exit(1);
});
