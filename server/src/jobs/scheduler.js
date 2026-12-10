import cron from 'node-cron';
import { env } from '../config/env.js';
import { processDueJoiningReminders } from '../services/reminderService.js';
import { processEmailRetries } from '../services/emailService.js';

let started = false;

export function startScheduledJobs() {
  if (started) return;
  started = true;

  // 1. Two-day Joining Reminder Job
  cron.schedule(env.REMINDER_CRON_SCHEDULE, async () => {
    try {
      const res = await processDueJoiningReminders();
      if (res.sent > 0) {
        console.log(`[Cron] Processed joining reminders: checked=${res.checked}, sent=${res.sent}`);
      }
    } catch (err) {
      console.error('[Cron] Joining reminder job error:', err.message);
    }
  });

  // 2. Email Retry Job
  cron.schedule(env.EMAIL_RETRY_CRON_SCHEDULE, async () => {
    try {
      const count = await processEmailRetries();
      if (count > 0) {
        console.log(`[Cron] Retried ${count} failed emails`);
      }
    } catch (err) {
      console.error('[Cron] Email retry job error:', err.message);
    }
  });

  // Run one initial reminder check shortly after server startup
  setTimeout(async () => {
    try {
      await processDueJoiningReminders();
    } catch (err) {
      console.error('[Cron] Initial reminder check error:', err.message);
    }
  }, 4000);

  console.log(`[Cron] Schedulers active (reminders: "${env.REMINDER_CRON_SCHEDULE}", email retries: "${env.EMAIL_RETRY_CRON_SCHEDULE}")`);
}
