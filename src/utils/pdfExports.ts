import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { INDEMNITES_LABELS } from './constants.paie';

const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const formatNumber = (n: number) => Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const fmt = (n: number) => formatNumber(n) + ' DA';
const fmtCompta = (n: number) => n < 0 ? `(${formatNumber(n)} DA)` : `${formatNumber(n)} DA`;

function addHeaderBlock(doc: jsPDF, title: string, subtitle?: string) {
  // Green header bar
  doc.setFillColor(0, 128, 64);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE', 105, 12, { align: 'center' });
  doc.setFontSize(11);
  doc.text('INSTITUTION ET ADMINISTRATION PUBLIQUE', 105, 18, { align: 'center' });
  doc.setFontSize(9);
  doc.text('ERP-DZ — Système de Gestion Intégrée des Ressources Humaines', 105, 24, { align: 'center' });
  // Title block
  doc.setFillColor(240, 248, 240);
  doc.rect(0, 28, 210, 14, 'F');
  doc.setTextColor(0, 100, 50);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 105, 37, { align: 'center' });
  if (subtitle) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(subtitle, 105, 43, { align: 'center' });
  }
  doc.setTextColor(0, 0, 0);
}

function addFooter(doc: jsPDF, pageNum: number) {
  const totalPages = (doc as any).internal.getNumberOfPages();
  doc.setFontSize(8);
  doc.setTextColor(130, 130, 130);
  doc.setDrawColor(0, 128, 64);
  doc.setLineWidth(0.3);
  doc.line(10, 287, 200, 287);
  doc.text(`Document généré par LAWNOVA — ${new Date().toLocaleDateString('fr-DZ')}`, 14, 292);
  doc.text(`Page ${pageNum} / ${totalPages}`, 196, 292, { align: 'right' });
}

// ─── 1. BULLETIN DE PAIE INDIVIDUEL ──────────────────────────────────────────
export function generatePayslipPDF(payroll: any, employee: any, orgName = 'Administration Publique') {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const month = MONTHS_FR[(payroll.month || 1) - 1];
  const year = payroll.year || new Date().getFullYear();

  addHeaderBlock(doc, 'BULLETIN DE PAIE', `${month} ${year} — ${orgName}`);

  let y = 50;

  // Cadre info employé
  doc.setDrawColor(0, 128, 64);
  doc.setLineWidth(0.5);
  doc.roundedRect(10, y, 190, 38, 3, 3, 'S');
  doc.setFillColor(245, 250, 245);
  doc.roundedRect(10, y, 190, 38, 3, 3, 'F');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 100, 50);
  doc.text('INFORMATIONS EMPLOYÉ', 14, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 30, 30);

  const infoLeft = [
    [`Matricule :`, employee.matricule || ''],
    [`Nom & Prénom :`, `${(employee.last_name || '').toUpperCase()} ${employee.first_name || ''}`],
    [`Grade :`, employee.grade || ''],
    [`Catégorie / Échelon :`, `${employee.category || ''} / ${employee.echelon || ''}`],
  ];
  const infoRight = [
    [`Service :`, employee.service || ''],
    [`Folio :`, payroll.folio || '901'],
    [`Type contrat :`, employee.contract_type || 'Titulaire'],
    [`Ancienneté :`, `${employee.years_of_service || 0} ans`],
  ];

  infoLeft.forEach(([label, value], i) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 14, y + 15 + i * 6);
    doc.setFont('helvetica', 'normal');
    doc.text(value, 55, y + 15 + i * 6);
  });
  infoRight.forEach(([label, value], i) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 112, y + 15 + i * 6);
    doc.setFont('helvetica', 'normal');
    doc.text(value, 145, y + 15 + i * 6);
  });

  y += 42;

  // Tableau Gains
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 100, 50);
  doc.text('GAINS', 14, y + 6);

  // Gains dynamiques (SB, IEP, Indemnités)
  const gainsRows: (string | number)[][] = [];
  if (payroll.sb > 0) gainsRows.push(['Salaire de Base (SB)', fmt(payroll.sb)]);
  if (payroll.iep > 0) gainsRows.push(['IEP (Expérience)', fmt(payroll.iep)]);

  // 1. Indemnités réglementaires (depuis indemnities_json)
  let baseIndem: any = {};
  try { baseIndem = JSON.parse(payroll.indemnities_json || '{}'); } catch {}
  Object.entries(baseIndem).forEach(([code, value]) => {
    if (Number(value) > 0) {
      const label = INDEMNITES_LABELS[code]?.fr || code;
      gainsRows.push([label, fmt(Number(value))]);
    }
  });

  // 2. Indemnités personnalisées (pour compatibilité)
  let customDetail: any[] = [];
  try { 
    customDetail = JSON.parse(payroll.custom_indemnities_detail || '[]'); 
  } catch {}
  
  customDetail.forEach((ci: any) => {
    if (ci.amount > 0) {
      const label = ci.rate ? `${ci.name} (${ci.rate})` : ci.name;
      gainsRows.push([label, fmt(ci.amount)]);
    }
  });

  if (payroll.family_allowance > 0) gainsRows.push([`Allocations Familiales (${employee.children_count || 0} enfants × 300 DA)`, fmt(payroll.family_allowance)]);
  if (payroll.single_salary_allowance > 0) gainsRows.push(['Indemnité de Salaire Unique (ISU)', fmt(payroll.single_salary_allowance)]);

  autoTable(doc, {
    startY: y + 8,
    head: [['Désignation', 'Montant']],
    body: gainsRows,
    foot: [['TOTAL BRUT (GAINS)', fmt(payroll.gross_salary)]],
    theme: 'striped',
    headStyles: { fillColor: [10, 92, 69], textColor: 255, fontStyle: 'bold', halign: 'center' },
    footStyles: { fillColor: [10, 92, 69], textColor: 255, fontStyle: 'bold' },
    columnStyles: { 1: { halign: 'right', cellWidth: 40, textColor: [10, 92, 69], fontStyle: 'bold' } },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    margin: { left: 10, right: 10 },
  });

  y = (doc as any).lastAutoTable.finalY + 5;

  // Tableau Déductions
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(180, 0, 0);
  doc.text('DÉDUCTIONS', 14, y + 6);

  const deducRows: (string | number)[][] = [
    ['CNAS Salarié (9%)', fmt(payroll.cnas)],
    [`IRG (barème progressif)`, fmt(payroll.irg)],
  ];
  if (payroll.mutuelle_ded > 0) deducRows.push(['Mutuelle', fmt(payroll.mutuelle_ded)]);
  if (payroll.social_ded > 0) deducRows.push(['Services Sociaux', fmt(payroll.social_ded)]);
  if (payroll.absences_deduction > 0) deducRows.push([`Absences injustifiées (${payroll.absence_days || 0} j)`, fmt(payroll.absences_deduction)]);
  if (payroll.late_deduction > 0) deducRows.push([`Retards (${Math.round((payroll.late_minutes || 0) / 60)}h)`, fmt(payroll.late_deduction)]);

  const totalDeductions = (payroll.cnas || 0) + (payroll.irg || 0) + (payroll.mutuelle_ded || 0) + (payroll.social_ded || 0) + (payroll.absences_deduction || 0) + (payroll.late_deduction || 0);

  autoTable(doc, {
    startY: y + 8,
    head: [['Désignation ', 'Retenues']],
    body: deducRows,
    foot: [['TOTAL DÉDUCTIONS (RETENUES)', fmt(totalDeductions)]],
    theme: 'striped',
    headStyles: { fillColor: [180, 0, 0], textColor: 255, fontStyle: 'bold', halign: 'center' },
    footStyles: { fillColor: [180, 0, 0], textColor: 255, fontStyle: 'bold' },
    columnStyles: { 1: { halign: 'right', cellWidth: 40, textColor: [180, 0, 0], fontStyle: 'bold' } },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    margin: { left: 10, right: 10 },
  });

  y = (doc as any).lastAutoTable.finalY + 4;
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.setFont('helvetica', 'italic');
  doc.text(`Formule : ${fmt(payroll.gross_salary)} (Gains) - ${fmt(totalDeductions)} (Déductions) = ${fmt(payroll.net_salary)}`, 105, y, { align: 'center' });
  y += 6;

  y = (doc as any).lastAutoTable.finalY + 8;

  // NET À PAYER — grande bannière (Bleu Nuit / Noir)
  doc.setFillColor(15, 23, 42); // slate-900 logic
  doc.roundedRect(10, y, 190, 20, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('NET À PAYER (الصافي للدفع) :', 18, y + 12);
  doc.setFontSize(20);
  doc.text(fmt(payroll.net_salary), 194, y + 12, { align: 'right' });

  y += 24;
  
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.setFont('helvetica', 'normal');
  doc.text(`Cotisation patronale CNAS (25%) : ${fmt((payroll.gross_salary || 0) * 0.25)}`, 14, y);
  y += 10;

  // Banque
  if (employee.ccp_number || employee.iban_bank) {
    doc.setFontSize(8);
    doc.setTextColor(70, 70, 70);
    doc.setFont('helvetica', 'bold');
    doc.text('Mode de paiement :', 14, y + 5);
    doc.setFont('helvetica', 'normal');
    if (employee.ccp_number) doc.text(`CCP : ${employee.ccp_number}`, 14, y + 10);
    if (employee.bank_name) doc.text(`Banque : ${employee.bank_name}  —  IBAN : ${employee.iban_bank || ''}`, 14, y + 15);
    y += 20;
  }

  // Signature
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(10, y + 5, 200, y + 5);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(50, 50, 50);
  doc.text('Signature et Cachet de l\'Ordonnateur', 105, y + 12, { align: 'center' });
  doc.text('L\'Employé', 170, y + 12, { align: 'center' });
  doc.text('Le Comptable', 40, y + 12, { align: 'center' });
  doc.line(20, y + 32, 70, y + 32);
  doc.line(85, y + 32, 125, y + 32);
  doc.line(145, y + 32, 190, y + 32);

  addFooter(doc, 1);
  doc.save(`Bulletin_${employee.matricule}_${month}_${year}.pdf`);
}

// ─── 2. ÉTAT DE PAIE GLOBAL ───────────────────────────────────────────────────
export function generatePayrollStatePDF(payrollList: any[], month: number, year: number, folio: string) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const monthName = MONTHS_FR[month - 1];

  addHeaderBlock(doc, `ÉTAT DE PAIE — FOLIO ${folio}`, `Mois de ${monthName} ${year}`);

  const rows = payrollList.map((p) => [
    p.matricule,
    `${(p.last_name || '').toUpperCase()} ${p.first_name || ''}`,
    p.service || '',
    `${p.category || ''}/${p.echelon || ''}`,
    fmtCompta(p.sb),
    fmtCompta(p.gross_salary),
    fmtCompta(-(p.cnas || 0)),
    fmtCompta(-(p.irg || 0)),
    fmtCompta(-(p.absences_deduction || 0)),
    fmtCompta(p.net_salary),
  ]);

  const totals = payrollList.reduce((acc, p) => ({
    gross: acc.gross + (p.gross_salary || 0),
    cnas: acc.cnas + (p.cnas || 0),
    irg: acc.irg + (p.irg || 0),
    abs: acc.abs + (p.absences_deduction || 0),
    net: acc.net + (p.net_salary || 0),
  }), { gross: 0, cnas: 0, irg: 0, abs: 0, net: 0 });

  autoTable(doc, {
    startY: 52,
    head: [['Matricule', 'Nom & Prénom', 'Service', 'Cat/Ech', 'Salaire Base', 'Brut', 'CNAS (9%)', 'IRG', 'Abs.', 'NET À PAYER']],
    body: rows,
    foot: [['', `TOTAL (${payrollList.length} agents)`, '', '', '', fmtCompta(totals.gross), fmtCompta(-totals.cnas), fmtCompta(-totals.irg), fmtCompta(-totals.abs), fmtCompta(totals.net)]],
    theme: 'grid',
    headStyles: { fillColor: [0, 100, 50], textColor: 255, fontStyle: 'bold', fontSize: 8, halign: 'center' },
    footStyles: { fillColor: [0, 60, 30], textColor: 255, fontStyle: 'bold', fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 18 },
      1: { cellWidth: 42 },
      2: { cellWidth: 28 },
      3: { cellWidth: 14 },
      4: { halign: 'right', cellWidth: 22 },
      5: { halign: 'right', cellWidth: 22 },
      6: { halign: 'right', cellWidth: 20 },
      7: { halign: 'right', cellWidth: 20 },
      8: { halign: 'right', cellWidth: 18 },
      9: { halign: 'right', cellWidth: 25, fontStyle: 'bold' },
    },
    styles: { fontSize: 7.5, cellPadding: 2 },
    margin: { left: 10, right: 10 },
  });

  addFooter(doc, 1);
  doc.save(`Etat_Paie_Folio${folio}_${monthName}_${year}.pdf`);
}

// ─── 3. MANDAT DE PAIEMENT ────────────────────────────────────────────────────
export function generateMandatPDF(payrollList: any[], month: number, year: number, folio: string) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const monthName = MONTHS_FR[month - 1];

  addHeaderBlock(doc, 'حوالة الدفع — MANDAT DE PAIEMENT', `${monthName} ${year} — Folio ${folio}`);

  let y = 50;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Mandat N° : ___________`, 14, y);
  doc.text(`Date émission : ${new Date().toLocaleDateString('fr-DZ')}`, 120, y);
  y += 8;
  doc.text(`Service ordonnateur : Administration — Folio ${folio}`, 14, y);
  y += 12;

  const totalNet = payrollList.reduce((s, p) => s + (p.net_salary || 0), 0);
  const totalBrut = payrollList.reduce((s, p) => s + (p.gross_salary || 0), 0);
  const totalCNAS = payrollList.reduce((s, p) => s + (p.cnas || 0), 0);
  const totalIRG = payrollList.reduce((s, p) => s + (p.irg || 0), 0);

  autoTable(doc, {
    startY: y,
    head: [['Article Budgétaire', 'Désignation', 'Montant']],
    body: [
      ['6111', `Salaires bruts — ${payrollList.length} agents — ${monthName} ${year}`, fmt(totalBrut)],
      ['6312', `Cotisations CNAS employeur (25%) — ${monthName} ${year}`, fmt(payrollList.reduce((s, p) => s + (p.employer_cnas || 0), 0))],
      ['4431', `CNAS salarié (9%) — à reverser`, fmt(totalCNAS)],
      ['4441', `IRG — à reverser à la DGI`, fmt(totalIRG)],
      ['5112', `Net à verser aux agents`, fmt(totalNet)],
    ],
    foot: [['', 'TOTAL MANDAT', fmt(totalBrut + payrollList.reduce((s, p) => s + (p.employer_cnas || 0), 0))]],
    theme: 'grid',
    headStyles: { fillColor: [0, 100, 50], textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [0, 60, 30], textColor: 255, fontStyle: 'bold' },
    columnStyles: { 2: { halign: 'right', fontStyle: 'bold' } },
    styles: { fontSize: 9 },
    margin: { left: 10, right: 10 },
  });

  y = (doc as any).lastAutoTable.finalY + 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('L\'Ordonnateur', 30, y, { align: 'center' });
  doc.text('Le Comptable Public', 105, y, { align: 'center' });
  doc.text('Le Contrôleur Financier', 175, y, { align: 'center' });
  doc.line(10, y + 25, 55, y + 25);
  doc.line(80, y + 25, 130, y + 25);
  doc.line(150, y + 25, 200, y + 25);

  addFooter(doc, 1);
  doc.save(`Mandat_${folio}_${monthName}_${year}.pdf`);
}

// ─── 4. DÉCLARATION CNAS ─────────────────────────────────────────────────────
export function generateCNASPDF(payrollList: any[], month: number, year: number) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const monthName = MONTHS_FR[month - 1];

  addHeaderBlock(doc, 'DÉCLARATION DES COTISATIONS CNAS', `${monthName} ${year}`);

  const rows = payrollList.map((p, i) => [
    String(i + 1).padStart(3, '0'),
    p.matricule,
    `${(p.last_name || '').toUpperCase()} ${p.first_name || ''}`,
    fmt(p.gross_salary),
    fmt(p.cnas),
    fmt(p.employer_cnas || p.gross_salary * 0.25),
    fmt((p.cnas || 0) + (p.employer_cnas || p.gross_salary * 0.25)),
  ]);

  const totals = payrollList.reduce((acc, p) => ({
    gross: acc.gross + (p.gross_salary || 0),
    salaried: acc.salaried + (p.cnas || 0),
    employer: acc.employer + (p.employer_cnas || p.gross_salary * 0.25),
  }), { gross: 0, salaried: 0, employer: 0 });

  autoTable(doc, {
    startY: 52,
    head: [['N°', 'Matricule', 'Nom & Prénom', 'Salaire Brut', 'Cotis. Salarié (9%)', 'Cotis. Patronale (25%)', 'Total Cotisations']],
    body: rows,
    foot: [['', '', `TOTAUX (${payrollList.length} agents)`, fmt(totals.gross), fmt(totals.salaried), fmt(totals.employer), fmt(totals.salaried + totals.employer)]],
    theme: 'grid',
    headStyles: { fillColor: [0, 100, 180], textColor: 255, fontStyle: 'bold', fontSize: 8 },
    footStyles: { fillColor: [0, 60, 120], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right', fontStyle: 'bold' }
    },
    styles: { fontSize: 8, cellPadding: 2 },
    margin: { left: 10, right: 10 },
  });

  addFooter(doc, 1);
  doc.save(`Declaration_CNAS_${monthName}_${year}.pdf`);
}

// ─── 5. ÉTAT VIREMENT CCP/BANQUE ─────────────────────────────────────────────
export function generateVirementPDF(payrollList: any[], month: number, year: number, type: 'CCP' | 'Banque' = 'CCP') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const monthName = MONTHS_FR[month - 1];

  addHeaderBlock(doc, `ÉTAT DE VIREMENT — ${type}`, `${monthName} ${year}`);

  const filtered = payrollList.filter((p) => type === 'CCP' ? p.ccp_number : p.iban_bank);

  const rows = filtered.map((p, i) => [
    String(i + 1).padStart(3, '0'),
    p.matricule,
    `${(p.last_name || '').toUpperCase()} ${p.first_name || ''}`,
    type === 'CCP' ? (p.ccp_number || p.iban_ccp || '—') : (p.iban_bank || '—'),
    p.bank_name || '—',
    fmt(p.net_salary),
  ]);

  const total = filtered.reduce((s, p) => s + (p.net_salary || 0), 0);

  autoTable(doc, {
    startY: 52,
    head: [['N°', 'Matricule', 'Nom & Prénom', `N° ${type}`, 'Banque / CCP', 'Montant NET']],
    body: rows,
    foot: [['', '', `TOTAL — ${filtered.length} bénéficiaires`, '', '', fmt(total)]],
    theme: 'grid',
    headStyles: { fillColor: [60, 60, 150], textColor: 255, fontStyle: 'bold', fontSize: 8 },
    footStyles: { fillColor: [30, 30, 100], textColor: 255, fontStyle: 'bold', fontSize: 9 },
    columnStyles: { 5: { halign: 'right', fontStyle: 'bold' } },
    styles: { fontSize: 8, cellPadding: 2 },
    margin: { left: 10, right: 10 },
  });

  addFooter(doc, 1);
  doc.save(`Etat_Virement_${type}_${monthName}_${year}.pdf`);
}

// ─── 6. ÉTAT DE RENDEMENT TRIMESTRIEL ────────────────────────────────────────
export function generateRendementPDF(data: any[], trimester: number, year: number, folio: string) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + ' DA';
  
  const trimLabel = trimester === 1 ? '1er Trimestre (Oct/Nov/Déc)' : 
                    trimester === 2 ? '2ème Trimestre (Jan/Fév/Mar)' :
                    trimester === 3 ? '3ème Trimestre (Avr/Mai/Juin)' :
                    '4ème Trimestre (Juil/Août/Sep)';
  
  // Custom header with Arabic
  doc.setFillColor(0, 100, 50);
  doc.rect(0, 0, 297, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('الجمهورية الجزائرية الديمقراطية الشعبية', 148.5, 10, { align: 'center' });
  doc.setFontSize(10);
  doc.text('ولاية النعامة - دائرة العين الصفراء - بلدية العين الصفراء', 148.5, 18, { align: 'center' });

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`الكشف الإجمالي لتسديد المردودية للمستخدمين — Folio ${folio}`, 148.5, 35, { align: 'center' });
  doc.setFontSize(12);
  doc.text(`${trimLabel} ${year}`, 148.5, 42, { align: 'center' });

  const rows = data.map((r: any, i: number) => [
    i + 1,
    r.matricule,
    `${(r.last_name || '').toUpperCase()} ${r.first_name || ''}`,
    r.grade || '—',
    `${r.category || '—'}/${r.echelon || '—'}`,
    fmt(r.montant_mensuel),
    fmt(r.valeur_jour),
    `${r.absences_mois1 || 0} + ${r.absences_mois2 || 0} + ${r.absences_mois3 || 0} = ${r.total_absences}`,
    r.jours_payes,
    fmt(r.brut_rendement),
    fmt(r.cnas),
    fmt(r.irg),
    fmt(r.net_rendement)
  ]);

  const totals = data.reduce((acc: any, r: any) => ({
    brut: acc.brut + (r.brut_rendement || 0),
    cnas: acc.cnas + (r.cnas || 0),
    irg: acc.irg + (r.irg || 0),
    net: acc.net + (r.net_rendement || 0),
  }), { brut: 0, cnas: 0, irg: 0, net: 0 });

  autoTable(doc, {
    startY: 50,
    head: [[
      'N°', 'Matricule', 'Nom & Prénom', 'Grade', 'Cat/Ech', 'M. Mensuel', 'Val. Jour', 'Absences', 'J. Payés', 'Brut', 'CNAS (9%)', 'IRG', 'NET'
    ]],
    body: rows,
    foot: [[
      '', '', 'TOTAL GÉNÉRAL', '', '', '', '', '', '', fmt(totals.brut), fmt(totals.cnas), fmt(totals.irg), fmt(totals.net)
    ]],
    theme: 'grid',
    headStyles: { fillColor: [0, 80, 40], textColor: 255, fontStyle: 'bold', fontSize: 7, halign: 'center' },
    footStyles: { fillColor: [0, 50, 20], textColor: 255, fontStyle: 'bold', fontSize: 7 },
    styles: { fontSize: 6.5, cellPadding: 1.5 },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 15 },
      2: { cellWidth: 35 },
      7: { cellWidth: 30, halign: 'center' },
      12: { fontStyle: 'bold', halign: 'right' }
    },
    margin: { left: 5, right: 5 }
  });

  // @ts-ignore
  addFooter(doc, 1);
  doc.save(`Rendement_T${trimester}_${year}_Folio${folio}.pdf`);
}

// ─── 7. DOSSIER DE RETRAITE CNR ──────────────────────────────────────────────
export function generateRetraitePDF(data: any) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  
  addHeaderBlock(doc, 'DOSSIER DE RETRAITE CNR', 'Caisse Nationale des Retraites');
  
  let y = 50;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 80, 40);
  doc.text('I. INFORMATIONS DE L\'AGENT', 15, y);
  doc.setDrawColor(0, 128, 64);
  doc.line(15, y + 2, 80, y + 2);
  y += 10;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 30, 30);
  
  doc.text(`Nom & Prénom : ${(data.last_name || '').toUpperCase()} ${data.first_name || ''}`, 20, y);
  doc.text(`Matricule : ${data.matricule}`, 120, y);
  y += 8;
  doc.text(`Date de naissance : ${new Date(data.birth_date).toLocaleDateString()}`, 20, y);
  doc.text(`Sexe : ${data.gender}`, 120, y);
  y += 8;
  doc.text(`Date de recrutement : ${new Date(data.recruitment_date).toLocaleDateString()}`, 20, y);
  doc.text(`Type de poste : ${data.job_type || 'Poste normal'}`, 120, y);
  y += 15;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 80, 40);
  doc.text('II. SIMULATION DES DROITS RÉGLEMENTAIRES', 15, y);
  doc.line(15, y + 2, 110, y + 2);
  y += 10;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 30, 30);

  doc.text(`Âge Actuel : ${data.age} ans`, 20, y);
  doc.text(`Années de Service Actuelles : ${data.seniority} ans`, 120, y);
  y += 8;
  doc.text(`Âge Légal de Retraite : ${data.legalAge} ans`, 20, y);
  doc.text(`Éligibilité Retraite Anticipée : ${data.seniority >= 32 ? 'OUI (32+ ans de service)' : 'NON'}`, 120, y);
  y += 8;
  doc.text(`Délai restant : ${data.remYears} an(s), ${data.remMonths} mois et ${data.remDays} jour(s)`, 20, y);
  y += 15;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 20, 100);
  doc.setFillColor(240, 248, 255);
  doc.rect(15, y, 180, 25, 'F');
  
  doc.text(`Taux de Pension Évalué : ${data.taux.toFixed(2)} %`, 20, y + 10);
  doc.text(`Montant Mensuel de Pension Estimé : ${fmt(data.pensionAmount)}`, 20, y + 18);
  
  y += 40;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 80, 40);
  doc.text('III. PIÈCES CONSTITUTIVES DU DOSSIER CNR', 15, y);
  doc.line(15, y + 2, 105, y + 2);
  y += 10;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 30, 30);

  const docs = [
    'Acte de naissance (12S)',
    'Carte nationale d\'identité biométrique (copie)',
    'Carnet de travail ou attestation d\'affiliation CNAS',
    'Relevé de carrière complet (CNAS)',
    'Attestation(s) de travail récapitulative(s)',
    'Certificat de résidence',
    'Chèque barré (CCP ou Banque)',
    'Demande manuscrite timbrée de mise en retraite'
  ];

  docs.forEach((d) => {
    doc.rect(20, y - 3, 4, 4); // Checkbox
    doc.text(d, 28, y);
    y += 8;
  });

  y += 15;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(100, 100, 100);
  doc.text('NB : Cette simulation est fournie à titre indicatif selon la réglementation en vigueur.', 105, y, { align: 'center' });
  doc.text('Le décompte définitif relève de la compétence exclusive de la CNR.', 105, y + 5, { align: 'center' });

  addFooter(doc, 1);
  doc.save(`Dossier_Retraite_${data.matricule}.pdf`);
}

