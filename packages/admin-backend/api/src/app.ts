import express from 'express';
import cors from 'cors';
import path from 'path';
import { authenticate } from './middleware/auth';
import authRoutes from './routes/auth';
import gameRoutes from './routes/games';
import networkRoutes from './routes/networks';
import channelRoutes from './routes/channels';
import ruleRoutes from './routes/rules';
import algorithmRoutes from './routes/algorithms';
import resultRoutes from './routes/results';
import statsRoutes from './routes/stats';
import { errorHandler } from './middleware/errorHandler';

export async function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Public routes
  app.use(authRoutes);

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'admin-api' });
  });

  // Protected routes
  app.use('/api/v1', authenticate);
  app.use(gameRoutes);
  app.use(networkRoutes);
  app.use(channelRoutes);
  app.use(ruleRoutes);
  app.use(algorithmRoutes);
  app.use(resultRoutes);
  app.use(statsRoutes);

  // Serve admin-ui static files in production
  const uiDist = path.join(__dirname, '../../admin-ui/dist');
  app.use(express.static(uiDist));
  // SPA fallback: catch-all for non-API routes
  app.use((_req, res) => {
    res.sendFile(path.join(uiDist, 'index.html'));
  });

  app.use(errorHandler);

  return app;
}
