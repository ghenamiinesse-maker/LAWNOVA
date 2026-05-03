import Database from 'better-sqlite3';

const db = new Database('erp-dz.db');

const texts = [
  {
    ref_decret: 'JO-11-2024',
    date_texte: '2024-01-18',
    title_fr: 'Frais de mission 2024 - Barème des frais pour agents publics',
    objet_ar: 'مرسوم تنفيذي رقم 24-011 المتعلق بتعويضات التنقل والإقامة للموظفين',
    source_url: 'https://www.joradp.dz/FTP/jo-arabe/2024/A2024011.pdf',
    module_id: 'Paye',
    statut: 'Sari',
    is_important: 1,
    impact_fields: JSON.stringify({
      hebergement_wilaya: 1500,
      hebergement_hors_wilaya: 2000,
      per_diem_journalier: 1000,
      frais_transport_km: 8,
      pages_reference: "23-24-25"
    })
  },
  {
    ref_decret: 'JO-03-2023',
    date_texte: '2023-01-15',
    title_fr: 'Grille indiciaire 2023 - Titulaires et Contractuels',
    objet_ar: 'الشبكة الاستدلالية للموظفين المرسمين والمتعاقدين',
    source_url: 'https://www.joradp.dz/FTP/jo-arabe/2023/A2023003.pdf',
    module_id: 'Paye',
    statut: 'Sari',
    is_important: 1,
    impact_fields: JSON.stringify({
      valeur_point_indice: 45,
      page_titulaires: 6,
      page_contractuels: 10,
      note: "Salaire de base = indice x valeur du point d'indice"
    })
  },
  {
    ref_decret: 'JO-53-2011',
    date_texte: '2011-10-02',
    title_fr: 'Grades et catégories de la fonction publique - Nomenclature officielle',
    objet_ar: 'تصنيف الرتب والفئات في الوظيفة العمومية الجزائرية',
    source_url: 'https://www.joradp.dz/FTP/jo-arabe/2011/A2011053.pdf',
    module_id: 'RH',
    statut: 'Sari',
    is_important: 0,
    impact_fields: JSON.stringify({
      categories: ["A","B","C","D","E"],
      note: "Alimenter le menu Grade dans le profil salarié"
    })
  },
  {
    ref_decret: 'Decret-85-23-Mars-1985',
    date_texte: '1985-03-23',
    title_fr: "Indemnité d'expérience professionnelle contractuels 1985",
    objet_ar: 'تعويض الخبرة المهنية للمتعاقدين — المرسوم رقم 85 المؤرخ في 23 مارس 1985',
    source_url: '',
    module_id: 'Paye',
    statut: 'Sari',
    is_important: 1,
    impact_fields: JSON.stringify({
      de_0_a_5_ans: "5%",
      de_6_a_10_ans: "8%",
      de_11_a_15_ans: "11%",
      de_16_ans_et_plus: "14%"
    })
  },
  {
    ref_decret: 'JO-32-2010',
    date_texte: '2010-05-23',
    title_fr: 'Indemnités de corps communs 2010',
    objet_ar: 'تعويضات الأسلاك المشتركة في الوظيفة العمومية',
    source_url: 'https://www.joradp.dz/FTP/jo-arabe/2010/A2010032.pdf',
    module_id: 'Paye',
    statut: 'Sari',
    is_important: 0,
    impact_fields: JSON.stringify({
      note: "Indemnités optionnelles activables par employé dans la fiche de paie",
      base_calcul: "salaire_brut ou salaire_base selon indemnité"
    })
  }
];

const check = db.prepare('SELECT id FROM legal_texts WHERE ref_decret = ?');
const insert = db.prepare('INSERT INTO legal_texts (ref_decret, date_texte, title_fr, objet_ar, source_url, module_id, statut, is_important, impact_fields) VALUES (@ref_decret, @date_texte, @title_fr, @objet_ar, @source_url, @module_id, @statut, @is_important, @impact_fields)');

db.transaction(() => {
  for (const t of texts) {
    const existing = check.get(t.ref_decret);
    if (!existing) {
       insert.run(t);
       console.log("Inserted: " + t.ref_decret);
    } else {
       console.log("Skipped: " + t.ref_decret + " (already exists)");
    }
  }
})();

console.log("Insertion complete.");
db.close();
