/**
 * MOTEUR COMPLET DE CALCUL DE LA PAIE
 * Loi n° 21-16 du 30/12/2021 — Art. 31 → Art. 104 CIDTA
 * JORADP N° 100 — Applicable depuis 01/01/2022
 *
 * Couvre:
 *   - Folio 901 : Fonctionnaires permanents
 *   - Folio 902 : Contractuels temps complet
 *   - Folio 912-TC : Contractuels temps complet
 *   - Folio 912-TP : Contractuels temps partiel
 *   - Folio ILU    : Élus (Décret 13-91)
 */

import {
  VALEUR_POINT_INDICIAIRE,
  TAUX_CNAS,
  TAUX_CNAS_PATRONALE,
  MUTUELLE_MENSUELLE,
  IZG_PAR_CATEGORIE,
  INDEMNITES_LABELS,
} from './constants.paie';
import { calculerIRG } from './calculIRG';

export { INDEMNITES_LABELS };

// ══════════════════════════════════════════════════════════
// FONCTIONS DE BASE
// ══════════════════════════════════════════════════════════

// SB fonctionnaires (Folio 901)
// SB = Indice × 45 DA
export function calculerSB(indice: number): number {
  return indice * VALEUR_POINT_INDICIAIRE;
  // Ex: 913 × 45 = 41,085 DA
}

// IEP fonctionnaires (Folio 901)
// IEP = Points Échelon × 45 DA
export function calculerIEP901(points: number): number {
  return points * VALEUR_POINT_INDICIAIRE;
  // Ex: 502 × 45 = 22,590 DA
}

// SB contractuels (base 1989)
export function calculerSB1989(tauxJournalier: number, joursBase = 7.12): number {
  return Math.round(tauxJournalier * joursBase * 100) / 100;
  // Ex: 2,780 × 7.12 = 19,793.60 DA
}

// IEP contractuels (Folio 902/912)
// IEP = SB × (années × 1.4%)
export function calculerIEP902(sb: number, annees: number): number {
  return Math.round(sb * (annees * 0.014) * 100) / 100;
  // Ex: 19,800 × (3 × 1.4%) = 831.60 DA
}

// SB temps partiel (Folio 912-TP)
// SB_TP = SB_plein × (heuresTravaillées / 173.33)
export function calculerSB_TP(sbPlein: number, heuresTravaillees: number, heuresTotales = 173.33): number {
  const coeff = Math.min(heuresTravaillees / heuresTotales, 1);
  return Math.round(sbPlein * coeff * 100) / 100;
  // Ex: SB × (108.33 / 173.33) = SB × 0.625
}

// ══════════════════════════════════════════════════════════
// CALCUL ÉLUS (Folio ILU)
// ══════════════════════════════════════════════════════════
export interface ILUGrid {
  base: number;
  representation: number;
  poste: number;
  zone: number;
}

export const GRILLE_ILU: Record<string, ILUGrid> = {
  'Président':      { base: 90000, representation: 10000, poste: 10000, zone: 10000 },
  'Vice-Président': { base: 70000, representation: 10000, poste: 0,     zone: 6000  },
  'Président Com.': { base: 60000, representation: 10000, poste: 0,     zone: 0     },
  'Membre':         { base: 60000, representation: 10000, poste: 0,     zone: 6000  },
  'Délégué':        { base: 60000, representation: 10000, poste: 0,     zone: 6000  },
};

export function calculerILU(titre: string) {
  const data = GRILLE_ILU[titre] || GRILLE_ILU['Membre'];
  return {
    sb: data.base,
    total: data.base + data.representation + data.poste + data.zone,
    details: data
  };
}

// ══════════════════════════════════════════════════════════
// INDEMNITÉS
// ══════════════════════════════════════════════════════════

// TNP = (SB + IEP) × 30% — JAMAIS SB seul
export function calculerTNP(sb: number, iep: number): number {
  return Math.round((sb + iep) * 0.30 * 100) / 100;
  // Ex: (41,085 + 22,590) × 30% = 19,102.50 DA
}

// IZG = montant FIXE par catégorie — JAMAIS un %
export function getIZG(categorie: number): number {
  return IZG_PAR_CATEGORIE[categorie] ?? 0;
  // Ex: cat 16 → 1,533 DA | cat 7 → 598.50 DA
}

export interface IndemnitesActives {
  LOG?: boolean;           // 1,000 DA fixe (Alias: PRIME_LOGEMENT)
  PRIME_LOGEMENT?: boolean; // Alias for LOG
  TNP?: boolean;           // (SB+IEP) × 30% (Alias: IRP)
  IRP?: boolean;           // Alias for TNP
  IZG?: boolean;           // Fixe par catégorie (Alias: INDEMNITE_ZONE)
  INDEMNITE_ZONE?: boolean; // Alias for IZG
  IFC?: boolean;           // Indemnité Forfaitaire de Compensation (1,500 DA)
  IST?: boolean;           // Indemnité Spéciale de Territoire (10%)
  ISAA?: boolean;          // Soutien Activités Admin (10%)
  ISA?: boolean;           // Soutien Administration (25% or 40%)
  IST_TECH?: boolean;      // Soutien Technique (25% or 40%)
  P_DELEGATION?: boolean;  // 25%
  P_GUICHET?: boolean;     // 20%
  IIC?: boolean;           // Inspection & Contrôle (20%)
  IRC?: boolean;           // Resp. Caisse (10%)
  I_PREJUDICE?: boolean;   // Préjudice (25%)
  IFS?: boolean;           // Forfaitaire Service (25%)
  IRI?: boolean;           // Risque Infection (35%)
  
  TIK?: boolean;   // SB × 10%
  TAP?: boolean;   // SB × 10%
  TNA?: boolean;   // SB × 40% (ou 25%)
  TKA?: boolean;   // SB × 40% (ou 25%)
  TKT?: boolean;   // SB × 40% (ou 25%)
  TSH?: boolean;   // SB × 25%
  TMS?: boolean;   // SB × 20%
  TSN?: boolean;   // SB × 10%
  TDR?: boolean;   // SB × 25%
  TJS?: boolean;   // SB × 25%
  TKH?: boolean;   // SB × 35%
  IDR?: number;    // variable (DA)
  FDK?: number;    // variable (DA)
  TJT?: number;    // variable (DA)
  TDF?: number;    // variable (DA)
  TMR?: number;    // variable (DA)
}

export function calculerIndemnites(
  sb: number,
  iep: number,
  categorie: number,
  actives: IndemnitesActives
): Record<string, number> {
  // ✅ CORRECT: toutes les indemnités en % sont calculées sur BASE = SB + IEP
  const base = sb + iep;
  const pctBase = (taux: number) => Math.round(base * taux * 100) / 100;

  // Taux variable selon catégorie (≤12 → 25%, ≥13 → 40%)
  const tauxVariable = (categorie >= 13) ? 0.40 : 0.25;

  const results: Record<string, number> = {
    LOG: (actives.LOG || actives.PRIME_LOGEMENT) ? 1000 : 0,
    TNP: (actives.TNP || actives.IRP) ? pctBase(0.30) : 0,
    IZG: (actives.IZG || actives.INDEMNITE_ZONE) ? (IZG_PAR_CATEGORIE[categorie] ?? IZG_PAR_CATEGORIE[5]) : 0,
    IFC: actives.IFC ? 1500 : 0,
    IST: actives.IST ? pctBase(0.10) : 0,
    ISAA: actives.ISAA ? pctBase(0.10) : 0,
    ISA: actives.ISA ? pctBase(tauxVariable) : 0,
    IST_TECH: actives.IST_TECH ? pctBase(tauxVariable) : 0,
    P_DELEGATION: actives.P_DELEGATION ? pctBase(0.25) : 0,
    P_GUICHET: actives.P_GUICHET ? pctBase(0.20) : 0,
    IIC: actives.IIC ? pctBase(0.20) : 0,
    IRC: actives.IRC ? pctBase(0.10) : 0,
    I_PREJUDICE: actives.I_PREJUDICE ? pctBase(0.25) : 0,
    IFS: actives.IFS ? pctBase(0.25) : 0,
    IRI: actives.IRI ? pctBase(0.35) : 0,

    TIK: actives.TIK ? pctBase(0.10) : 0,
    TAP: actives.TAP ? pctBase(0.10) : 0,
    TNA: actives.TNA ? pctBase(tauxVariable) : 0,
    TKA: actives.TKA ? pctBase(tauxVariable) : 0,
    TKT: actives.TKT ? pctBase(tauxVariable) : 0,
    TSH: actives.TSH ? pctBase(0.25) : 0,
    TMS: actives.TMS ? pctBase(0.20) : 0,
    TSN: actives.TSN ? pctBase(0.10) : 0,
    TDR: actives.TDR ? pctBase(0.25) : 0,
    TJS: actives.TJS ? pctBase(0.25) : 0,
    TKH: actives.TKH ? pctBase(0.35) : 0,
    IDR: typeof actives.IDR === 'number' ? actives.IDR : 0,
    FDK: typeof actives.FDK === 'number' ? actives.FDK : 0,
    TJT: typeof actives.TJT === 'number' ? actives.TJT : 0,
    TDF: typeof actives.TDF === 'number' ? actives.TDF : 0,
    TMR: typeof actives.TMR === 'number' ? actives.TMR : 0,
  };

  // Ajouter les indemnités personnalisées qui ne sont pas dans la liste standard
  const standardKeys = Object.keys(results);
  Object.keys(actives).forEach(k => {
    if (!standardKeys.includes(k) && typeof actives[k] === 'number') {
      results[k] = actives[k] as number;
    }
  });

  return results;
}

// ══════════════════════════════════════════════════════════
// DÉDUCTIONS
// ══════════════════════════════════════════════════════════

// CNAS salarié = Brut × 9%
export function calculerCNAS(brut: number): number {
  return Math.round(brut * TAUX_CNAS * 100) / 100;
}

// CNAS patronale = Brut × 25%
export function calculerCNASPatronale(brut: number): number {
  return Math.round(brut * TAUX_CNAS_PATRONALE * 100) / 100;
}

// Déduction absences = (Brut / 30) × jours_absents
export function calculerDeductionAbsences(brut: number, joursAbsents: number): number {
  if (joursAbsents <= 0) return 0;
  return Math.round((brut / 30) * joursAbsents * 100) / 100;
}

// ══════════════════════════════════════════════════════════
// CALCUL COMPLET (résultat structuré)
// ══════════════════════════════════════════════════════════

export interface ParamsPaie {
  // Identification
  agentId: string | number;
  nom: string;
  folio: '901' | '902' | '904' | '912TC' | '912TP' | 'ILU';
  categorie: number;
  estRetraiteOuHandicape?: boolean;

  // Folio 901 — Indice + Points
  indice?: number;
  points?: number;

  // Folio 902/904/912 — Base 1989
  tauxJournalier1989?: number;
  joursBase?: number;
  anneesAnciennete?: number;

  // Folio 912-TP — Temps partiel
  heuresTravaillees?: number;
  heuresTotales?: number;

  // Indemnités à activer par agent/poste
  indemnitesActives: IndemnitesActives;

  // Absences (jours)
  joursAbsents?: number;

  // Déductions diverses
  mutuelle?: number;        // override si différent de 2,790 DA
  servicesSociaux?: number;
  prets?: number;
  saisies?: number;

  // Remboursements à ajouter
  remboursements?: number;

  // Statut marital (pour Prime Salaire Unique: 800 DA)
  maritalStatus?: string;

  // Overrides for Regulatory Watch (Rule 3 & Integration)
  overrides?: {
    VALEUR_POINT_INDICIAIRE?: number;
    TAUX_CNAS?: number;
    TAUX_CNAS_PATRONALE?: number;
    SNMG_MENSUEL?: number;
  };
}

export function calculerPaieComplete(params: ParamsPaie) {
  const r = (n: number) => Math.round(n * 100) / 100;

  // Resolve dynamic parameters
  const PT_VAL = params.overrides?.VALEUR_POINT_INDICIAIRE ?? VALEUR_POINT_INDICIAIRE;
  const CNAS_PCT = params.overrides?.TAUX_CNAS ?? TAUX_CNAS;
  const CNAS_PAT_PCT = params.overrides?.TAUX_CNAS_PATRONALE ?? TAUX_CNAS_PATRONALE;

  // ── 1. Salaire de base ──────────────────────────────────
  let sb = 0;
  let iep = 0;

  if (params.folio === '901') {
    sb  = (params.indice ?? 0) * PT_VAL;
    iep = (params.points ?? 0) * PT_VAL;
  } else if (params.folio === 'ILU') {
    const ilu = calculerILU(params.nom.split('-')[1]?.trim() || 'Membre'); // On attend "NOM - Titre"
    sb = ilu.sb;
    iep = 0;
  } else if (params.folio === '912TP') {
    const sbPlein = calculerSB1989(params.tauxJournalier1989 ?? 0, params.joursBase);
    const heuresTravaillees = params.heuresTravaillees ?? 108.33;
    const heuresTotales = params.heuresTotales ?? 173.33;
    sb  = calculerSB_TP(sbPlein, heuresTravaillees, heuresTotales);
    iep = calculerIEP902(sb, params.anneesAnciennete ?? 0);
  } else {
    sb  = calculerSB1989(params.tauxJournalier1989 ?? 0, params.joursBase);
    iep = calculerIEP902(sb, params.anneesAnciennete ?? 0);
  }

  // ── 2. Indemnités ───────────────────────────────────────
  const indemnites = calculerIndemnites(sb, iep, params.categorie, params.indemnitesActives);
  const totalIndemnites = r(Object.values(indemnites).reduce((s, v) => s + (v || 0), 0));

  // ── 3. Brut total ───────────────────────────────────────
  const brut = r(sb + iep + totalIndemnites);

  // ── 4. CNAS (9%) ────────────────────────────────────────
  const cnas = r(brut * CNAS_PCT);
  const cnasPatronale = r(brut * CNAS_PAT_PCT);

  // ── 5. Montant imposable ────────────────────────────────
  // ✅ CORRECT: (Brut - IZG) × 91% — IZG exonérée d'IRG; CNAS déductible fiscalement (1-9%=0.91)
  const izg = indemnites.IZG ?? 0;
  const imposable = r((brut - izg) * 0.91);

  // ── 6. IRG (Art. 104 CIDTA — LF 2022) ──────────────────
  let irg = 0;
  if (params.folio === '912TP') {
    const heuresTravaillees = params.heuresTravaillees ?? 108.33;
    const heuresTotales = params.heuresTotales ?? 173.33;
    const coeffTP = Math.min(heuresTravaillees / heuresTotales, 1);
    
    if (coeffTP > 0) {
      // Reconstitution à temps plein
      const imposablePlein = imposable / coeffTP;
      const irgPlein = calculerIRG(imposablePlein);
      // Proratisation
      irg = r(irgPlein * coeffTP);
    }
  } else {
    irg = calculerIRG(imposable);
  }

  // ── 7. Déductions absences ──────────────────────────────
  const joursAbsents = params.joursAbsents ?? 0;
  const deductionAbsences = calculerDeductionAbsences(brut, joursAbsents);

  // ── 8. Autres déductions ────────────────────────────────
  const mutuelle       = params.mutuelle ?? MUTUELLE_MENSUELLE;
  const servicesSociaux = params.servicesSociaux ?? 0;
  const prets          = params.prets ?? 0;
  const saisies        = params.saisies ?? 0;
  const remboursements = params.remboursements ?? 0;

  const totalDeductions = r(cnas + irg + mutuelle + servicesSociaux + deductionAbsences + prets + saisies);

  // ── 9. Net à payer (calcul intermédiaire) ──────────────────
  const isMarie = params.maritalStatus?.toLowerCase().includes('mar');
  const primeSalaireUnique = isMarie ? 800 : 0;
  const netIntermediaire = r(brut - totalDeductions + remboursements + primeSalaireUnique);

  // ── 10. SNMG Floor (Rule Integration) ──────────────────
  const CURRENT_SNMG = params.overrides?.SNMG_MENSUEL ?? 20000;
  let complementSNMG = 0;
  if (netIntermediaire < CURRENT_SNMG) {
    complementSNMG = r(CURRENT_SNMG - netIntermediaire);
  }
  const netAPayer = r(netIntermediaire + complementSNMG);

  // ── Résultat structuré ──────────────────────────────────
  return {
    agentId:   params.agentId,
    nom:       params.nom,
    folio:     params.folio,
    categorie: params.categorie,
    complementSNMG,

    gains: {
      salaireBase:     sb,
      IEP:             iep,
      indemnites,
      totalIndemnites,
      brut,
    },

    deductions: {
      CNAS:             cnas,
      cnasPatronale,
      imposable,
      IRG:              irg,
      mutuelle,
      servicesSociaux,
      absences:         deductionAbsences,
      prets,
      saisies,
      total:            totalDeductions,
    },

    absences: {
      joursAbsents,
      joursPresents: 30 - joursAbsents,
    },

    remboursements,
    netAPayer,
  };
}

export type ResultatPaie = ReturnType<typeof calculerPaieComplete>;
