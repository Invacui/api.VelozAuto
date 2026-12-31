import { connectDatabase, disconnectDatabase } from '../config/database';
import { updateEmailTemplates } from '../services/emailTemplate.service';

const run = async (): Promise<void> => {
  await connectDatabase();
  try {
    await updateEmailTemplates();
  } finally {
    await disconnectDatabase();
  }
};

void run().catch((err) => {
  console.error(err);
  process.exit(1);
});
