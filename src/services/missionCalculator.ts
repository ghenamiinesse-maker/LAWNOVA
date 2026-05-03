/**
 * SERVICE DE CALCUL DES FRAIS DE MISSION (Décret 79-24)
 */
export interface MissionRates {
  meal: number;
  hotel: number;
}

export interface MissionLiquidation {
  repasTotal: number;
  hebergementTotal: number;
  totalGeneral: number;
}

class MissionCalculatorService {
  /**
   * Calcule le montant de la mission en fonction de la catégorie et des consommations réelles.
   */
  async calculateLiquidation(
    category: string,
    repasCount: number,
    hotelNights: number,
    customRates?: Record<string, MissionRates>
  ): Promise<MissionLiquidation> {
    
    // Barèmes par défaut (Instruction 01/2026 & Décret 79-24)
    const defaultRates: Record<string, MissionRates> = {
      'C1_10': { meal: 1000, hotel: 4000 },
      'C11_PLUS': { meal: 1500, hotel: 6000 },
      'SUP': { meal: 2000, hotel: 10000 }
    };

    const rates = customRates || defaultRates;
    const rate = rates[category] || rates['C1_10'];

    const repasTotal = repasCount * rate.meal;
    const hebergementTotal = hotelNights * rate.hotel;

    return {
      repasTotal,
      hebergementTotal,
      totalGeneral: repasTotal + hebergementTotal
    };
  }
}

export const missionCalculator = new MissionCalculatorService();
