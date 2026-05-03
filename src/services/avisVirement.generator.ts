import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

// Helper for Arabic numbers
export const convertMontantEnLettres = (montant: number): string => {
  // A robust Arabic number to words conversion is complex. 
  // Here is a specialized robust implementation for DZD up to millions.
  const units = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
  const tens = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
  const hundreds = ["", "مائة", "مئتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

  const convertGroup = (n: number): string => {
    let str = "";
    const h = Math.floor(n / 100);
    const remainder = n % 100;
    const t = Math.floor(remainder / 10);
    const u = remainder % 10;

    if (h > 0) str += hundreds[h] + " ";
    if (remainder === 0) return str.trim();
    if (h > 0) str += "و ";

    if (remainder === 11) str += "أحد عشر";
    else if (remainder === 12) str += "اثنا عشر";
    else if (remainder >= 13 && remainder <= 19) str += units[u] + " عشر";
    else {
      if (u > 0) str += units[u];
      if (u > 0 && t > 0) str += " و";
      if (t > 0) str += tens[t];
    }
    return str.trim();
  };

  const integerPart = Math.floor(montant);
  // To handle floating point rounding issues properly:
  const decimalPart = Math.round((montant - integerPart) * 100);

  let result = "";
  if (integerPart === 0) {
    result = "صفر";
  } else {
    let temp = integerPart;
    let groupIndex = 0;
    let groups: string[] = [];
    
    while (temp > 0) {
      const group = temp % 1000;
      if (group > 0) {
        let groupStr = convertGroup(group);
        if (groupIndex === 1) { // Thousands
          if (group === 1) groupStr = "ألف";
          else if (group === 2) groupStr = "ألفان";
          else if (group >= 3 && group <= 10) groupStr += " آلاف";
          else groupStr += " ألفاً";
        } else if (groupIndex === 2) { // Millions
          if (group === 1) groupStr = "مليون";
          else if (group === 2) groupStr = "مليونان";
          else if (group >= 3 && group <= 10) groupStr += " ملايين";
          else groupStr += " مليوناً";
        }
        groups.push(groupStr);
      } else {
        groups.push("");
      }
      temp = Math.floor(temp / 1000);
      groupIndex++;
    }
    
    result = groups.filter(g => g !== "").reverse().join(" و");
  }

  result += " ديناراً";

  if (decimalPart > 0) {
    let decStr = convertGroup(decimalPart);
    result += " و" + decStr + " سنتيماً";
  }

  return result.replace(/\s+/g, ' ').trim();
};

export const generateAvisVirement = async (data: any): Promise<{ pdf_path: string, montant_lettres: string, montant_chiffres: number }> => {
  return new Promise((resolve, reject) => {
    try {
      const uploadDir = path.join(process.cwd(), 'uploads', 'avis_virement');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const fileName = "avis_" + data.type + "_" + data.mois + "_" + data.annee + "_" + Date.now() + ".pdf";
      const filePath = path.join(uploadDir, fileName);

      const doc = new PDFDocument({ 
        size: 'A4', 
        margins: { top: 50, bottom: 50, left: 50, right: 50 } 
      });

      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      // We use the regular font for French/English, and Amiri for Arabic.
      // Load Amiri font for Arabic text
      const amiriPath = path.join(process.cwd(), 'public', 'Amiri-Regular.ttf');
      if (fs.existsSync(amiriPath)) {
        doc.registerFont('Amiri', amiriPath);
      } else {
        // Fallback to default if not found (warning: will likely render blocks for Arabic)
        doc.registerFont('Amiri', 'Helvetica');
      }
      
      const montantLettres = convertMontantEnLettres(data.montant_chiffres);

      // ================= HEADER =================
      doc.font('Amiri').fontSize(14).text("الجمهورية الجزائرية الديمقراطية الشعبية", { align: 'center' });
      doc.font('Helvetica-Bold').fontSize(12).text("REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE", { align: 'center' });
      doc.moveDown(0.5);
      
      // Left side text
      doc.font('Helvetica').fontSize(10);
      doc.text("MINISTERE DES FINANCES", 50, doc.y);
      doc.text("DIRECTION GENERALE DE LA COMPTABILITE", 50, doc.y);

      // Right side text
      doc.text("Trésorerie de la Wilaya de : NAAMA", 350, doc.y - 25, { width: 200, align: 'right' });
      doc.text("Lieu : ..............................", 350, doc.y, { width: 200, align: 'right' });

      doc.moveDown(2);
      
      // Title
      doc.font('Helvetica-Bold').fontSize(18).text("Avis de virement", { align: 'center' });
      
      // Date
      const today = new Date();
      const dateStr = today.getDate().toString().padStart(2, '0') + "/" + (today.getMonth()+1).toString().padStart(2, '0') + "/" + today.getFullYear();
      doc.font('Helvetica').fontSize(11).text("Date : " + dateStr, 350, doc.y + 10, { width: 200, align: 'right' });
      
      doc.moveDown(2);
      
      // Separator
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown(1.5);

      // ================= ORDONNATEUR =================
      doc.font('Helvetica').fontSize(11);
      doc.text("Par le débit de notre compte ouvert dans vos livres sous le");
      doc.moveDown(0.5);
      doc.text("N° RIB : " + (data.rib_debiteur || '008 214758 001 02'));
      doc.moveDown(1);
      
      // Some fields are left blank intentionally or filled for commune
      doc.text("Nom : ", { continued: true });
      doc.font('Amiri').text("بلدية العين الصفراء", { features: ['rtla'] });
      doc.font('Helvetica').text("Prénom : ..............................................");
      doc.text("Ou raison sociale : ..............................................");
      doc.text("Adresse de l'ordonnateur : ", { continued: true });
      doc.font('Amiri').text("العين الصفراء — ولاية النعامة", { features: ['rtla'] });
      
      doc.font('Helvetica').text("Libellé de l'opération : ", { continued: true });
      doc.font('Amiri').text(data.libelle, { features: ['rtla'] });

      doc.moveDown(1);
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown(1.5);

      // ================= BENEFICIAIRE =================
      doc.font('Helvetica').fontSize(11);
      doc.text("Nous Vous prions de bien vouloir créditer notre client (le bénéficiaire) dont");
      doc.moveDown(1);
      
      doc.text("Le C F : " + (data.beneficiaire_cf || ''));
      doc.text("Nom : ", { continued: true });
      doc.font('Amiri').text(data.beneficiaire_nom || '', { features: ['rtla'] });
      
      doc.font('Helvetica').text("Prénom : ..............................................");
      doc.text("Ou raison sociale : ..............................................");
      
      doc.text("Adresse du bénéficiaire : ", { continued: true });
      doc.font('Amiri').text(data.beneficiaire_adresse || '', { features: ['rtla'] });
      
      doc.font('Helvetica').text("N° RIB : " + (data.beneficiaire_rib || ''));

      doc.moveDown(1);
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown(1.5);

      // ================= MONTANT =================
      doc.font('Helvetica').fontSize(11).text("D'un montant en DA");
      doc.moveDown(1);
      
      doc.text("(En lettres) : ", { continued: true });
      doc.font('Amiri').fontSize(13).text(montantLettres, { features: ['rtla'] });
      
      doc.moveDown(1);
      // Format number with spaces
      const rawFormatted = new Intl.NumberFormat('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(data.montant_chiffres);
      const montantFormatted = rawFormatted.replace(/[\u202F\u00A0]/g, ' ');
      doc.font('Helvetica-Bold').fontSize(12).text("(En chiffres) : " + montantFormatted + " DA");

      // ================= FOOTER =================
      doc.moveDown(4);
      doc.font('Helvetica').fontSize(11).text("Cachet et signature", 400, doc.y);
      // Box for signature
      doc.rect(380, doc.y + 10, 150, 80).stroke();

      doc.end();

      writeStream.on('finish', () => {
        resolve({
          pdf_path: filePath,
          montant_lettres: montantLettres,
          montant_chiffres: data.montant_chiffres
        });
      });

      writeStream.on('error', (err) => {
        reject(err);
      });

    } catch (error) {
      reject(error);
    }
  });
};
