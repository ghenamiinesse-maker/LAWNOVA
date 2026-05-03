import axios from 'axios';

const API = 'http://localhost:3001/api';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

/**
 * SERVICE DE SYNCHRONISATION COMPTABLE
 * Permet de propager les documents et états financiers vers la trésorerie et la comptabilité.
 */
class AccountingSyncService {

  /**
   * Synchronise un état de paie validé vers le journal de trésorerie et les charges sociales.
   */
  async syncPayrollToAccounting(params: {
    month: number;
    year: number;
    folio: string;
    type: 'PAYROLL' | 'G50' | 'DAS';
    amount: number;
    label: string;
  }) {
    try {
      const response = await axios.post(`${API}/accounting/sync`, params, { headers: hdrs() });
      return response.data;
    } catch (error: any) {
      console.error('Erreur de synchronisation comptable:', error);
      throw error;
    }
  }

  /**
   * Récupère la liste des documents synchronisés pour l'état comptable.
   */
  async getSyncedDocuments(month: number, year: number) {
    try {
      const response = await axios.get(`${API}/accounting/synced-docs?month=${month}&year=${year}`, { headers: hdrs() });
      return response.data;
    } catch (error) {
      console.error('Erreur récupération documents synchronisés:', error);
      return [];
    }
  }
}

export const accountingSync = new AccountingSyncService();
