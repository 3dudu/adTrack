import { Worker } from 'bullmq';
import { connection } from '../queue';
import { processCallback } from '../services/callbackService';

export function createCallbackWorker(): Worker {
  const worker = new Worker(
    'attribution-callback',
    async job => {
      const {
        attribution_result_id,
        callback_url,
        channel_id,
        oaid, gaid, device_ip, user_agent,
        event_name, event_time, event_value,
        app_package_name, app_version,
        referrer, raw_data,
      } = job.data;

      await processCallback(attribution_result_id, callback_url, channel_id, {
        oaid, gaid, device_ip, user_agent,
        event_name,
        event_time: event_time ? new Date(event_time) : undefined,
        event_value, app_package_name, app_version,
        referrer, raw_data,
      });
    },
    {
      connection,
      concurrency: 10,
      lockDuration: 15000,
    }
  );

  worker.on('completed', job => {
    console.log(`[CallbackWorker] completed job ${job.id}`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[CallbackWorker] job ${job?.id} failed:`, err.message);
  });

  return worker;
}
