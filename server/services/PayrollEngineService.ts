// ════════════════════════════════════════════════════════════════════════════
// PAYROLL ENGINE SERVICE — FAÇADE (🛡️ Code Sanctuaire Wrapper)
//
// Ce fichier importe les fonctions du moteur de paie sans les modifier.
// Sa seule responsabilité : valider les inputs AVANT d'appeler le sanctuaire.
//
// ❌ INTERDIT : Modifier toute formule de calcul dans ce fichier.
// ❌ INTERDIT : Modifier calculPaie.ts, calculIRG.ts, constants.paie.ts
// ════════════════════════════════════════════════════════════════════════════

import { calculerPaieComplete } from '../../src/utils/calculPaie.js'; // 🛡️ READ-ONLY
import { calculerIRG } from '../../src/utils/calculIRG.js';           // 🛡️ READ-ONLY

export interface PayrollInput {
  agentId: string;
  nom: string;
  folio: '901' | '902' | '904' | '912TC' | '912TP' | 'ILU';
  categorie: number;
  indice: number;
  points: number;
  indemnitesActives?: Record<string, boolean | number>;
  joursAbsents?: number;
  maritalStatus?: string;
}

/**
 * Point d'entrée unique pour le calcul de la paie.
 * Délègue ENTIÈREMENT à calculerPaieComplete() sans modification de sa logique.
 *
 * @throws Error si les paramètres sont hors plage (validation pré-sanctuaire)
 */
export function runPayrollCalculation(input: PayrollInput): any {
  // ── Validation pré-sanctuaire (la seule chose permise ici) ────────────────
  if (input.categorie < 1 || input.categorie > 17) {
    throw new Error(`Catégorie invalide: ${input.categorie}. Doit être entre 1 et 17.`);
  }
  if (input.indice < 0) {
    throw new Error(`Indice minimal invalide: ${input.indice}. Valeur négative interdite.`);
  }
  if (input.points < 0) {
    throw new Error(`Points d'échelon invalides: ${input.points}. Valeur négative interdite.`);
  }

  // ── Appel non-modifié au Code Sanctuaire ─────────────────────────────────
  // 🛡️ Aucune manipulation des arguments ni du résultat n'est autorisée.
  return calculerPaieComplete(input);
}

/**
 * Ré-exporte calculerIRG pour usage dans les rapports sans passer par
 * src/utils directement depuis les controllers.
 * 🛡️ Pas de modification de la logique.
 */
export { calculerIRG };
