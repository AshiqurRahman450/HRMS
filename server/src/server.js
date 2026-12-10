import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { seedDatabase } from './config/seed.js';
import { startScheduledJobs } from './jobs/scheduler.js';

async function bootstrap() {
  try {
    await connectDB();
    await seedDatabase({ closeOnDone: false });
    startScheduledJobs();

    app.listen(env.PORT, () => {
      console.log(`[Server] Alpha Elevators HRMS API listening on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('[Server] Fatal startup error:', err);
    process.exit(1);
  }
}

bootstrap();
