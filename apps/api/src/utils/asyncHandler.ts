import { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * Envolve uma função de rota assíncrona para capturar erros
 * e passá-los para o middleware de erro do Express.
 */
export const asyncHandler = (fn: RequestHandler): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
