import { createMatchWorker } from './workers/matchWorker';
import { createCallbackWorker } from './workers/callbackWorker';
import { algorithmRegistry } from './registry';

async function main() {
  // Log registered algorithms
  const algorithms = algorithmRegistry.getAllInfo();
  console.log(`[attribution-engine] registered algorithms: ${algorithms.map(a => a.name).join(', ')}`);

  // Start workers
  const matchWorker = createMatchWorker();
  const callbackWorker = createCallbackWorker();

  await Promise.all([
    matchWorker.waitUntilReady(),
    callbackWorker.waitUntilReady(),
  ]);

  console.log('[attribution-engine] workers started');

  // Graceful shutdown
  const shutdown = async () => {
    console.log('[attribution-engine] shutting down...');
    await matchWorker.close();
    await callbackWorker.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch(err => {
  console.error('[attribution-engine] failed to start:', err);
  process.exit(1);
});
