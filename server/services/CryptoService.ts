import crypto from 'crypto';
import { config } from '../config/env.js';

/**
 * Service de Chiffrement — AES-256-GCM (authentifié)
 * Utilisé pour protéger les données bancaires (RIB, CCP, bank_account) en base.
 */
const ALGORITHM = 'aes-256-gcm';

// Validation de la clé au chargement du module
const KEY = Buffer.from(config.encryptionKey, 'hex');
if (KEY.length !== 32) {
  throw new Error('ENCRYPTION_KEY doit être une clé hex de 32 bytes (64 caractères hex).');
}

export const CryptoService = {
  /**
   * Chiffre une chaîne de texte en clair.
   * @returns Payload formaté "ivHex:tagHex:encryptedHex"
   */
  encrypt(text: string): string {
    if (!text || text.trim() === '') return text;

    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();

    return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
  },

  /**
   * Déchiffre un payload chiffré par `encrypt()`.
   * @returns Texte en clair original
   */
  decrypt(payload: string): string {
    if (!payload || !payload.includes(':')) return payload; // Donnée non-chiffrée (migration)

    const parts = payload.split(':');
    if (parts.length !== 3) return payload;

    const [ivHex, tagHex, encHex] = parts;
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encHex, 'hex')),
      decipher.final()
    ]);
    return decrypted.toString('utf8');
  },

  /**
   * Vérifie si une chaîne est déjà chiffrée (format "ivHex:tagHex:encHex").
   */
  isEncrypted(value: string): boolean {
    return typeof value === 'string' && value.split(':').length === 3;
  },

  /**
   * Masquage pour affichage (RIB / CCP) — ne déchiffre pas.
   * Retourne les 4 derniers caractères précédés d'étoiles.
   */
  mask(value: string): string {
    const plain = this.isEncrypted(value) ? '****' : value;
    if (!plain || plain.length <= 4) return '****';
    return '*'.repeat(plain.length - 4) + plain.slice(-4);
  },
};
