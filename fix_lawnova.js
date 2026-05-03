const fs = require('fs');

let content = fs.readFileSync('src/pages/LawnovaSystem.tsx', 'utf8');

// Replace imports
content = content.replace(
  "} from 'lucide-react';",
  "} from 'lucide-react';\nimport { useTranslation } from 'react-i18next';"
);

// Add t
content = content.replace(
  "export default function LawnovaSystem() {",
  "export default function LawnovaSystem() {\n  const { t } = useTranslation();"
);

// Loading state
content = content.replace(
  "<div className=\"p-8 text-center font-bold text-[#006233]\">Chargement du prototype interactif...</div>",
  "<div className=\"p-8 text-center font-bold text-[#006233]\">{t('lawnova.loading')}</div>"
);

// Title & Subtitle
content = content.replace(
  "Système Interactif LAWNOVA",
  "{t('lawnova.title')}"
);
content = content.replace(
  "Référentiel Central 100% Légal Algérien (Paie, RH, Retraite, CNR)",
  "{t('lawnova.subtitle')}"
);

// Export button
content = content.replace(
  "Exporter Fiche Système (PDF)",
  "{t('lawnova.export_pdf')}"
);

// Search
content = content.replace(
  "Fiche Agent Interactive",
  "{t('lawnova.agent_file')}"
);
content = content.replace(
  "\"Chercher un agent (Nom, Matricule)...\"",
  "{t('lawnova.search_placeholder')}"
);
content = content.replace(
  "Folio {emp.folio}",
  "{t('lawnova.folio')} {emp.folio}"
);

// Tabs
content = content.replace(
  "label: 'Moteur Paie Légal (Folios 901, 902, 912, IRG)'",
  "label: t('lawnova.tabs.paie')"
);
content = content.replace(
  "label: 'Simulation Retraite (CNR)'",
  "label: t('lawnova.tabs.cnr')"
);
content = content.replace(
  "label: 'Gestion Documentaire'",
  "label: t('lawnova.tabs.docs')"
);
content = content.replace(
  "label: 'Veille JORDAP (LF 2022)'",
  "label: t('lawnova.tabs.jordap')"
);

// Paie section
content = content.replace(
  "4 Tableaux Légaux de la Paie Algérienne",
  "{t('lawnova.paie.title')}"
);
content = content.replace(
  "Moteur simulé en temps réel pour l'agent {selectedEmp.matricule}",
  "{t('lawnova.paie.subtitle')} {selectedEmp.matricule}"
);
content = content.replace(
  "Tableau 901 (Permanent)",
  "{t('lawnova.paie.t901')}"
);
content = content.replace(
  ">Indice<",
  ">{t('lawnova.paie.indice')}<"
);
content = content.replace(
  ">Point / Valeur<",
  ">{t('lawnova.paie.point_val')}<"
);
content = content.replace(
  ">Salaire de Base<",
  ">{t('lawnova.paie.base_salary')}<"
);
content = content.replace(
  "Tableau 902 (Contractuel Temps Plein)",
  "{t('lawnova.paie.t902')}"
);
content = content.replace(
  ">Base 1989<",
  ">{t('lawnova.paie.base_1989')}<"
);
content = content.replace(
  ">IEP (1.4%)<",
  ">{t('lawnova.paie.iep')}<"
);
content = content.replace(
  ">Total Brut Simulé<",
  ">{t('lawnova.paie.total_brut')}<"
);
content = content.replace(
  "Tableau 912-TP (Temps Partiel)",
  "{t('lawnova.paie.t912')}"
);
content = content.replace(
  ">Heures Travaillées<",
  ">{t('lawnova.paie.hours_worked')}<"
);
content = content.replace(
  ">Coefficient<",
  ">{t('lawnova.paie.coef')}<"
);
content = content.replace(
  ">Base Proratisée<",
  ">{t('lawnova.paie.base_prorated')}<"
);
content = content.replace(
  ">Calculée 104% (TP)<",
  ">{t('lawnova.paie.calculated_104')}<"
);
content = content.replace(
  "IRG 2022 (Nouveau Barème)",
  "{t('lawnova.paie.irg_2022')}"
);
content = content.replace(
  ">Abattement CIDTA<",
  ">{t('lawnova.paie.abattement_cidta')}<"
);
content = content.replace(
  ">Actif (Seuils 1500-8000 DA)<",
  ">{t('lawnova.paie.active_thresholds')}<"
);
content = content.replace(
  ">Base Imposable<",
  ">{t('lawnova.paie.taxable_base')}<"
);
content = content.replace(
  ">Retenue IRG<",
  ">{t('lawnova.paie.irg_deduction')}<"
);

// CNR section
content = content.replace(
  "Caisse Nationale des Retraites",
  "{t('lawnova.cnr.title')}"
);
content = content.replace(
  "Calculs en temps réel des droits de {selectedEmp.last_name}",
  "{t('lawnova.cnr.subtitle')} {selectedEmp.last_name}"
);
content = content.replace(
  ">Âge Actuel<",
  ">{t('lawnova.cnr.current_age')}<"
);
content = content.replace(
  ">Ancienneté<",
  ">{t('lawnova.cnr.seniority')}<"
);
content = content.replace(
  ">Taux Cumulé<",
  ">{t('lawnova.cnr.cumulative_rate')}<"
);
content = content.replace(
  ">Décision système légal Algérien<",
  ">{t('lawnova.cnr.decision')}<"
);
content = content.replace(
  "cnr.eligible ? 'Retraite Autorisée (Âge légal atteint)' : 'Retraite Non Atteinte'",
  "cnr.eligible ? t('lawnova.cnr.authorized') : t('lawnova.cnr.not_reached')"
);

// Docs section
content = content.replace(
  "Gestion Documentaire Numérique",
  "{t('lawnova.docs.title')}"
);
content = content.replace(
  "Dossiers et pièces jointes (Archivage Légal)",
  "{t('lawnova.docs.subtitle')}"
);
content = content.replace(
  "type: 'Contrat'",
  "type: t('lawnova.docs.types.contract')"
);
content = content.replace(
  "date: 'Mise à jour post-essai', type: 'Titularisation'",
  "date: t('lawnova.docs.status.updated'), type: t('lawnova.docs.types.titularization')"
);
content = content.replace(
  "date: 'Généré dynamiquement', type: 'Fiche de Paie'",
  "date: t('lawnova.docs.status.generated'), type: t('lawnova.docs.types.payslip')"
);
content = content.replace(
  "date: 'Préparation archive', type: 'Archive Légal'",
  "date: t('lawnova.docs.status.preparation'), type: t('lawnova.docs.types.legal_archive')"
);
content = content.replace(
  ">Télécharger<",
  ">{t('lawnova.docs.download')}<"
);

// Jordap section
content = content.replace(
  "Veille Juridique (JORDAP)",
  "{t('lawnova.jordap.title')}"
);
content = content.replace(
  "Intégration directe des Décrets et Lois de Finances",
  "{t('lawnova.jordap.subtitle')}"
);
content = content.replace(
  "Mise à jour du Point Indiciaire (LF Décret 22-138)",
  "{t('lawnova.jordap.point_update')}"
);
content = content.replace(
  "Ce système a intégré l'augmentation historique du point indiciaire de l'Algérie :",
  "{t('lawnova.jordap.point_desc_1')}"
);
content = content.replace(
  "Passage de 45 DA à 45 DA (avec des révisions de grille)",
  "{t('lawnova.jordap.point_desc_2')}"
);
content = content.replace(
  ". Le moteur de calcul le supporte nativement pour l'agent ",
  "{t('lawnova.jordap.point_desc_3')} "
);
content = content.replace(
  "Loi de Finances 2022 (IRG Révisé)",
  "{t('lawnova.jordap.irg_2022')}"
);
content = content.replace(
  "Le moteur exécute les calculs de l'IRG en appliquant la formule INTX(10)×10 sur 4 paliers d'imposition stricts dictés par la loi algérienne, remplaçant l'ancien barème.",
  "{t('lawnova.jordap.irg_desc')}"
);

// PDF Section
content = content.replace(
  "'LAWNOVA ERP - FICHE SYSTEMIQUE'",
  "t('lawnova.pdf.title')"
);
content = content.replace(
  "'1. Identité et Contrat'",
  "t('lawnova.pdf.identity')"
);
content = content.replace(
  "['Matricule', 'Nom', 'Prénom', 'Poste', 'Folio']",
  "[t('common.matricule'), t('rh.employees.form.last_name'), t('rh.employees.form.first_name'), t('rh.employees.table.post'), t('lawnova.folio')]"
);
content = content.replace(
  "'2. Résumé Droits CNR'",
  "t('lawnova.pdf.cnr_summary')"
);
content = content.replace(
  "['Age Actuel', 'Ancienneté', 'Taux Acquis', 'Statut Legal']",
  "[t('lawnova.cnr.current_age'), t('lawnova.cnr.seniority'), t('lawnova.pdf.acquired_rate'), t('lawnova.pdf.legal_status')]"
);
content = content.replace(
  "cnr.eligible ? 'Retraitable' : 'Actif'",
  "cnr.eligible ? t('lawnova.pdf.retireable') : t('lawnova.pdf.active')"
);
content = content.replace(
  "'3. Simulation Paie (Base)'",
  "t('lawnova.pdf.paie_sim')"
);
content = content.replace(
  "['Salaire Base', 'IEP', 'Indemnités (Total)', 'Brut', 'IRG', 'Net']",
  "[t('lawnova.paie.base_salary'), t('monespace.iep'), t('lawnova.pdf.indemnities'), t('lawnova.pdf.brut'), 'IRG', t('lawnova.pdf.net')]"
);

fs.writeFileSync('src/pages/LawnovaSystem.tsx', content);
console.log('Fixed Lawnova');
