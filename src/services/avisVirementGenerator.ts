/**
 * avisVirementGenerator.ts
 * Service de génération des Avis de Virement officiels (Trésorerie de Wilaya)
 * Conforme au modèle officiel — Ministère des Finances / Direction Générale de la Comptabilité
 *
 * Types supportés : SALAIRE_CCP | SALAIRE_BANQUE | CNAS | IRG
 * Nommage fichiers : AvisVirement_TYPE_MM_AAAA.pdf
 * ZIP global     : Avis_Virements_WILAYA_MM_AAAA.zip
 */

import jsPDF from 'jspdf';
import JSZip from 'jszip';
import { numberToWords } from '../utils/numberToWords';

// ─── Types ────────────────────────────────────────────────────────────────────

export type AvisType = 'SALAIRE_CCP' | 'SALAIRE_BANQUE' | 'CNAS' | 'IRG';

export interface CompanySettings {
  wilaya: string;
  organisme_nom: string;
  ordonnateur_adresse: string;
  rib_emetteur: string;
}

export interface AvisVirementData {
  type: AvisType;
  month: number;          // 1–12
  year: number;
  montant: number;        // Montant principal (DA)
  libelle?: string;       // Libellé libre optionnel
  // Spécifique CNAS
  montant_salarial?: number;  // Part ouvrière 9%
  montant_patronal?: number;  // Part patronale 25%
  // Bénéficiaire (CNAS/IRG/Banque)
  beneficiaire_nom?: string;
  beneficiaire_adresse?: string;
  beneficiaire_rib?: string;
  // Pour CCP
  nombre_agents?: number;
  libelle_custom?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MONTHS_FR = [
  'Janvier','Février','Mars','Avril','Mai','Juin',
  'Juillet','Août','Septembre','Octobre','Novembre','Décembre',
];

const padMM = (m: number) => String(m).padStart(2, '0');

const fmtDA = (n: number) =>
  Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' DA';

function typeLabel(type: AvisType): string {
  switch (type) {
    case 'SALAIRE_CCP':    return 'Virements Salaires — CCP';
    case 'SALAIRE_BANQUE': return 'Virements Salaires — Banque';
    case 'CNAS':           return 'Cotisations CNAS';
    case 'IRG':            return 'Impôt sur le Revenu Global (IRG)';
  }
}

function typeBeneficiaire(type: AvisType, data: AvisVirementData, settings: CompanySettings): string {
  switch (type) {
    case 'SALAIRE_CCP':
    case 'SALAIRE_BANQUE':
      return data.beneficiaire_nom || settings.organisme_nom || 'Agents de l\'Administration';
    case 'CNAS':
      return data.beneficiaire_nom || 'Caisse Nationale des Assurances Sociales (CNAS)';
    case 'IRG':
      return data.beneficiaire_nom || 'Direction des Impôts de la Wilaya';
  }
}

function buildLibelle(type: AvisType, data: AvisVirementData): string[] {
  const monthName = MONTHS_FR[data.month - 1];
  let lines: string[] = [];
  
  switch (type) {
    case 'SALAIRE_CCP':
      lines = [
        `Virement salaires via CCP — ${monthName} ${data.year}`,
        data.nombre_agents ? `Nombre d'agents : ${data.nombre_agents}` : '',
      ];
      break;
    case 'SALAIRE_BANQUE':
      lines = [
        `Virement salaires via Banque — ${monthName} ${data.year}`,
        data.nombre_agents ? `Nombre d'agents : ${data.nombre_agents}` : '',
      ];
      break;
    case 'CNAS':
      lines = [
        `Cotisations CNAS — ${monthName} ${data.year}`,
        `Part salariale (9%) : ${fmtDA(data.montant_salarial || 0)}`,
        `Part patronale (25%) : ${fmtDA(data.montant_patronal || 0)}`,
        `Total CNAS (34%) : ${fmtDA(data.montant)}`,
      ];
      break;
    case 'IRG':
      lines = [
        `Impôt sur le Revenu Global (IRG) — ${monthName} ${data.year}`,
        `Total IRG à reverser (barème progressif) : ${fmtDA(data.montant)}`,
      ];
      break;
  }

  const finalLines = lines.filter(Boolean);
  if (data.libelle_custom) {
    return [data.libelle_custom, ...finalLines];
  }
  return finalLines;
}

// ─── Core PDF Builder ─────────────────────────────────────────────────────────

function buildAvisPDF(
  type: AvisType,
  data: AvisVirementData,
  settings: CompanySettings,
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const wilaya     = (settings.wilaya || 'NAAMA').toUpperCase();
  const orgNom     = settings.organisme_nom || 'Administration Publique';
  const ribEmetteur = settings.rib_emetteur || '— — —';
  const today      = new Date().toLocaleDateString('fr-DZ');
  const monthName  = MONTHS_FR[data.month - 1];

  const GREEN  = [0, 100, 50]   as [number, number, number];
  const DGREEN = [0, 60, 30]    as [number, number, number];
  const LGRAY  = [245, 247, 250] as [number, number, number];
  const DGRAY  = [40, 40, 40]   as [number, number, number];
  const GOLD   = [180, 130, 0]  as [number, number, number];

  let y = 0;

  // ── En-tête national officiel ───────────────────────────────────────────────
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE', 105, 9, { align: 'center' });
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Ministère des Finances — Direction Générale de la Comptabilité', 105, 15, { align: 'center' });
  doc.text(`Trésorerie de la Wilaya de ${wilaya}`, 105, 21, { align: 'center' });
  doc.setFontSize(7.5);
  doc.text(orgNom, 105, 27, { align: 'center' });

  // ── Bandeau titre document ──────────────────────────────────────────────────
  doc.setFillColor(...LGRAY);
  doc.rect(0, 32, 210, 12, 'F');
  doc.setDrawColor(...GREEN);
  doc.setLineWidth(0.6);
  doc.line(0, 32, 210, 32);
  doc.line(0, 44, 210, 44);

  doc.setTextColor(...DGREEN);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('AVIS DE VIREMENT', 105, 40, { align: 'center' });

  y = 52;

  // ── Cadre référence ─────────────────────────────────────────────────────────
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...GREEN);
  doc.setLineWidth(0.4);
  doc.roundedRect(10, y, 190, 28, 3, 3, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...DGRAY);

  // Left column
  doc.text('Lieu :', 14, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.text(orgNom, 32, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.text('Date :', 14, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.text(today, 32, y + 15);

  doc.setFont('helvetica', 'bold');
  doc.text('Période :', 14, y + 22);
  doc.setFont('helvetica', 'normal');
  doc.text(`${monthName} ${data.year}`, 38, y + 22);

  // Right column
  doc.setFont('helvetica', 'bold');
  doc.text('Type d\'opération :', 108, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...GREEN);
  doc.text(typeLabel(type), 148, y + 8);
  doc.setTextColor(...DGRAY);

  doc.setFont('helvetica', 'bold');
  doc.text('N° Avis :', 108, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.text(`AV-${type}-${padMM(data.month)}-${data.year}`, 132, y + 15);

  y += 34;

  // ── Section bénéficiaire ────────────────────────────────────────────────────
  doc.setFillColor(...LGRAY);
  doc.roundedRect(10, y, 190, 8, 2, 2, 'F');
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...GREEN);
  doc.text('▸  BÉNÉFICIAIRE', 14, y + 5.5);

  y += 11;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(200, 210, 200);
  doc.roundedRect(10, y, 190, 26, 2, 2, 'FD');

  doc.setTextColor(...DGRAY);
  doc.setFontSize(8.5);
  const benef = typeBeneficiaire(type, data, settings);
  const benAdresse = data.beneficiaire_adresse || settings.ordonnateur_adresse || '';
  const benRib     = data.beneficiaire_rib || '';

  doc.setFont('helvetica', 'bold');
  doc.text('Nom / Désignation :', 14, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.text(benef, 60, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.text('Adresse :', 14, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.text(benAdresse || '—', 60, y + 15);

  doc.setFont('helvetica', 'bold');
  doc.text('RIB Bénéficiaire :', 14, y + 22);
  doc.setFont('helvetica', 'normal');
  doc.text(benRib || '—', 60, y + 22);

  y += 30;

  // ── Section émetteur ────────────────────────────────────────────────────────
  doc.setFillColor(...LGRAY);
  doc.roundedRect(10, y, 190, 8, 2, 2, 'F');
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...GREEN);
  doc.text('▸  ÉMETTEUR (DONNEUR D\'ORDRE)', 14, y + 5.5);

  y += 11;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(200, 210, 200);
  doc.roundedRect(10, y, 190, 20, 2, 2, 'FD');

  doc.setTextColor(...DGRAY);
  doc.setFontSize(8.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Organisme :', 14, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.text(orgNom, 55, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.text('RIB Émetteur :', 14, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.text(ribEmetteur, 55, y + 16);

  y += 25;

  // ── Section libellé de l'opération ──────────────────────────────────────────
  doc.setFillColor(...LGRAY);
  doc.roundedRect(10, y, 190, 8, 2, 2, 'F');
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...GREEN);
  doc.text('▸  LIBELLÉ DE L\'OPÉRATION', 14, y + 5.5);

  const libLines = buildLibelle(type, data);
  const libelHeight = Math.max(20, libLines.length * 7 + 6);

  y += 11;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(200, 210, 200);
  doc.roundedRect(10, y, 190, libelHeight, 2, 2, 'FD');

  doc.setTextColor(...DGRAY);
  doc.setFontSize(8.5);
  libLines.forEach((line, i) => {
    if (i === 0) {
      doc.setFont('helvetica', 'bold');
    } else {
      doc.setFont('helvetica', 'normal');
    }
    doc.text(line, 14, y + 7 + i * 7);
  });

  y += libelHeight + 4;

  // ── Montant principal — bannière ─────────────────────────────────────────────
  doc.setFillColor(...DGREEN);
  doc.roundedRect(10, y, 190, 22, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('MONTANT DU VIREMENT :', 18, y + 9);
  doc.setFontSize(14);
  doc.text(fmtDA(data.montant), 198, y + 9, { align: 'right' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  const words = numberToWords(data.montant);
  doc.text(`${'('}${words}${')'} `, 18, y + 17);

  y += 28;

  // ── Mentions légales & observations ─────────────────────────────────────────
  doc.setFillColor(255, 253, 235);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.3);
  doc.roundedRect(10, y, 190, 12, 2, 2, 'FD');
  doc.setTextColor(100, 80, 0);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Document établi conformément à la réglementation en vigueur — Loi de Finances 2026 — Art. 151 du Règlement Général de la Comptabilité Publique', 14, y + 5);
  doc.text('Ce document ne vaut ordre de paiement qu\'après visa du Comptable Public et approbation de l\'Ordonnateur.', 14, y + 10);

  y += 17;

  // ── Signatures ────────────────────────────────────────────────────────────
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.3);
  doc.line(10, y, 200, y);
  y += 5;

  const sig = [
    { label: 'L\'Ordonnateur', x: 30 },
    { label: 'Le Comptable Public', x: 105 },
    { label: 'Le Contrôleur Financier', x: 178 },
  ];

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...DGRAY);
  sig.forEach(s => {
    doc.text(s.label, s.x, y + 5, { align: 'center' });
    doc.text('Signature et Cachet', s.x, y + 10, { align: 'center' });
    doc.setDrawColor(180, 180, 180);
    doc.line(s.x - 25, y + 30, s.x + 25, y + 30);
  });

  y += 36;

  // ── Pied de page ────────────────────────────────────────────────────────────
  doc.setDrawColor(...GREEN);
  doc.setLineWidth(0.4);
  doc.line(10, 285, 200, 285);
  doc.setFontSize(7);
  doc.setTextColor(120, 120, 120);
  doc.setFont('helvetica', 'normal');
  doc.text(`Généré par LAWNOVA ERP-DZ — ${today}`, 14, 290);
  doc.text(`AvisVirement_${type}_${padMM(data.month)}_${data.year}.pdf`, 196, 290, { align: 'right' });

  return doc;
}

// ─── API Publique ─────────────────────────────────────────────────────────────

/**
 * Génère et télécharge un seul avis de virement.
 * Nom fichier : AvisVirement_TYPE_MM_AAAA.pdf
 */
export function generateAvisVirement(
  type: AvisType,
  data: AvisVirementData,
  settings: CompanySettings,
): void {
  const doc = buildAvisPDF(type, data, settings);
  const filename = `AvisVirement_${type}_${padMM(data.month)}_${data.year}.pdf`;
  doc.save(filename);
}

/**
 * Génère les 4 avis de virement et les emballe dans un ZIP.
 * Nom ZIP : Avis_Virements_WILAYA_MM_AAAA.zip
 */
export async function generateGlobalAvisZIP(
  avisArray: Array<{ type: AvisType; data: AvisVirementData }>,
  settings: CompanySettings,
): Promise<void> {
  const zip = new JSZip();

  for (const { type, data } of avisArray) {
    const doc = buildAvisPDF(type, data, settings);
    // output() returns ArrayBuffer in jsPDF v4+
    const pdfBytes = doc.output('arraybuffer');
    const filename = `AvisVirement_${type}_${padMM(data.month)}_${data.year}.pdf`;
    zip.file(filename, pdfBytes);
  }

  const wilaya = (settings.wilaya || 'NAAMA').toUpperCase();
  const month  = avisArray[0]?.data?.month ?? new Date().getMonth() + 1;
  const year   = avisArray[0]?.data?.year  ?? new Date().getFullYear();
  const zipName = `Avis_Virements_${wilaya}_${padMM(month)}_${year}.zip`;

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = zipName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
