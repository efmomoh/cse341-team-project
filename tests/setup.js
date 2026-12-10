import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { closeDb, connectToDb, getDb } from '../src/db/connect.js';
import { initializeDatabase } from '../src/db/initialize.js';

const connectionString = inject('MONGODB_TEST_URI');

// Added this to Prevent tests from accidentally connecting to MongoDB Atlas.
// This is a safety measure to ensure that tests are run against a local MongoDB instance or an in-memory MongoDB server.
// If the injected test URI is missing, it prevents the application from accidentally using the Atlas connection string from .env.
// The URI safeguard below will establish that the connection is local.
if (
  !connectionString ||
  !connectionString.startsWith('mongodb://127.0.0.1:')
) {
  throw new Error(
    'Tests must use MongoDB Memory Server. Atlas connections are not allowed.'
  );
}

beforeAll(async () => {
  await connectToDb({
    connectionString,
    databaseName: 'kizuna-rail-test'
  });
});

beforeEach(async () => {
  const db = getDb();
  await db.dropDatabase();
  await initializeDatabase(db);
});

afterAll(async () => {
  await closeDb();
});
