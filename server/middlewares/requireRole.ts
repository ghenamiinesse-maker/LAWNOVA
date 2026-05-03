import { Response, NextFunction } from 'express';

/**
 * Middleware de Contrôle d'Accès basé sur les Rôles (RBAC)
 * Vérifie si l'utilisateur possède l'un des rôles autorisés.
 */
export const requireRole = (...roles: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Non authentifié' });
    }

    // Normalisation des rôles pour la comparaison (copié de la logique server.ts)
    const r = (req.user.role || '').replace(/Service |Responsable |Chef de | /g, '');
    const normalizedAllowed = roles.map(role => role.replace(/Service |Responsable |Chef de | /g, ''));
    
    const isAdmin = r === 'Admin' || r === 'Administrateur';
    
    if (!normalizedAllowed.includes(r) && !isAdmin) {
      console.warn(`Access Denied: Role "${req.user.role}" attempted access to route requiring [${roles.join(', ')}]`);
      return res.status(403).json({ error: 'Droits insuffisants' });
    }
    
    next();
  };
};
