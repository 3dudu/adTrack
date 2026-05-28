import { Queue } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';
import { loadConfig } from '@adtrack/shared';

const cfg = loadConfig();

export const connection: ConnectionOptions = {
  host: cfg.redis.host,
  port: cfg.redis.port,
};

export const callbackQueue = new Queue('attribution-callback', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: 1000,
    removeOnFail: 100,
  },
});

export interface CallbackJobData {
  attribution_result_id: number;
  callback_url: string;
  channel_id?: number | null;
  oaid?: string | null;
  gaid?: string | null;
  device_ip?: string | null;
  user_agent?: string | null;
  event_name?: string;
  event_time?: string;
  event_value?: number | null;
  app_package_name?: string | null;
  app_version?: string | null;
  referrer?: string | null;
  /** 监测数据原始字段，媒体特有的参数均在此，SRN 等协议从中读取 */
  raw_data?: Record<string, unknown> | null;
}

export async function enqueueCallbackJob(
  resultId: number,
  callbackUrl: string,
  extra?: Omit<CallbackJobData, 'attribution_result_id' | 'callback_url'>
): Promise<void> {
  const jobData: CallbackJobData = {
    attribution_result_id: resultId,
    callback_url: callbackUrl,
    ...extra,
  };

  await callbackQueue.add('callback', jobData, {
    jobId: `callback-${resultId}`,
  });
}
