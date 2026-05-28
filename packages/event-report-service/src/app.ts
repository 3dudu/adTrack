import express from 'express';
import { globalLimiter } from './middleware/rateLimiter';
import { ipFilter } from './middleware/ipFilter';
import eventRoutes from './routes/events';

export async function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(express.json({
    limit: '100kb',
    verify: (_req, _res, buf) => {
      if (buf.length > 1024 * 100) {
        throw new Error('Request body too large');
      }
    },
  }));

  app.use(ipFilter);
  app.use(globalLimiter);

  app.use(eventRoutes);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'event-report-service' });
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[event-report-service] error:', err.message);
    res.status(500).json({ code: 500, message: 'Internal server error' });
  });

  return app;
}
