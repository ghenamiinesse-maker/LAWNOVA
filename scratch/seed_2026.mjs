import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

async function seed() {
  const db = await open({ filename: 'erp-dz.db', driver: sqlite3.Database });
  
  const texts = [
    {
      text_number: '79-24',
      publication_date: '2024-02-08',
      title_fr: 'Décret exécutif n° 79-24 - Frais de Mission',
      title_ar: 'المرسوم التنفيذي رقم 79-24 - مصاريف المهمات',
      summary_fr: 'Indemnités de mission (Repas, Hébergement)',
      summary_ar: 'التعويض عن مصاريف المهمات',
      source_url: 'https://www.joradp.dz/FTP/jo-arabe/2024/A2024011.pdf',
      impact_fields: JSON.stringify({
        rates: {
          'C1_10': { meal: 1000, hotel: 4000 },
          'C11_PLUS': { meal: 1500, hotel: 6000 },
          'SUP': { meal: 2000, hotel: 10000 }
        }
      }),
      category: 'Missions',
      module_id: 'Missions',
      is_important: 1,
      statut: 'Sari'
    },
    {
      text_number: 'INST-01-2026',
      publication_date: '2026-01-05',
      title_fr: 'Instruction n°01 du 05 janvier 2026',
      title_ar: 'تعليمة رقم 01 المؤرخة في 05 جانفي 2026',
      summary_fr: 'Modalités de liquidation des frais de mission 2026',
      summary_ar: 'كيفيات تصفية مصاريف المهمات',
      impact_fields: JSON.stringify({ integrated: false }),
      category: 'Missions',
      module_id: 'Missions',
      is_important: 1,
      statut: 'Sari'
    },
    {
      text_number: '23-149',
      publication_date: '2023-04-15',
      title_fr: 'Décret exécutif n° 23-149 - Nouvelle grille indiciaire',
      title_ar: 'المرسوم التنفيذي رقم 23-149 - الشبكة الاستدلالية الجديدة',
      impact_fields: JSON.stringify({ point_value: 45 }),
      category: 'Salaires',
      module_id: 'Salaires',
      is_important: 1,
      statut: 'Sari'
    },
    {
      text_number: '22-138',
      publication_date: '2022-03-31',
      title_fr: 'Décret exécutif n° 22-138 - Point indiciaire',
      title_ar: 'المرسوم التنفيذي رقم 22-138 - النقطة الاستدلالية',
      category: 'Salaires',
      module_id: 'Salaires',
      is_important: 1,
      statut: 'Sari'
    },
    {
      text_number: 'INST-IEP-2024',
      publication_date: '2024-01-01',
      title_fr: 'Instruction IEP Contractuels (1.4%)',
      title_ar: 'تعليمة الخبرة المهنية للمتعاقدين 1.4%',
      impact_fields: JSON.stringify({ rate: 0.014 }),
      category: 'Salaires',
      module_id: 'Salaires',
      is_important: 1,
      statut: 'Sari'
    }
  ];

  for (const t of texts) {
    await db.run(
      `INSERT OR REPLACE INTO legal_texts (text_number, publication_date, title_fr, title_ar, summary_fr, summary_ar, source_url, impact_fields, category, module_id, is_important, statut)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [t.text_number, t.publication_date, t.title_fr, t.title_ar, t.summary_fr || '', t.summary_ar || '', t.source_url || '', t.impact_fields || '{}', t.category, t.module_id, t.is_important, t.statut]
    );
  }
  
  console.log('Seeding completed successfully.');
  await db.close();
}

seed();
