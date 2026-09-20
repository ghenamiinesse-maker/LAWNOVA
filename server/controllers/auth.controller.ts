import { Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getDb } from '../config/database.js';
import { config } from '../config/env.js';
import { AuditService } from '../services/AuditService.js';

/**
 * Contrôleur Authentification
 * Gère login (admin + salarié), logout conceptuel et me.
 */
export const AuthController = {
  /**
   * POST /api/auth/login
   */
  async login(req: any, res: Response) {
    const { username, password, nom, prenom } = req.body;
    const db = getDb();

    try {
      // ════════ Authentification Salarié ════════
      if (nom && prenom) {
        let emp = await db.get(
          'SELECT * FROM employees WHERE last_name COLLATE NOCASE = ? LIMIT 1',
          nom
        );
        if (!emp && config.demoMode) {
          emp = await db.get('SELECT * FROM employees LIMIT 1');
        }

        if (emp) {
          if (config.demoMode || password === `${nom.toUpperCase()}@2026`) {
            const token = jwt.sign(
              { id: emp.id, username: `${prenom}.${nom}`, role: 'Salarié' },
              config.jwtSecret,
              { expiresIn: '8h' }
            );
            return res.json({
              token,
              user: { id: emp.id, username: `${prenom}.${nom}`, role: 'Salarié', full_name: `${emp.last_name} ${emp.first_name}` }
            });
          }
        }
        return res.status(401).json({ error: 'Identifiants incorrects pour le profil Salarié' });
      }

      // ════════ Authentification Administrateur & Rôles ════════
      if (!config.demoMode && (!username || !password)) {
        return res.status(400).json({ error: "Nom d'utilisateur et mot de passe requis." });
      }

      if (!username) {
        return res.status(400).json({ error: "Nom d'utilisateur requis." });
      }

      let user = await db.get('SELECT * FROM users WHERE username = ? AND is_active = 1', username);
      if (!user && config.demoMode) {
        user = await db.get('SELECT * FROM users WHERE role COLLATE NOCASE = ? AND is_active = 1 LIMIT 1', username);
        if (!user) {
          user = await db.get('SELECT * FROM users WHERE username LIKE ? AND is_active = 1 LIMIT 1', `${username}%`);
        }
      }

      if (!user) return res.status(401).json({ error: 'Identifiants incorrects' });

      if (!config.demoMode) {
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
          await AuditService.log(user.id, 'LOGIN_FAILED', `username=${username}`);
          return res.status(401).json({ error: 'Identifiants incorrects' });
        }
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        config.jwtSecret,
        { expiresIn: '8h' }
      );

      await AuditService.log(user.id, 'LOGIN_SUCCESS', `username=${username}`);
      res.json({
        token,
        user: { id: user.id, username: user.username, role: user.role, full_name: user.full_name }
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /**
   * GET /api/auth/me
   */
  async me(req: any, res: Response) {
    try {
      const db = getDb();
      const user = await db.get(
        'SELECT id, username, role, full_name FROM users WHERE id = ?',
        req.user.id
      );
      if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },
};
