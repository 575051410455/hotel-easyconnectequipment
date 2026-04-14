import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { authRoutes } from './routes/auth';
import { dashboardRoutes } from './routes/dashboard';
import { roomRoutes } from './routes/rooms';
import { equipmentRoutes } from './routes/equipment';
import { inspectionRoutes } from './routes/inspections';
import { maintenanceRoutes } from './routes/maintenance';
import { adminRoutes } from './routes/admin';
import { publicRoutes } from './routes/public';
import { userRoutes } from './routes/users';
import { managerRoutes } from './routes/manager';
import { settingsRoutes } from './routes/settings';
import { notificationRoutes } from './routes/notifications';
import { googleAuthRoutes } from './routes/oauth';
import { serveStatic } from 'hono/bun';

const app = new Hono();

// Middleware
app.use('/*', logger());

// CORS middleware
app.use('*', cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173'],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
  exposeHeaders: ['Content-Length', 'X-Request-Id'],
  credentials: true,
}))


// Serve uploaded files statically
app.use("/uploads/*", serveStatic({ root: "./" }));

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Routes
const apiRoutes = app.basePath("/api")
  .route('/auth', authRoutes)
  .route('/dashboard', dashboardRoutes)
  .route('/rooms', roomRoutes)
  .route('/equipment', equipmentRoutes)
  .route('/inspections', inspectionRoutes)
  .route('/maintenance', maintenanceRoutes)
  .route('/admin', adminRoutes)
  .route('/public', publicRoutes)
  .route('/users', userRoutes)
  .route('/manager', managerRoutes)
  .route('/settings', settingsRoutes)
  .route('/notifications', notificationRoutes)
  .route('/auth/google', googleAuthRoutes);



// 404 handler
app.notFound((c) => c.json({ error: 'Not Found' }, 404));

// Error handler
app.onError((err, c) => {
  console.error('Server error:', err);
  return c.json({ error: 'Internal Server Error' }, 500);
});


export default app;
export type ApiRoutes = typeof apiRoutes
