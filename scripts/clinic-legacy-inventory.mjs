// Read-only legacy migration inventory. Run on an authorized clinic-controlled host.
// Use a dedicated MongoDB read-only account, never the production app's write credentials.
// This script prints collection names, estimated counts and index field metadata only;
// it never reads patient documents, writes records, or transfers data to PostgreSQL.
import { MongoClient } from 'mongodb';
import { writeFile } from 'node:fs/promises';

const uri = process.env.CLINIC_LEGACY_MONGODB_URI;
const dbName = process.env.CLINIC_LEGACY_MONGODB_DB;
const output = process.env.CLINIC_LEGACY_INVENTORY_FILE;
if (!uri || !/^mongodb(?:\+srv)?:\/\//.test(uri)) {
  throw new Error('Configure CLINIC_LEGACY_MONGODB_URI locally using a read-only account');
}
if (!dbName || !/^[A-Za-z0-9_-]{1,63}$/.test(dbName) ||
    ['admin', 'config', 'local'].includes(dbName.toLowerCase())) {
  throw new Error('Set the explicit legacy clinic database name');
}
const client = new MongoClient(uri, {
  tls: true, tlsAllowInvalidCertificates: false, tlsAllowInvalidHostnames: false,
  serverSelectionTimeoutMS: 10000, connectTimeoutMS: 10000,
  socketTimeoutMS: 30000, maxPoolSize: 2, readPreference: 'primary',
});
try {
  await client.connect();
  const db = client.db(dbName);
  const collections = await db.listCollections({}, { nameOnly: false }).toArray();
  const result = [];
  for (const item of collections.filter(x => x.type === 'collection' && !x.name.startsWith('system.'))) {
    const collection = db.collection(item.name);
    const [estimatedCount, indexes] = await Promise.all([
      collection.estimatedDocumentCount({ maxTimeMS: 15000 }),
      collection.listIndexes({ maxTimeMS: 15000 }).toArray(),
    ]);
    result.push({
      collection: item.name,
      estimatedCount,
      indexes: indexes.map(index => ({ fields: Object.keys(index.key || {}), unique: index.unique === true })),
    });
  }
  result.sort((a, b) => a.collection.localeCompare(b.collection));
  const report = JSON.stringify({
    generatedAt: new Date().toISOString(),
    countType: 'estimated; not a migration reconciliation',
    collections: result,
    warning: 'Metadata only. Review authorized field mapping, encryption, queue ordering, identity conflicts and exact counts in an isolated migration rehearsal before importing any data.',
  }, null, 2) + '\n';
  if (output) {
    await writeFile(output, report, { flag: 'wx', mode: 0o600 });
    console.log('Legacy inventory saved locally. Review metadata before sharing.');
  } else {
    process.stdout.write(report);
  }
} catch {
  // Driver errors may contain endpoint details; do not print the original error.
  console.error('Legacy inventory failed. Check read-only access, TLS, database name and local output permissions.');
  process.exitCode = 1;
} finally {
  await client.close();
}
