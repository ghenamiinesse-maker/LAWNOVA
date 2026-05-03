import { IRG_CONFIG } from './constants.paie';

export function calculerIBA(RA: number): number {
  // On inverse le tableau pour tester les tranches de la plus haute à la plus basse
  const tranches = [...IRG_CONFIG.tranches].reverse();
  for (const tranche of tranches) {
    if (RA > tranche.min) {
      return tranche.cumul + (RA - tranche.min) * tranche.taux;
    }
  }
  return 0;
}

export function calculerIRG(montantImposableMensuel: number): number {
  const R = montantImposableMensuel;
  const RA = R * 12;

  // Calcul IBA selon tranche
  const IBA = calculerIBA(RA);

  // Calcul Abattement plafonné
  const AA_brut = IBA * IRG_CONFIG.abattement.taux;
  const AA = Math.max(IRG_CONFIG.abattement.minimum, Math.min(IRG_CONFIG.abattement.maximum, AA_brut));

  // IRG mensuel final
  const IRG = Math.max(0, (IBA - AA) / 12);

  // ARRONDI(IRG, 2)
  return Math.round(IRG * 100) / 100;
}
