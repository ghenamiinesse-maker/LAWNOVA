import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'lawnova_jwt_secret_key_2024';

export const authenticateJWT = (req: Request | any, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        if (err.name === 'TokenExpiredError') {
          return res.status(403).json({ error: 'Jeton expiré. Veuillez vous reconnecter.' });
        }
        return res.status(401).json({ error: 'Jeton invalide ou non autorisé.' });
      }

      // Attach user payload to request
      req.user = user;
      next();
    });
  } else {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
};
