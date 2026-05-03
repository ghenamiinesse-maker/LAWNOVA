import { Request, Response, NextFunction } from 'express';

/**
 * Middleware de Pagination helper
 * Extrait les paramètres de pagination de la query string.
 */
export const paginate = (req: any, res: Response, next: NextFunction) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
  
  req.pagination = {
    page,
    limit,
    offset: (page - 1) * limit
  };
  
  next();
};
