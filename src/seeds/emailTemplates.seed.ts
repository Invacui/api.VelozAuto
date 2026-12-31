import { connectDatabase, disconnectDatabase } from '../config/database';
import { seedEmailTemplates } from '../services/emailTemplate.service';

const run = async (): Promise<void> => {
  await connectDatabase();
  try {
    await seedEmailTemplates();
  } finally {
    await disconnectDatabase();
  }
};

void run().catch((err) => {
  console.error(err);
  process.exit(1);
});
