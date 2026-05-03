import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { query } from '../database/db.js';
import { authenticateJWT } from './auth.middleware.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'lawnova_jwt_secret_key_2024';

// Store revoked tokens (In production, use Redis. For this MVP, use an array/Set)
const tokenBlacklist = new Set<string>();

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 failed requests per window
  message: { error: 'Trop de tentatives échouées, veuillez réessayer dans 15 minutes.' },
  skipSuccessfulRequests: true
});

router.post('/login', loginRateLimiter, async (req: Request, res: Response) => {
  const { username, password } = req.body;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

  try {
    const result = await query('SELECT * FROM users WHERE username = $1', [username]);
    
    if (result.rowCount === 0) {
      await query('INSERT INTO audit_log (action, table_name, ip_address) VALUES ($1, $2, $3)', 
        ['LOGIN_FAILED_USER_NOT_FOUND', 'users', ip]);
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      await query('INSERT INTO audit_log (user_id, action, table_name, ip_address) VALUES ($1, $2, $3, $4)', 
        [user.id, 'LOGIN_FAILED_INACTIVE', 'users', ip]);
      return res.status(401).json({ error: 'Compte inactif. Veuillez contacter un administrateur.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    
    if (!isMatch) {
      await query('INSERT INTO audit_log (user_id, action, table_name, ip_address) VALUES ($1, $2, $3, $4)', 
        [user.id, 'LOGIN_FAILED_WRONG_PASSWORD', 'users', ip]);
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    // Success
    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      nom: user.nom,
      prenom: user.prenom
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

    // Log login success
    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);
    await query('INSERT INTO audit_log (user_id, action, table_name, ip_address) VALUES ($1, $2, $3, $4)', 
      [user.id, 'LOGIN_SUCCESS', 'users', ip]);

    res.json({ token, user: payload });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Erreur serveur lors de la connexion' });
  }
});

router.post('/logout', authenticateJWT, async (req: Request | any, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    tokenBlacklist.add(token);
  }
  
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  await query('INSERT INTO audit_log (user_id, action, table_name, ip_address) VALUES ($1, $2, $3, $4)', 
    [req.user.id, 'LOGOUT', 'users', ip]);

  res.json({ message: 'Déconnexion réussie' });
});

router.get('/me', authenticateJWT, async (req: Request | any, res: Response) => {
  // If token is in blacklist, block access
  const authHeader = req.headers.authorization;
  if (authHeader) {
     const token = authHeader.split(' ')[1];
     if (tokenBlacklist.has(token)) return res.status(401).json({ error: 'Session expirée (Blacklist)' });
  }

  try {
    const result = await query('SELECT id, username, role, nom, prenom, email, is_active FROM users WHERE id = $1', [req.user.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json(result.rows[0]);
  } catch(e) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.post('/change-password', authenticateJWT, async (req: Request | any, res: Response) => {
  const { old_password, new_password } = req.body;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

  try {
    // 1. Get user hash
    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Utilisateur introuvable' });

    // 2. Compare old password
    const isMatch = await bcrypt.compare(old_password, result.rows[0].password_hash);
    if (!isMatch) return res.status(401).json({ error: 'Ancien mot de passe incorrect' });

    // 3. Hash new password (12 rounds!)
    const salt = await bcrypt.genSalt(12);
    const newHash = await bcrypt.hash(new_password, salt);

    // 4. Update
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);

    // 5. Audit Log
    await query(`
      INSERT INTO audit_log (user_id, action, table_name, ip_address) 
      VALUES ($1, $2, $3, $4)
    `, [req.user.id, 'PASSWORD_CHANGED', 'users', ip]);

    res.json({ message: 'Mot de passe mis à jour avec succès' });
  } catch (error) {
    res.status(500).json({ error: 'Erreur lors du changement de mot de passe' });
  }
});

export default router;
