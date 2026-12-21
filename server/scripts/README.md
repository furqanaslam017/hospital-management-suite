# Medicines Import Script

This script imports medicines from an Excel file into **two** MongoDB collections:

- `hospital.indoor_medicine` (Indoor Pharmacy)
- `hospital.medicine` (Outdoor Pharmacy)

It performs validation, de-duplication, bulk upserts, progress tracking, and detailed error logging.

## Files

- `importMedicines.js` – main Node.js import script.
- `config.json` – configuration for database, collections, paths, and batch size.
- `../backups/importMedicines_<timestamp>.json` – summary + detailed error log.

## Installation

1. Open a terminal in the `server` folder:

   ```bash
   cd server
   ```

2. Install dependencies (once):

   ```bash
   npm install
   ```

   This installs `mongodb`, `xlsx`, `cli-progress`, `chalk`, and other backend deps.

## Configuration

Edit `server/scripts/config.json` as needed:

```json
{
  "excelPath": "../../public/medicines.xlsx",
  "mongoUri": "mongodb://localhost:27017",
  "dbName": "hospital",
  "collections": {
    "indoor": "indoor_medicine",
    "outdoor": "medicine"
  },
  "batchSize": 1000,
  "logDir": "../backups"
}
```

- `excelPath` – relative path from `server/scripts` to `medicines.xlsx`.
- `mongoUri` – connection string (use the same in MongoDB Compass).
- `dbName` – database name (`hospital`).
- `collections.indoor` – Indoor Pharmacy collection name.
- `collections.outdoor` – Outdoor Pharmacy collection name.
- `batchSize` – number of documents per bulk write batch.
- `logDir` – directory where JSON logs are written.

## Running the Import

From the `server` folder:

```bash
npm run import:medicines
```

The script will:

1. Read `medicines.xlsx`.
2. Validate and transform rows to the schema:

   ```js
   {
     name: String,
     category: String,
     manufacturer: String | null,
     price: Number,
     stock: Number,        // always 0 initially
     minStock: Number,
     expiryDate: Date | null,
     batchNumber: String | null,
     packs: Number,
     unitsPerPack: Number,
     salePerPack: Number,
     status: 'active',
     createdAt: Date,
     updatedAt: Date
   }
   ```

3. Skip invalid rows (missing name/category/price, bad price, invalid expiry date).
4. Skip duplicate rows **within the Excel file** based on `name`.
5. Bulk **upsert** into:
   - `hospital.indoor_medicine`
   - `hospital.medicine`

   Existing documents with the same `name` are **updated**, new ones are **inserted**.

6. Create indexes on both collections:

   - `{ name: 1 }`
   - `{ category: 1 }`
   - `{ manufacturer: 1 }`
   - `{ expiryDate: 1 }`

7. Show a progress bar like:

   ```
   Importing: 1250/50000 (2.5%) - ETA: 2m 30s
   ```

8. Print a JSON summary to the console and write a detailed log file.

## Error Logging & Sample Log Format

After each run a log file is created, e.g.:

`server/backups/importMedicines_2025-11-22T14-30-00-000Z.json`

Sample structure:

```json
{
  "summary": {
    "totalRows": 50000,
    "validDocs": 48000,
    "invalidRows": 1500,
    "duplicateRows": 500,
    "indoor": {
      "inserted": 30000,
      "updated": 18000,
      "errors": 0
    },
    "outdoor": {
      "inserted": 30000,
      "updated": 18000,
      "errors": 0
    },
    "startedAt": "2025-11-22T14:30:00.000Z",
    "finishedAt": "2025-11-22T14:32:10.000Z",
    "durationMs": 130000
  },
  "invalidRows": [
    {
      "row": 10,
      "reasons": ["Missing price"],
      "raw": { "Name": "TestMed", "Category": "Tablet" }
    }
  ],
  "duplicateRows": [
    {
      "row": 25,
      "name": "Paracetamol",
      "firstOccurrenceIndex": 5
    }
  ],
  "indoorErrors": [
    // bulk write errors targeting hospital.indoor_medicine
  ],
  "outdoorErrors": [
    // bulk write errors targeting hospital.medicine
  ]
}
```

You can open this file in VS Code or another JSON viewer to inspect exactly which rows failed and why.

## Troubleshooting

- **No data appears in MongoDB Compass**
  - Confirm `mongoUri`, `dbName`, and collection names in `config.json`.
  - Ensure MongoDB is running on `localhost:27017`.
  - Check the latest `importMedicines_*.json` log for errors.

- **Excel file not found**
  - Ensure `medicines.xlsx` exists at the `excelPath` specified in `config.json`.

- **Script exits early with an error**
  - See the console message and the JSON log (if created) for details.

- **Performance issues**
  - Try adjusting `batchSize` (e.g. 500 or 2000) in `config.json`.
