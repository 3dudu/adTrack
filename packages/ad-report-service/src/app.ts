import express from 'express';
import { globalLimiter } from './middleware/rateLimiter';
import { ipFilter } from './middleware/ipFilter';
import trackRoutes from './routes/track';

export async function createApp() {
  const app = express();

  // Trust proxy for correct IP detection behind reverse proxy
  app.set('trust proxy', 1);

  // Body parser with size limit
  app.use(express.json({
    limit: '100kb',
    verify: (_req, _res, buf) => {
      if (buf.length > 1024 * 100) {
        throw new Error('Request body too large');
      }
    },
  }));

  // Global middleware chain
  app.use(ipFilter);
  app.use(globalLimiter);

  // Routes
  app.use(trackRoutes);

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ad-report-service' });
  });

  // Error handler
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[ad-report-service] error:', err.message);
    res.status(500).json({ code: 500, message: 'Internal server error' });
  });

  return app;
}
