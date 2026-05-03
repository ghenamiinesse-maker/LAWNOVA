import { complianceAgent, LegalRule } from './complianceAgent';

/**
 * MOTEUR DE RÈGLES DE PAIE (PILIER 1)
 * Centralise tous les calculs légaux pour assurer la conformité CaaS.
 */
class PayrollRulesEngine {
  
  /**
   * Calcule la CNAS (Part Salarié - 9%)
   * @param salaireBrut Salaire brut global
   */
  async calculateCNAS(salaireBrut: number): Promise<number> {
    const rules = await complianceAgent.fetchLatestRules('DZ');
    const cnasRule = rules.find(r => r.type === 'CNAS');
    const taux = cnasRule ? cnasRule.rate : 0.09;
    return Math.round(salaireBrut * taux * 100) / 100;
  }

  /**
   * Calcule la CNAS Patronale (25%)
   */
  async calculateCNASPatronale(salaireBrut: number): Promise<number> {
    return Math.round(salaireBrut * 0.25 * 100) / 100;
  }

  /**
   * Calcule l'IRG (Impôt sur le Revenu Global)
   * Selon le barème stict de la Loi de Finances 2022.
   * @param salaireImposable Salaire brut après déduction CNAS et exonération IZG
   */
  calculateIRG(salaireImposable: number): number {
    const RA = salaireImposable * 12; // Revenu Annuel
    let IBA = 0; // Impôt de Base Annuel

    // Barème LF 2022 (Stricte conformité)
    const tranches = [
      { min: 0,         max: 240000,   taux: 0.00, cumul: 0       },
      { min: 240000,    max: 480000,   taux: 0.23, cumul: 0       },
      { min: 480000,    max: 960000,   taux: 0.27, cumul: 55200   },
      { min: 960000,    max: 1920000,  taux: 0.30, cumul: 184800  },
      { min: 1920000,   max: 3840000,  taux: 0.33, cumul: 472800  },
      { min: 3840000,   max: Infinity, taux: 0.35, cumul: 1106400 }
    ].reverse();

    for (const tranche of tranches) {
      if (RA > tranche.min) {
        IBA = tranche.cumul + (RA - tranche.min) * tranche.taux;
        break;
      }
    }

    // Abattement 40% (Min 12000, Max 18000 annuels selon constantes actuelles)
    const AA_brut = IBA * 0.40;
    const AA = Math.max(12000, Math.min(18000, AA_brut));

    const IRG_mensuel = Math.max(0, (IBA - AA) / 12);
    return Math.round(IRG_mensuel * 100) / 100;
  }

  /**
   * Calcule le Net à Payer complet pour un employé
   * @param data Données de l'employé (Brut, Indemnités, etc.)
   */
  async calculateNetAPayer(
    salaireBrut: number, 
    izg: number = 0, 
    mutuelle: number = 2790,
    autresDeductions: number = 0,
    primeSalaireUnique: number = 0
  ): Promise<{ 
    net: number; 
    cnas: number; 
    irg: number; 
    imposable: number 
  }> {
    const cnas = await this.calculateCNAS(salaireBrut);
    
    // Base imposable = (Brut - IZG) - CNAS
    // Note: Le facteur 0.91 utilisé dans l'ancienne version était une approximation de (1 - 0.09)
    // Ici on utilise le calcul exact pour plus de précision
    const imposable = Math.round((salaireBrut - izg - cnas) * 100) / 100;
    
    const irg = this.calculateIRG(imposable);
    
    const net = Math.round((salaireBrut - cnas - irg - mutuelle - autresDeductions + primeSalaireUnique) * 100) / 100;
    
    return {
      net,
      cnas,
      irg,
      imposable
    };
  }
}

export const payrollRulesEngine = new PayrollRulesEngine();
