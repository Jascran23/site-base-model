import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { project: env.PROJECT_NAME },
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'req.raw.headers.cookie', 'req.raw.headers.authorization'],
    censor: '[REDACTED]',
  },
});
