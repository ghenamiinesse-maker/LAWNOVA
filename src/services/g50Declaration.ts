import axios from 'axios';
import { PAYROLL_REFERENCE_YEAR } from '../utils/constants.paie';

/**
 * SERVICE DÉCLARATION G50
 * Formulaire mensuel IRG / TAP / TDS branché sur la base de données réelle.
 */
export interface G50Data {
  mois: number;
  annee: number;
  nombreEmployes: number;
  totalBrut: number;
  totalIRG: number;
  totalCNAS_9: number;
  totalCNAS_25: number;
  versementTotal: number;
  dateLimite: string;
}

class G50DeclarationService {
  private API = 'http://localhost:3001/api';

  private get headers() {
    return { Authorization: `Bearer ${localStorage.getItem('token')}` };
  }

  /**
   * Calcule les montants consolidés pour le G50 du mois via l'API d'agrégation.
   */
  async calculateMonthlyG50(month: number, year: number): Promise<G50Data> {
    try {
      const { data } = await axios.get(`${this.API}/g50/aggregation/${year}/${month}`, { 
        headers: this.headers 
      });

      // Date limite : le 20 du mois suivant
      const nextMonth = month === 12 ? 1 : month + 1;
      const nextYear = month === 12 ? year + 1 : year;
      const limitDate = `${nextYear}-${nextMonth.toString().padStart(2, '0')}-20`;

      return {
        mois: month,
        annee: year,
        nombreEmployes: data.nombreEmployes || 0,
        totalBrut: data.totalBrut || 0,
        totalIRG: data.totalIRG || 0,
        totalCNAS_9: data.totalCNAS_9 || 0,
        totalCNAS_25: data.totalCNAS_25 || 0,
        versementTotal: data.totalIRG || 0, // En Algérie, le versement G50 (IRG) est le total retenu
        dateLimite: limitDate
      };
    } catch (error) {
      console.error("Erreur calcul G50:", error);
      throw error;
    }
  }

  /**
   * Historique des déclarations synchronisées
   */
  async getG50History(): Promise<any[]> {
    try {
      const { data } = await axios.get(`${this.API}/accounting/synced-docs`, { 
        headers: this.headers 
      });
      return data.filter((doc: any) => doc.type === 'G50');
    } catch {
      return [];
    }
  }
}

export const g50Service = new G50DeclarationService();
