import { MongoClient, type Collection, type Db } from "mongodb";

const globalForMongo = globalThis as unknown as { ledgerClient?: Promise<MongoClient> };

/** Shared client, cached on globalThis so Next.js dev reloads reuse one connection pool. */
function connect(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local.");
  if (!globalForMongo.ledgerClient) {
    globalForMongo.ledgerClient = new MongoClient(uri).connect();
  }
  return globalForMongo.ledgerClient;
}

let indexesReady: Promise<void> | null = null;

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection("users").createIndexes([
      { key: { username: 1 }, unique: true },
      { key: { email: 1 }, unique: true },
    ]),
    // Sessions are keyed by a hash of the cookie token and removed once expired.
    db.collection("sessions").createIndexes([{ key: { expiresAt: 1 }, expireAfterSeconds: 0 }]),
    db.collection("parties").createIndex({ userId: 1 }),
    db.collection("transactions").createIndexes([
      { key: { userId: 1, txnDate: 1 } },
      { key: { partyId: 1, txnDate: 1, createdAt: 1 } },
    ]),
  ]);
}

/** Collection whose documents use app-generated string ids in `_id`. */
export const col = <T extends object>(db: Db, name: string): Collection<{ _id: string } & T> =>
  db.collection<{ _id: string } & T>(name);

export async function getDb(): Promise<Db> {
  const client = await connect();
  const db = client.db(process.env.MONGODB_DB ?? "ledger");
  indexesReady ??= ensureIndexes(db);
  await indexesReady;
  return db;
}

export async function closeDb(): Promise<void> {
  if (!globalForMongo.ledgerClient) return;
  const client = await globalForMongo.ledgerClient;
  globalForMongo.ledgerClient = undefined;
  indexesReady = null;
  await client.close();
}
