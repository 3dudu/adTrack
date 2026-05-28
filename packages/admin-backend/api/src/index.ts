import { createApp } from './app';
import { loadConfig } from '@adtrack/shared';

const cfg = loadConfig();

async function main() {
  const app = await createApp();
  app.listen(cfg.adminApiPort, () => {
    console.log(`[admin-api] listening on port ${cfg.adminApiPort}`);
  });
}

main().catch(err => {
  console.error('[admin-api] failed to start:', err);
  process.exit(1);
});
