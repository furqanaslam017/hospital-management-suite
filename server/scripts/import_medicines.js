const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const XLSX = require('xlsx');
const { MongoClient } = require('mongodb');
const cliProgress = require('cli-progress');

async function main() {
  const startedAt = new Date();

  const excelPath = path.join(__dirname, '..', '..', 'public', 'medicines.xlsx');
  if (!fs.existsSync(excelPath)) {
    throw new Error(`Excel file not found at ${excelPath}`);
  }

  const workbook = XLSX.readFile(excelPath, { cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('No sheets found in workbook');
  }

  const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: null });
  const totalRows = rawRows.length;

  const errors = [];
  const seenKeys = new Set();
  const docs = [];

  const bar = new cliProgress.SingleBar(
    {
      format: 'Importing medicines [{bar}] {percentage}% | {value}/{total} rows',
      hideCursor: true,
    },
    cliProgress.Presets.shades_classic,
  );

  bar.start(totalRows, 0);

  let validRows = 0;
  let invalidRows = 0;
  let duplicateRows = 0;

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

  for (let i = 0; i < rawRows.length; i += 1) {
    const row = rawRows[i];

    const medicineName = getField(row, ['medicineName', 'Medicine Name', 'Name']);
    const genericName = getField(row, ['genericName', 'Generic Name']);
    const manufacturer = getField(row, ['manufacturer', 'Manufacturer', 'Company']);
    const priceRaw = getField(row, ['price', 'Price', 'MRP']);
    const quantityRaw = getField(row, ['quantity', 'Quantity', 'Qty', 'Stock']);
    const expiryRaw = getField(row, ['expiryDate', 'Expiry Date', 'Expiry', 'Exp']);
    const category = getField(row, ['category', 'Category', 'Type']);
    const batchNumber = getField(row, ['batchNumber', 'Batch Number', 'Batch']);

    const rowErrors = [];

    if (!medicineName || String(medicineName).trim() === '') {
      rowErrors.push('Missing medicineName');
    }

    let price = null;
    if (priceRaw != null && priceRaw !== '') {
      price = Number(priceRaw);
      if (!Number.isFinite(price) || price < 0) {
        rowErrors.push('Invalid price');
      }
    }

    let quantity = null;
    if (quantityRaw != null && quantityRaw !== '') {
      quantity = Number(quantityRaw);
      if (!Number.isFinite(quantity) || quantity < 0) {
        rowErrors.push('Invalid quantity');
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
          rowErrors.push('Invalid expiryDate');
        }
      }
    }

    if (rowErrors.length) {
      invalidRows += 1;
      errors.push({
        row: i + 2,
        medicineName: medicineName || null,
        reasons: rowErrors,
      });
      bar.increment();
      continue;
    }

    const doc = {
      medicineName: String(medicineName).trim(),
      genericName: genericName ? String(genericName).trim() : null,
      manufacturer: manufacturer ? String(manufacturer).trim() : null,
      price: price != null ? price : 0,
      quantity: quantity != null ? quantity : 0,
      expiryDate,
      category: category ? String(category).trim() : null,
      batchNumber: batchNumber ? String(batchNumber).trim() : null,
      importedAt: new Date(),
    };

    const key = [
      doc.medicineName.toLowerCase(),
      (doc.genericName || '').toLowerCase(),
      (doc.manufacturer || '').toLowerCase(),
      (doc.batchNumber || '').toLowerCase(),
    ].join('|');

    if (seenKeys.has(key)) {
      duplicateRows += 1;
    } else {
      seenKeys.add(key);
      docs.push(doc);
      validRows += 1;
    }

    bar.increment();
  }

  bar.stop();

  const mongoUri =
    process.env.PHARMACY_MONGO_URI ||
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    process.env.HOSPITAL_MONGO_URI ||
    'mongodb://127.0.0.1:27017/pharmacy_db';

  const client = new MongoClient(mongoUri, {
    maxPoolSize: 10,
  });

  const tempCollectionName = `medicines_import_tmp_${Date.now()}`;
  const targetCollectionName = 'medicines';
  let backupCollectionName = null;
  let insertedCount = 0;

  try {
    await client.connect();
    const dbName = process.env.PHARMACY_DB_NAME || 'pharmacy_db';
    const db = client.db(dbName);

    if (!docs.length) {
      throw new Error('No valid documents to import after validation and deduplication');
    }

    const tempColl = db.collection(tempCollectionName);
    const insertResult = await tempColl.insertMany(docs, { ordered: false });
    insertedCount = insertResult.insertedCount || docs.length;

    const existingTarget = await db.listCollections({ name: targetCollectionName }).toArray();
    if (existingTarget.length) {
      backupCollectionName = `${targetCollectionName}_backup_${Date.now()}`;
      await db.collection(targetCollectionName).rename(backupCollectionName);
    }

    await tempColl.rename(targetCollectionName, { dropTarget: true });

    const targetColl = db.collection(targetCollectionName);
    await targetColl.createIndexes([
      { key: { medicineName: 1 } },
      { key: { genericName: 1 } },
      { key: { manufacturer: 1 } },
    ]);
  } catch (err) {
    if (backupCollectionName) {
      try {
        const dbName = process.env.PHARMACY_DB_NAME || 'pharmacy_db';
        const db = client.db(dbName);
        const hasTarget = await db.listCollections({ name: targetCollectionName }).toArray();
        const hasBackup = await db.listCollections({ name: backupCollectionName }).toArray();
        if (!hasTarget.length && hasBackup.length) {
          await db.collection(backupCollectionName).rename(targetCollectionName);
        }
      } catch (rollbackErr) {
        console.error('Rollback failed:', rollbackErr.message || rollbackErr);
      }
    }

    throw err;
  } finally {
    try {
      const dbName = process.env.PHARMACY_DB_NAME || 'pharmacy_db';
      const db = client.db(dbName);
      const hasTemp = await db.listCollections({ name: tempCollectionName }).toArray();
      if (hasTemp.length) {
        await db.collection(tempCollectionName).drop();
      }
    } catch (dropErr) {
      console.warn('Failed to drop temp collection:', dropErr.message || dropErr);
    }

    await client.close();
  }

  const finishedAt = new Date();

  const summary = {
    totalRows,
    validRows,
    invalidRows,
    duplicateRows,
    attemptedInserts: docs.length,
    insertedCount,
    backupCollectionName,
    targetCollectionName,
    tempCollectionName,
    startedAt,
    finishedAt,
  };

  console.log('Import summary:');
  console.log(summary);

  const outDir = path.join(__dirname, '..', 'backups');
  fs.mkdirSync(outDir, { recursive: true });
  const ts = startedAt.toISOString().replace(/[:.]/g, '-');
  const summaryPath = path.join(outDir, `import_medicines_summary_${ts}.json`);

  fs.writeFileSync(summaryPath, JSON.stringify({ summary, errors }, null, 2));
  console.log(`Detailed summary written to ${summaryPath}`);
}

main().catch((err) => {
  console.error('Import failed:', err.message || err);
  process.exit(1);
});
