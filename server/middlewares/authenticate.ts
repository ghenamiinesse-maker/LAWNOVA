import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env.js';

/**
 * Middleware d'Authentification JWT
 * Vérifie la validité du token et injecte l'utilisateur dans l'objet Request.
 */
export const authenticate = (req: any, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Accès non autorisé' });
  }

  jwt.verify(token, config.jwtSecret, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: 'Session expirée' });
    }
    req.user = user;
    next();
  });
};
