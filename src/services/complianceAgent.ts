import { PAYROLL_REFERENCE_YEAR } from '../utils/constants.paie';

/**
 * INTERFACE RÉGLEMENTAIRE
 * Structure de base pour toutes les règles législatives automatisées.
 */
export interface LegalRule {
  id: string;
  country: 'DZ' | 'TN' | 'MA';
  type: 'CNAS' | 'IRG' | 'DAS' | 'G50' | 'POINT_INDICIAIRE' | 'MUTUELLE';
  label: string;
  rate: number;          // Taux (%) ou Valeur fixe (DA)
  effectiveDate: string; // ISO Date
  source: string;        // Ex: JORADP N° 100
  status: 'active' | 'pending' | 'deprecated';
}

/**
 * AGENT DE CONFORMITÉ (CaaS)
 * Simule la veille réglementaire et le fetching des derniers taux officiels.
 */
class ComplianceAgent {
  private rules: LegalRule[] = [
    {
      id: 'DZ-CNAS-2022',
      country: 'DZ',
      type: 'CNAS',
      label: 'Cotisation Sécurité Sociale (Part Salarié)',
      rate: 0.09,
      effectiveDate: '2022-01-01',
      source: 'Loi 83-11 / Art. 128',
      status: 'active'
    },
    {
      id: 'DZ-IRG-2022',
      country: 'DZ',
      type: 'IRG',
      label: 'Barème IRG LF 2022',
      rate: 0, // Variable selon tranches
      effectiveDate: '2022-01-01',
      source: 'LF 2022 - Art. 104 CIDTA',
      status: 'active'
    },
    {
      id: `DZ-PI-${PAYROLL_REFERENCE_YEAR}`,
      country: 'DZ',
      type: 'POINT_INDICIAIRE',
      label: 'Valeur du Point Indiciaire',
      rate: 45,
      effectiveDate: `${PAYROLL_REFERENCE_YEAR}-01-01`,
      source: `Décret ${PAYROLL_REFERENCE_YEAR - 2000}-218`,
      status: 'active'
    },
    {
      id: 'DZ-MUT-2024',
      country: 'DZ',
      type: 'MUTUELLE',
      label: 'Forfait Mutuelle Standard',
      rate: 2790,
      effectiveDate: '2024-01-01',
      source: 'Convention Collective',
      status: 'active'
    }
  ];

  /**
   * Récupère les dernières règles pour un pays donné.
   * @param country Code pays ('DZ', 'TN', 'MA')
   */
  async fetchLatestRules(country: 'DZ' | 'TN' | 'MA' = 'DZ'): Promise<LegalRule[]> {
    // Simulation d'un appel API vers un service de veille juridique
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(this.rules.filter(r => r.country === country));
      }, 800);
    });
  }

  /**
   * Vérifie si une règle est à jour par rapport à une date.
   */
  isUpToDate(ruleId: string): boolean {
    const rule = this.rules.find(r => r.id === ruleId);
    return rule?.status === 'active';
  }
}

export const complianceAgent = new ComplianceAgent();
