import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

const __dirname = path.resolve();

// ── Helpers ───────────────────────────────────────────────────────────────────
function convertUnits(n: number): string {
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

  if (n < 10) return units[n];
  if (n < 20) return teens[n - 10];
  if (n < 70) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? '-' + units[n % 10] : '');
  if (n < 80) return 'soixante-' + convertUnits(n - 60);
  if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? '-' + units[n % 10] : '');
  if (n < 1000) return (Math.floor(n / 100) > 1 ? units[Math.floor(n / 100)] + ' cents ' : 'cent ') + (n % 100 !== 0 ? convertUnits(n % 100) : '');
  if (n < 1000000) return convertUnits(Math.floor(n / 1000)) + ' mille ' + (n % 1000 !== 0 ? convertUnits(n % 1000) : '');
  return String(n);
}

export function amountToWords(n: number): string {
  if (n === 0) return 'ZÉRO DINARS';
  const integerPart = Math.floor(n);
  const decimalPart = Math.round((n - integerPart) * 100);
  let result = convertUnits(integerPart) + ' dinars';
  if (decimalPart > 0) result += ' et ' + convertUnits(decimalPart) + ' centimes';
  return result.toUpperCase();
}

export interface AvisVirementData {
  mois: number;
  annee: number;
  type: string;
  rib_debiteur: string;
  montant_chiffres: number;
  nombre_agents?: number;
  cf?: string;
  beneficiaire_nom?: string;
  beneficiaire_adresse?: string;
  rib_beneficiaire?: string;
  wilaya?: string;
  ordonnateur_nom?: string;
}

/**
 * Service de Génération PDF
 * Génère les avis de virement au format A4.
 * Extrait depuis server.ts pour isolation de responsabilité.
 */
export const PdfService = {
  async generateAvisVirement(data: AvisVirementData): Promise<{ pdf_path: string; montant_lettres: string }> {
    const pdfFileName = `avis_${data.type}_${data.mois}_${data.annee}_${Date.now()}.pdf`;
    const pdfDir = path.join(__dirname, 'uploads', 'avis');
    if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });
    const pdfPath = path.join(pdfDir, pdfFileName);
    const inWords = amountToWords(data.montant_chiffres || 0);

    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const stream = fs.createWriteStream(pdfPath);
        doc.pipe(stream);
        stream.on('error', reject);
        doc.on('error', reject);

        const fontPath = path.join(__dirname, 'public', 'Amiri-Regular.ttf');
        const hasFont = fs.existsSync(fontPath);
        if (hasFont) doc.font(fontPath);

        // ── En-tête bilingue ───────────────────────────────────────────────
        doc.fontSize(13).text('الجمهورية الجزائرية الديمقراطية الشعبية', { align: 'center' });
        doc.font('Helvetica-Bold').fontSize(11).text('REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE', { align: 'center' });
        doc.moveDown(0.5);
        doc.fontSize(10).text('MINISTERE DES FINANCES', { align: 'center' });
        doc.text('DIRECTION GENERALE DE LA COMPTABILITE', { align: 'center' });

        doc.moveDown(0.5);
        doc.fontSize(9).font('Helvetica');
        const wilaya = data.wilaya || 'NAAMA';
        doc.text(`Trésorerie de la Wilaya de : ${wilaya}`, { continued: true });
        doc.text(`Lieu : ${wilaya}   Date : ${new Date().toLocaleDateString('fr-FR')}`, { align: 'right' });

        doc.moveDown(1.5);
        doc.fontSize(16).font('Helvetica-Bold').text('AVIS DE VIREMENT', { align: 'center', underline: true });
        doc.moveDown(1);

        const drawRow = (label: string, value: string) => {
          doc.font('Helvetica-Bold').text(label, { continued: true });
          doc.font('Helvetica').text(' ' + (value || '...........................................................'));
        };

        // ── Débiteur ──────────────────────────────────────────────────────
        doc.fontSize(10).font('Helvetica');
        doc.text('Par le débit de notre compte ouvert dans vos livres sous le :');
        doc.moveDown(0.5);
        drawRow('N° RIB :', data.rib_debiteur || '008 0001234 01');
        drawRow('Nom / Raison sociale :', data.ordonnateur_nom || 'COMMUNE LOCALE');
        drawRow('Libellé de l\'opération :', `VIREMENT DES SALAIRES - ${String(data.mois).padStart(2, '0')}/${data.annee} (${data.type})`);

        doc.moveDown(1);
        // ── Bénéficiaire ─────────────────────────────────────────────────
        doc.text('Nous vous prions de bien vouloir créditer notre client (le bénéficiaire) dont :');
        doc.moveDown(0.5);
        drawRow('Le C.F :', data.cf || '...........................................................');
        drawRow('Nom / Raison sociale :', data.beneficiaire_nom || data.type);
        drawRow('Adresse du bénéficiaire :', data.beneficiaire_adresse || 'ALGÉRIE');
        drawRow('N° RIB :', data.rib_beneficiaire || '...........................................................');

        // ── Montant ───────────────────────────────────────────────────────
        doc.moveDown(1.5);
        const montantFormate = (data.montant_chiffres || 0).toLocaleString('fr-DZ', { minimumFractionDigits: 2 });
        doc.fontSize(11).font('Helvetica-Bold');
        doc.text(`D'un montant de (En chiffres) : ${montantFormate} DA`);
        doc.moveDown(0.5);
        doc.fontSize(10).font('Helvetica');
        doc.text(`(En lettres) : ${inWords}`);

        if (data.nombre_agents) {
          doc.moveDown(0.5);
          doc.font('Helvetica-Bold').text(`Nombre d'agents concernés : `, { continued: true });
          doc.font('Helvetica').text(String(data.nombre_agents));
        }

        // ── Signatures ────────────────────────────────────────────────────
        doc.moveDown(3);
        doc.fontSize(10).font('Helvetica-Bold');
        doc.text('Le Trésorier de la Wilaya', { align: 'left', continued: true });
        doc.text('Le Directeur des Finances', { align: 'center', continued: true });
        doc.text('L\'Ordonnateur', { align: 'right' });

        doc.end();
        stream.on('finish', () => resolve({
          pdf_path: `uploads/avis/${pdfFileName}`,
          montant_lettres: inWords
        }));
      } catch (err) {
        reject(err);
      }
    });
  }
};
