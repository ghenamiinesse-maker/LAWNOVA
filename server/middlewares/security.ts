/**
 * LAWNOVA ERP-DZ — Middlewares de Sécurité
 * Centralise Helmet, CORS strict et les rate-limiters.
 */
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import { config } from '../config/env.js';

// ── Helmet : protection des headers HTTP ──────────────────────────────────────
export const helmetMiddleware = helmet({
  contentSecurityPolicy: false,        // API REST pure : pas de CSP HTML
  crossOriginEmbedderPolicy: false,    // Permet le rendu des PDFs inline
  referrerPolicy: { policy: 'same-origin' },
  hsts: config.isProduction ? { maxAge: 31536000, includeSubDomains: true } : false,
});

// ── CORS strict ───────────────────────────────────────────────────────────────
export const corsMiddleware = cors({
  origin: (origin, callback) => {
    const allowed = [config.frontendUrl, 'http://localhost:5173', 'http://localhost:5174'];
    // Autoriser les requêtes sans origin (Postman, mobile apps)
    if (!origin || allowed.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origine non autorisée — ${origin}`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

// ── Rate Limiter global : 100 req/min/IP ──────────────────────────────────────
export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de requêtes. Réessayez dans 1 minute.' },
  skip: (req) => req.method === 'OPTIONS', // Ne pas limiter les preflight
});

// ── Rate Limiter authentification : 5 tentatives/15 min (anti-brute-force) ────
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' },
  skip: (req) => config.demoMode || req.method === 'OPTIONS',
  validate: { xForwardedForHeader: false, default: false }
});
