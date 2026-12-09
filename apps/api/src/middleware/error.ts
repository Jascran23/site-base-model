import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { HttpError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

type ResponseWithError = Response & { err?: Error };

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Dados inválidos.',
      fields: err.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, code: err.code });
  }

  if (typeof err === 'object' && err !== null && 'code' in err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Já existe um registro com esses dados.', code: 'CONFLICT' });
  }

  // Informa ao pino-http qual foi o erro real, sem registrar o corpo da requisição.
  (res as ResponseWithError).err = err instanceof Error ? err : new Error(String(err));
  logger.error({ err, method: req.method, path: req.path }, 'Erro não tratado na requisição');
  res.status(500).json({ error: 'Erro interno.', ...(env.isProd ? {} : { detail: String(err) }) });
}

export function notFound(req: Request, res: Response, next: NextFunction) {
  next(new HttpError(404, 'Recurso não encontrado.'));
}
