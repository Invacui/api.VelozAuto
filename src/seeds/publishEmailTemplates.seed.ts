import { connectDatabase, disconnectDatabase } from '../config/database';
import { publishAllEmailTemplates } from '../services/emailTemplate.service';

const run = async (): Promise<void> => {
  await connectDatabase();
  try {
    const published = await publishAllEmailTemplates();
    console.log(`Published ${published.length} email templates`);
  } finally {
    await disconnectDatabase();
  }
};

void run().catch((err) => {
  console.error(err);
  process.exit(1);
});
