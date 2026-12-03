import { connectDB, disconnectDB } from '../config/db.js';
import { seedDevAccounts } from '../utils/seedDevAccounts.js';

async function runSeed() {
  await connectDB();
  await seedDevAccounts({ force: true });
  console.log('Seed completed: 1 admin, 1 teacher, 1 student, and 3 categories ensured.');
  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
