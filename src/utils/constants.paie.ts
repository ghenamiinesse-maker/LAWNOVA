/**
 * CONSTANTES OFFICIELLES DE LA PAIE ALGÉRIENNE
 * Loi n° 21-16 du 30/12/2021 — Art. 31 → Art. 104 CIDTA
 * JORADP N° 100 — Applicable depuis 01/01/2022
 * Source: dgpp.mf.gov.dz/wp-content/uploads/2023/01/LF-2022.pdf
 */

// Année de référence globale pour le système (UI/Sélecteurs)
export const PAYROLL_REFERENCE_YEAR = 2026;

// Valeur du point indiciaire (Fonction Publique Algérienne — Décret 23-218)
export const VALEUR_POINT_INDICIAIRE = 45; // DA par point

// Taux CNAS (Sécurité Sociale salarié — Art. 128 Loi 83-11)
export const TAUX_CNAS = 0.09; // 9%

// Mutuelle fixe mensuelle
export const MUTUELLE_MENSUELLE = 2790; // DA/mois

// Cotisation patronale CNAS
export const TAUX_CNAS_PATRONALE = 0.25; // 25%

// Configuration centralisée du calcul IRG
export const IRG_CONFIG = {
  annee_reference : 2022,
  loi             : "LF 2022 - CIDTA",
  tranches : [
    { min: 0,         max: 240000,   taux: 0.00, cumul: 0       },
    { min: 240000,    max: 480000,   taux: 0.23, cumul: 0       },
    { min: 480000,    max: 960000,   taux: 0.27, cumul: 55200   },
    { min: 960000,    max: 1920000,  taux: 0.30, cumul: 184800  },
    { min: 1920000,   max: 3840000,  taux: 0.33, cumul: 472800  },
    { min: 3840000,   max: Infinity, taux: 0.35, cumul: 1106400 }
  ],
  abattement : {
    taux    : 0.40,
    minimum : 12000,
    maximum : 18000
  }
};

// IZG — Montants FIXES par catégorie (arrêté Fonction Publique)
// JAMAIS calculé en % du SB — valeur fixe selon la catégorie
export const IZG_PAR_CATEGORIE: Record<number, number> = {
  16: 1533.00,
  14: 1121.40,
  13: 1012.20,
  12:  911.40,
  10:  823.20,
   9:  743.40,
   8:  669.90,
   7:  598.50,
   6:  567.00,
   5:  499.80,
};

// Libellés des codes indemnités (FR + AR)
export const INDEMNITES_LABELS: Record<string, { fr: string; ar: string; hint: string }> = {
  LOG: { fr: 'Indemnité de Logement',         ar: 'منحة السكن',                   hint: 'Fixe: 1 000 DA'           },
  TNP: { fr: 'Sujétion Spéc. du Poste',       ar: 'تعويض نوعي خاص بالمنصب',      hint: '(SB + IEP) × 30%'         },
  IZG: { fr: 'Zone Géographique',             ar: 'تعويض المنطقة الجغرافية',      hint: 'Montant fixe / catégorie' },
  TIK: { fr: 'Indemnité Provinciale',          ar: 'تعويض إقليمي خاص',            hint: '(SB + IEP) × 10%'          },
  TAP: { fr: 'Indemnité Admin. / Prof.',       ar: 'تعويض إداري أو مهني',          hint: '(SB + IEP) × 10%'          },
  TNA: { fr: 'Soutien Activité Admin.',        ar: 'تعويض دعم النشاط الإداري',    hint: '(SB + IEP) × 40% (ou 25%)' },
  TKA: { fr: 'Services Administratifs',       ar: 'تعويض الخدمات الإدارية',      hint: 'SB × 40% (ou 25%)'        },
  TKT: { fr: 'Services Techniques',           ar: 'تعويض الخدمات التقنية',       hint: 'SB × 40% (ou 25%)'        },
  TSH: { fr: 'Indemnité Guichet',             ar: 'تعويض الشباك (الوظيفة)',       hint: '(SB + IEP) × 40% (ou 25%)' },
  TMS: { fr: 'Indemnité de Fonction',         ar: 'تعويض المنصب',                hint: '(SB + IEP) × 20%'          },
  TSN: { fr: 'Indemnité de Caisse 10%',       ar: 'تعويض صندوق 10%',             hint: '(SB + IEP) × 10%'          },
  TDR: { fr: 'Indemnité de Nuisance',         ar: 'تعويض الضرر',                 hint: '(SB + IEP) × 25%'          },
  TJS: { fr: 'Indemnité Forfaitaire Service', ar: 'تعويض جزافي عن الخدمة',       hint: '(SB + IEP) × 25%'          },
  TKH: { fr: 'Indemnité de Risque',           ar: 'تعويض خطر',                   hint: '(SB + IEP) × 35%'          },
  IDR: { fr: 'Différentiel de Revenu',        ar: 'تعويض فارق الدخل 31/12/07',   hint: 'Montant variable'         },
  FDK: { fr: 'Différentiel de Revenu FDK',   ar: 'تعويض فارق الدخل FDK',        hint: 'Montant variable'         },
  TJT: { fr: 'Indemnité Forfaitaire Comp.',   ar: 'تعويض جزافي تكميلي',          hint: 'Montant variable'         },
  TDF: { fr: 'Indemnité de Délégation',       ar: 'تعويض التفويض',               hint: 'Montant variable'         },
  TMR: { fr: 'Inspection et Contrôle',        ar: 'تعويض التفتيش والمراقبة',     hint: 'Montant variable'         },
};

// Formatage montant en DA (format algérien)
export const formatDA = (n: number): string =>
  n.toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' DA';
