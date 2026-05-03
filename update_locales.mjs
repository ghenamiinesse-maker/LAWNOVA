import fs from 'fs';

const frPath = 'src/locales/fr.json';
const arPath = 'src/locales/ar.json';

const fr = JSON.parse(fs.readFileSync(frPath, 'utf8'));
const ar = JSON.parse(fs.readFileSync(arPath, 'utf8'));

// Updates to fr.json
fr.comptable.rendement.folio_901 = "901 - Fonctionnaires";
fr.comptable.rendement.folio_902 = "902 - Contractuels";
fr.comptable.rendement.folio_912tp = "912TP - Temps Partiel";
fr.comptable.rendement.t1_label = "T1 : Oct - Nov - Déc";
fr.comptable.rendement.t2_label = "T2 : Jan - Fév - Mar";
fr.comptable.rendement.t3_label = "T3 : Avr - Mai - Juin";
fr.comptable.rendement.t4_label = "T4 : Juil - Aoû - Sep";
fr.comptable.rendement.month = {
  oct: "Octobre", nov: "Novembre", dec: "Décembre",
  jan: "Janvier", feb: "Février", mar: "Mars",
  apr: "Avril", may: "Mai", jun: "Juin",
  jul: "Juillet", aug: "Août", sep: "Septembre"
};

fr.lawnova = {
  loading: "Chargement du prototype interactif...",
  title: "Système Interactif LAWNOVA",
  subtitle: "Référentiel Central 100% Légal Algérien (Paie, RH, Retraite, CNR)",
  export_pdf: "Exporter Fiche Système (PDF)",
  agent_file: "Fiche Agent Interactive",
  search_placeholder: "Chercher un agent (Nom, Matricule)...",
  folio: "Folio",
  tabs: {
    paie: "Moteur Paie Légal (Folios 901, 902, 912, IRG)",
    cnr: "Simulation Retraite (CNR)",
    docs: "Gestion Documentaire",
    jordap: "Veille JORDAP (LF 2022)"
  },
  paie: {
    title: "4 Tableaux Légaux de la Paie Algérienne",
    subtitle: "Moteur simulé en temps réel pour l'agent",
    t901: "Tableau 901 (Permanent)",
    indice: "Indice",
    point_val: "Point / Valeur",
    base_salary: "Salaire de Base",
    t902: "Tableau 902 (Contractuel Temps Plein)",
    base_1989: "Base 1989",
    iep: "IEP (1.4%)",
    total_brut: "Total Brut Simulé",
    t912: "Tableau 912-TP (Temps Partiel)",
    hours_worked: "Heures Travaillées",
    coef: "Coefficient",
    base_prorated: "Base Proratisée",
    calculated_104: "Calculée 104% (TP)",
    irg_2022: "IRG 2022 (Nouveau Barème)",
    abattement_cidta: "Abattement CIDTA",
    active_thresholds: "Actif (Seuils 1500-8000 DA)",
    taxable_base: "Base Imposable",
    irg_deduction: "Retenue IRG"
  },
  cnr: {
    title: "Caisse Nationale des Retraites",
    subtitle: "Calculs en temps réel des droits de",
    current_age: "Âge Actuel",
    seniority: "Ancienneté",
    cumulative_rate: "Taux Cumulé",
    decision: "Décision système légal Algérien",
    authorized: "Retraite Autorisée (Âge légal atteint)",
    not_reached: "Retraite Non Atteinte"
  },
  docs: {
    title: "Gestion Documentaire Numérique",
    subtitle: "Dossiers et pièces jointes (Archivage Légal)",
    download: "Télécharger",
    types: {
      contract: "Contrat",
      titularization: "Titularisation",
      payslip: "Fiche de Paie",
      legal_archive: "Archive Légal"
    },
    status: {
      updated: "Mise à jour post-essai",
      generated: "Généré dynamiquement",
      preparation: "Préparation archive"
    }
  },
  jordap: {
    title: "Veille Juridique (JORDAP)",
    subtitle: "Intégration directe des Décrets et Lois de Finances",
    point_update: "Mise à jour du Point Indiciaire (LF Décret 22-138)",
    point_desc_1: "Ce système a intégré l'augmentation historique du point indiciaire de l'Algérie :",
    point_desc_2: "Passage de 45 DA à 45 DA (avec des révisions de grille)",
    point_desc_3: ". Le moteur de calcul le supporte nativement pour l'agent",
    irg_2022: "Loi de Finances 2022 (IRG Révisé)",
    irg_desc: "Le moteur exécute les calculs de l'IRG en appliquant la formule INTX(10)×10 sur 4 paliers d'imposition stricts dictés par la loi algérienne, remplaçant l'ancien barème."
  },
  pdf: {
    title: "LAWNOVA ERP - FICHE SYSTEMIQUE",
    identity: "1. Identité et Contrat",
    cnr_summary: "2. Résumé Droits CNR",
    acquired_rate: "Taux Acquis",
    legal_status: "Statut Legal",
    retireable: "Retraitable",
    active: "Actif",
    paie_sim: "3. Simulation Paie (Base)",
    indemnities: "Indemnités (Total)",
    brut: "Brut",
    net: "Net"
  }
};

// Updates to ar.json
ar.comptable.rendement.folio_901 = "901 - الموظفون";
ar.comptable.rendement.folio_902 = "902 - المتعاقدون";
ar.comptable.rendement.folio_912tp = "912TP - دوام جزئي";
ar.comptable.rendement.t1_label = "ف1 : أكتوبر - نوفمبر - ديسمبر";
ar.comptable.rendement.t2_label = "ف2 : جانفي - فيفري - مارس";
ar.comptable.rendement.t3_label = "ف3 : أفريل - ماي - جوان";
ar.comptable.rendement.t4_label = "ف4 : جويلية - أوت - سبتمبر";
ar.comptable.rendement.month = {
  oct: "أكتوبر", nov: "نوفمبر", dec: "ديسمبر",
  jan: "جانفي", feb: "فيفري", mar: "مارس",
  apr: "أفريل", may: "ماي", jun: "جوان",
  jul: "جويلية", aug: "أوت", sep: "سبتمبر"
};

ar.lawnova = {
  loading: "تنزيل النموذج التفاعلي...",
  title: "نظام تفاعلي LAWNOVA",
  subtitle: "مرجع مركزي 100% قانوني جزائري (رواتب، موارد بشرية، تقاعد، CNR)",
  export_pdf: "تصدير بطاقة النظام (PDF)",
  agent_file: "ملف تفاعلي للعميل",
  search_placeholder: "ابحث عن عميل (الاسم، رقم التسجيل)...",
  folio: "باب",
  tabs: {
    paie: "محرك الرواتب (أبواب 901، 902، 912، IRG)",
    cnr: "محاكاة التقاعد (CNR)",
    docs: "إدارة الوثائق",
    jordap: "اليقظة JORDAP (قانون المالية 2022)"
  },
  paie: {
    title: "4 جداول قانونية للرواتب الجزائرية",
    subtitle: "محرك يحاكي في الوقت الحقيقي للموظف",
    t901: "جدول 901 (دائم)",
    indice: "الرقم الاستدلالي",
    point_val: "قيمة النقطة",
    base_salary: "الراتب الأساسي",
    t902: "جدول 902 (متعاقد بدوام كامل)",
    base_1989: "أساس 1989",
    iep: "IEP (1.4%)",
    total_brut: "إجمالي الخام المحاكى",
    t912: "جدول 912-TP (دوام جزئي)",
    hours_worked: "ساعات العمل",
    coef: "المعامل",
    base_prorated: "الأساس بالتناسب",
    calculated_104: "محسوبة 104% (دوام جزئي)",
    irg_2022: "IRG 2022 (السلم الجديد)",
    abattement_cidta: "تخفيض CIDTA",
    active_thresholds: "نشط (عتبات 1500-8000 دج)",
    taxable_base: "الأساس الخاضع للضريبة",
    irg_deduction: "اقتطاع IRG"
  },
  cnr: {
    title: "الصندوق الوطني للتقاعد",
    subtitle: "حسابات في الوقت الفعلي لحقوق",
    current_age: "العمر الحالي",
    seniority: "الأقدمية",
    cumulative_rate: "المعدل التراكمي",
    decision: "قرار النظام القانوني الجزائري",
    authorized: "تقاعد مرخص (الوصول للسن القانوني)",
    not_reached: "التقاعد لم يتحقق بعد"
  },
  docs: {
    title: "إدارة الوثائق الرقمية",
    subtitle: "الملفات والمرفقات (أرشيف قانوني)",
    download: "تنزيل",
    types: {
      contract: "عقد",
      titularization: "ترسيم",
      payslip: "كشف راتب",
      legal_archive: "أرشيف قانوني"
    },
    status: {
      updated: "تحديث ما بعد التجربة",
      generated: "يتم توليده ديناميكيًا",
      preparation: "تجهيز الأرشيف"
    }
  },
  jordap: {
    title: "اليقظة القانونية (JORDAP)",
    subtitle: "دمج مباشر للمراسيم وقوانين المالية",
    point_update: "تحديث الرقم الاستدلالي (مرسوم 22-138)",
    point_desc_1: "هذا النظام يدمج الزيادة التاريخية للرقم الاستدلالي بالجزائر:",
    point_desc_2: "الانتقال من 45 دج إلى 45 دج (مع مراجعة الشبكات)",
    point_desc_3: ". يدعمه المحرك تلقائيا للموظف",
    irg_2022: "قانون المالية 2022 (IRG مُراجع)",
    irg_desc: "يقوم المحرك بتنفيذ حسابات IRG عن طريق تطبيق الصيغة INTX (10) × 10 على 4 مستويات للضرائب الصارمة التي يفرضها القانون الجزائري، لتحل محل السلم القديم."
  },
  pdf: {
    title: "LAWNOVA ERP - ورقة النظام",
    identity: "1. الهوية والعقد",
    cnr_summary: "2. ملخص حقوق CNR",
    acquired_rate: "المعدل المكتسب",
    legal_status: "الوضع القانوني",
    retireable: "متقاعد",
    active: "نشط",
    paie_sim: "3. محاكاة الرواتب (الأساس)",
    indemnities: "التعويضات (المجموع)",
    brut: "الخام",
    net: "الصافي"
  }
};

fs.writeFileSync(frPath, JSON.stringify(fr, null, 2));
fs.writeFileSync(arPath, JSON.stringify(ar, null, 2));
console.log('updated locales');
