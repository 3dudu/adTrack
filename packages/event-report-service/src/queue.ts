import { Queue } from 'bullmq';
import { loadConfig } from '@adtrack/shared';

const cfg = loadConfig();

export const connection = {
  host: cfg.redis.host,
  port: cfg.redis.port,
};

export const gameEventQueue = new Queue('attribution-game-event-match', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 1000,
    removeOnFail: 100,
  },
});

export async function enqueueMatchJob(gameEventId: number, gameId: number): Promise<void> {
  await gameEventQueue.add(
    'match',
    { game_event_id: gameEventId, game_id: gameId },
    { jobId: `game-event-${gameEventId}` }
  );
}
