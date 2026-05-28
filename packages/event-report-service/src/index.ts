import { createApp } from './app';
import { loadConfig } from '@adtrack/shared';

const cfg = loadConfig();

async function main() {
  const app = await createApp();
  app.listen(cfg.report.eventReportPort, () => {
    console.log(`[event-report-service] listening on port ${cfg.report.eventReportPort}`);
  });
}

main().catch(err => {
  console.error('[event-report-service] failed to start:', err);
  process.exit(1);
});
