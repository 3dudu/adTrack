import { createApp } from './app';
import { loadConfig } from '@adtrack/shared';

const cfg = loadConfig();

async function main() {
  const app = await createApp();
  app.listen(cfg.report.adReportPort, () => {
    console.log(`[ad-report-service] listening on port ${cfg.report.adReportPort}`);
  });
}

main().catch(err => {
  console.error('[ad-report-service] failed to start:', err);
  process.exit(1);
});
