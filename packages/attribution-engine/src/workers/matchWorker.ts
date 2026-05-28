import { Worker } from 'bullmq';
import { connection } from '../queue';
import { getPool } from '../db';
import { processGameEvent } from '../services/matchService';

export function createMatchWorker(): Worker {
  const worker = new Worker(
    'attribution-game-event-match',
    async job => {
      const { game_event_id, game_id } = job.data;
      const db = getPool();

      // Fetch the game event
      const [rows] = await db.execute(
        'SELECT * FROM game_events WHERE id = ?',
        [game_event_id]
      );

      const events = rows as any[];
      if (events.length === 0) {
        console.warn(`[MatchWorker] game_event ${game_event_id} not found, skipping`);
        return;
      }

      const gameEvent = events[0];
      await processGameEvent(gameEvent, game_id);
    },
    {
      connection,
      concurrency: 5,
      lockDuration: 30000,
    }
  );

  worker.on('completed', job => {
    console.log(`[MatchWorker] completed job ${job.id}`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[MatchWorker] job ${job?.id} failed:`, err.message);
  });

  return worker;
}
