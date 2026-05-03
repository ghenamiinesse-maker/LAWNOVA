import { getDb } from '../config/database.js';

/**
 * Service d'Audit Centralisé
 * Enregistre toutes les actions sensibles dans la table audit_logs.
 */
export const AuditService = {
  /**
   * Enregistre une action utilisateur dans le journal d'audit.
   * Ne throw jamais pour ne pas bloquer le flux métier.
   */
  async log(userId: number | null, action: string, target: string): Promise<void> {
    try {
      const db = getDb();
      await db.run(
        'INSERT INTO audit_logs (user_id, action, target) VALUES (?, ?, ?)',
        userId, action, target
      );
    } catch (err) {
      // L'audit ne doit jamais bloquer une opération métier
      console.error('[AuditService] Erreur log:', err);
    }
  },

  /**
   * Log structuré pour les opérations de paie.
   */
  async logPayroll(
    userId: number,
    action: 'CALCULATE' | 'VALIDATE' | 'RESET',
    folio: string,
    month: number,
    year: number
  ): Promise<void> {
    return this.log(userId, `PAYROLL_${action}`, `Folio=${folio} Période=${month}/${year}`);
  },

  /**
   * Log structuré pour les accès aux données sensibles.
   */
  async logDataAccess(userId: number, resource: string, resourceId: string | number): Promise<void> {
    return this.log(userId, 'DATA_ACCESS', `${resource}#${resourceId}`);
  },
};
