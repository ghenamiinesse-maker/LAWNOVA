/**
 * Migration script: Créer et alimenter la table legal_texts dans SQLite
 * Exécuter avec: node tmp/migrate_legal.cjs
 */
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database.sqlite');
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) { console.error('Impossible d\'ouvrir la BDD:', err.message); process.exit(1); }
  console.log('✅ Connecté à la base de données:', DB_PATH);
});

db.serialize(() => {
  // 1. Créer la table si elle n'existe pas
  db.run(`CREATE TABLE IF NOT EXISTS legal_texts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ref_decret TEXT UNIQUE,
    date_texte DATE,
    objet TEXT,
    objet_ar TEXT,
    contenu_ar TEXT,
    source_url TEXT,
    impact_fields TEXT,
    module_id TEXT,
    statut TEXT DEFAULT 'Sari',
    is_important INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) console.error('Erreur création table:', err.message);
    else console.log('✅ Table legal_texts créée ou déjà existante');
  });

  // 2. Insérer les textes
  const texts = [
    {
      ref: 'المرسوم التنفيذي 79-24',
      date: '2024-02-08',
      objet: 'Frais de Mission - التعويض عن مصاريف التنقل',
      objet_ar: 'المرسوم التنفيذي رقم 79-24 - مصاريف المهمات',
      contenu: 'يحدد مبلغ المنح التعويضية عن المصاريف التي ينفقها الموظفون والأعوان خلال قيامهم بمهمات عبر التراب الوطني وشروط منحها',
      url: 'https://www.joradp.dz/FTP/jo-arabe/2024/A2024011.pdf',
      impact: 'montant indemnité transport, montant indemnité hébergement, catégories d\'agents',
      module: 'Missions',
      important: 1
    },
    {
      ref: 'قانون المالية 2023',
      date: '2023-01-01',
      objet: 'Calcul de la Paie - النقطة الاستدلالية',
      objet_ar: 'قانون المالية 2023 - تحديث النقطة الاستدلالية',
      contenu: 'يتضمن تحديث النقطة الاستدلالية لمرتبات الموظفين وسلم الأجور المعمول به - القيمة الحالية: 45 دج للنقطة',
      url: 'https://www.joradp.dz/FTP/jo-arabe/2023/A2023003.pdf',
      impact: 'valeur du point indiciaire (45 DA), barème des salaires, indemnités',
      module: 'Salaires',
      important: 1
    },
    {
      ref: 'المرسوم 08-04',
      date: '2008-01-20',
      objet: 'Grades et Catégories - الشبكة الاستدلالية',
      objet_ar: 'المرسوم الرئاسي 08-04 - تصنيف الموظفين',
      contenu: 'يتضمن الشبكة الاستدلالية للمرتبات والتصنيف الوظيفي للموظفين — الرتب والدرجات والأسلاك الوظيفية',
      url: 'https://www.joradp.dz/FTP/jo-arabe/2008/A2008003.pdf',
      impact: 'grade, category, échelon, indice_minimal',
      module: 'Statut',
      important: 0
    },
    {
      ref: 'الأمر 06-03',
      date: '2006-07-15',
      objet: 'Statut Général de la Fonction Publique - النظام الأساسي العام',
      objet_ar: 'الأمر 06-03 - النظام الأساسي العام للوظيف العمومي',
      contenu: 'يحدد الحقوق والواجبات الأساسية للموظفين العموميين وكيفية تنظيم المسار المهني والترقية والتقاعد',
      url: 'https://www.joradp.dz/FTP/jo-arabe/2006/A2006052.pdf',
      impact: 'droits aux congés, droits à la retraite, obligations, sanctions',
      module: 'Statut',
      important: 1
    },
    {
      ref: 'قانون 53-2011 (المرسوم 11-334)',
      date: '2011-09-29',
      objet: 'Statut des Ouvriers et Agents de Service',
      objet_ar: 'المرسوم التنفيذي 11-334 - النظام الأساسي لعمال الجماعات المحلية',
      contenu: 'يحدد الحقوق والواجبات والمسار المهني لموظفي ومستخدمي الجماعات الإقليمية (البلديات والولايات)',
      url: 'https://www.joradp.dz/FTP/jo-arabe/2011/A2011053.pdf',
      impact: 'contract_type, grade, échelon, droits aux congés, retraite',
      module: 'Statut',
      important: 0
    },
    {
      ref: 'IEP - تعويض الخبرة 1.4%',
      date: '2024-01-01',
      objet: 'Indemnité d\'Expérience Professionnelle (IEP) - 1.4%',
      objet_ar: 'تعويض الخبرة المهنية للمتعاقدين = أقدمية × 1.4%',
      contenu: 'يحدد نسبة تعويض الخبرة المهنية = عدد سنوات الأقدمية × 1.4% من الأجر الأساسي، يُمنح شهريًا',
      url: 'https://www.joradp.dz/HAR/Index.htm',
      impact: 'IEP = years_of_service × 1.4% × salaire_de_base',
      module: 'Salaires',
      important: 1
    },
    {
      ref: 'الضريبة على الدخل - IRG 2022',
      date: '2022-01-01',
      objet: 'Barème IRG 2022 - قانون الضرائب المباشرة المادة 104',
      objet_ar: 'الجدول الضريبي التصاعدي - IRG على المرتبات',
      contenu: 'الجدول الضريبي التصاعدي المعمول به: 0-20000 دج (0%)، 20001-40000 دج (20%)، أكثر من 40000 دج (26%) مع تخفيض 40% لعمال الجنوب',
      url: 'https://www.mfdgi.gov.dz/fr/particuliers/irg-traitements-et-salaires',
      impact: 'Barème IRG, abattements spéciaux, retenue à la source',
      module: 'Fiscalité',
      important: 1
    },
    {
      ref: 'اشتراكات CNAS - الضمان الاجتماعي',
      date: '2015-01-01',
      objet: 'Taux de Cotisations CNAS (9%/26%) - الضمان الاجتماعي',
      objet_ar: 'نسب اشتراكات الضمان الاجتماعي: العامل 9% + صاحب العمل 26%',
      contenu: 'يحدد نسب الاشتراكات الإلزامية للضمان الاجتماعي: اقتطاع من العامل 9% + مساهمة صاحب العمل 26% من الأجر الأساسي الخاضع',
      url: 'https://www.joradp.dz/FTP/JO-ARABE/2015/A2015049.pdf',
      impact: 'Retenue CNAS salarié 9%, charges patronales 26%, plafond de cotisation',
      module: 'Sécurité Sociale',
      important: 1
    }
  ];

  const stmt = db.prepare(`INSERT OR IGNORE INTO legal_texts 
    (ref_decret, date_texte, objet, objet_ar, contenu_ar, source_url, impact_fields, module_id, is_important)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  texts.forEach((t, i) => {
    stmt.run([t.ref, t.date, t.objet, t.objet_ar, t.contenu, t.url, t.impact, t.module, t.important], (err) => {
      if (err) console.error(`Erreur texte ${i+1}:`, err.message);
      else console.log(`✅ Texte inséré: ${t.ref}`);
    });
  });

  stmt.finalize();

  db.get('SELECT COUNT(*) as total FROM legal_texts', (err, row) => {
    if (err) console.error(err);
    else console.log(`\n🎉 Total textes dans la base: ${row.total}`);
    db.close();
  });
});
