/**
 * SERVICE ANALYTICS PRÉDICTIFS (Pilier 4)
 * Score de risque de turnover et prévisions financières.
 */
export interface EmployeeRisk {
  id: string;
  name: string;
  score: number; // 0-100
  level: 'low' | 'medium' | 'high';
  factors: string[];
}

export interface PayrollForecast {
  month: string;
  amount: number;
}

class PredictiveAnalyticsService {
  
  /**
   * Calcule le score de risque de départ pour un employé basé sur les critères réels de la DB.
   */
  calculateRiskScore(data: {
    monthsSinceLastRaise: number;     // Poids 40%
    absenteeismRate: number;         // Poids 30%
    salaryGradeGap: number;          // Poids 20% (0-1, où 1 = très en dessous de la moyenne)
    rejectedLeavesCount: number;     // Poids 10%
  }): EmployeeRisk {
    let score = 0;
    const factors: string[] = [];

    // 1. Stagnation (40%)
    if (data.monthsSinceLastRaise > 18) {
      const stagnationWeight = Math.min((data.monthsSinceLastRaise / 36) * 40, 40);
      score += stagnationWeight;
      factors.push(`Stagnation salariale (${data.monthsSinceLastRaise} mois)`);
    }

    // 2. Absentéisme (30%)
    if (data.absenteeismRate > 15) {
      score += 30;
      factors.push(`Absentéisme critique (>15%)`);
    } else if (data.absenteeismRate > 5) {
      score += 15;
      factors.push(`Absentéisme modéré`);
    }

    // 3. Écart Salaire (20%)
    if (data.salaryGradeGap > 0.1) {
      score += (data.salaryGradeGap * 20);
      factors.push(`Salaire inférieur à la moyenne du grade`);
    }

    // 4. Congés Refusés (10%)
    if (data.rejectedLeavesCount > 0) {
      const leaveWeight = Math.min(data.rejectedLeavesCount * 5, 10);
      score += leaveWeight;
      factors.push(`${data.rejectedLeavesCount} demande(s) de congé refusée(s)`);
    }

    const level = score > 60 ? 'high' : score > 30 ? 'medium' : 'low';

    return {
      id: Math.random().toString(36).substr(2, 9),
      name: 'Agent Analyse...',
      score: Math.min(score, 100),
      level,
      factors
    };
  }

  /**
   * Génère une projection de la masse salariale sur 12 mois.
   */
  getPayrollForecast(): PayrollForecast[] {
    const baseAmount = 4500000;
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    
    return months.map((m, i) => ({
      month: m,
      amount: Math.round(baseAmount * (1 + (i * 0.015))) // Croissance simulée de 1.5% mensuel
    }));
  }

  /**
   * Recommandations générées par l'IA.
   */
  getAIRecommendations(risks: EmployeeRisk[]): string[] {
    const highRisks = risks.filter(r => r.level === 'high');
    const recs: string[] = [];

    if (highRisks.length > 0) {
      recs.push(`${highRisks.length} employés clés sont à risque élevé — envisager un entretien de rétention.`);
    }
    
    recs.push('Envisager une révision salariale pour les profils techniques (non augmentés depuis 24 mois).');
    recs.push('Mise en place d\'un programme de bien-être pour réduire l\'absentéisme (-15% d\'impact prévu sur la masse salariale).');

    return recs;
  }
}

export const analyticsService = new PredictiveAnalyticsService();
