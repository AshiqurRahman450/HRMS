import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { UPLOADS_ROOT } from './services/storageService.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
    frameguard: false,
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed = [env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174'];
      if (allowed.includes(origin) || (env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin))) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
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

app.get('/', (req, res) => {
  res.send('Hello, backend is running HRMS Server!');
});

app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
