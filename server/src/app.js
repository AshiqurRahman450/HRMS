import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { UPLOADS_ROOT } from './services/storageService.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

// Trust reverse proxy (Nginx on Hostinger VPS) for accurate client IPs & rate limiting
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
    frameguard: false,
  })
);

function normalizeOrigin(url = '') {
  return String(url).trim().replace(/\/+$/, '').toLowerCase();
}

function buildAllowedOrigins() {
  const configured = [
    env.CLIENT_URL,
    ...env.CORS_ORIGINS.split(','),
    'http://hrms.alphaelevators.io',
    'https://hrms.alphaelevators.io',
    'http://www.hrms.alphaelevators.io',
    'https://www.hrms.alphaelevators.io',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
  ]
    .map(normalizeOrigin)
    .filter(Boolean);

  const set = new Set(configured);
  for (const item of configured) {
    if (item === '*') continue;
    try {
      const parsed = new URL(item);
      const altHost = parsed.hostname.startsWith('www.')
        ? parsed.hostname.slice(4)
        : `www.${parsed.hostname}`;
      const portPart = parsed.port ? `:${parsed.port}` : '';
      set.add(`${parsed.protocol}//${altHost}${portPart}`.toLowerCase());
    } catch {
      // ignore non-URL entries
    }
  }
  return set;
}

const allowedOrigins = buildAllowedOrigins();

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = normalizeOrigin(origin);
      if (
        allowedOrigins.has('*') ||
        allowedOrigins.has(normalized) ||
        (env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized))
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Not allowed by CORS: ${origin}`));
    },
    credentials: true,
  })
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Static access for branding logos, resumes, and onboarding docs (offers PDFs are gated via /api/offers/:id/pdf for strict RBAC)
app.use('/uploads/branding', express.static(`${UPLOADS_ROOT}/branding`));
app.use('/uploads/resumes', express.static(`${UPLOADS_ROOT}/resumes`));
app.use('/uploads/onboarding', express.static(`${UPLOADS_ROOT}/onboarding`));
app.use('/uploads/agencies', express.static(`${UPLOADS_ROOT}/agencies`));
app.use('/uploads/magazine', express.static(`${UPLOADS_ROOT}/magazine`));

app.get('/', (req, res) => {
  res.send('Hello, backend is running HRMS Server!');
});

app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
