import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import React from 'react';
import { createRoot } from 'react-dom/client';
import DASPrint from '../components/DASPrint';

/**
 * Générateur de Déclaration Annuelle des Salaires (DAS)
 * Utilise html2canvas pour le rendu administratif
 */
export const generateDASPDF = async (year: number, monthlyData: any[], company: any) => {
  const container = document.createElement('div');
  container.style.opacity = '0';
  container.style.position = 'absolute';
  container.style.top = '-10000px';
  document.body.appendChild(container);
  
  const root = createRoot(container);

  try {
    // Rendre le composant
    root.render(React.createElement(DASPrint, { year, monthlyData, company }));

    // Attendre le rendu et les polices
    await (document as any).fonts.ready;
    await new Promise(resolve => setTimeout(resolve, 600));

    const printTarget = document.getElementById('das-print-template');
    if (!printTarget) {
      throw new Error("Erreur système : Template DAS introuvable.");
    }

    // Capture Canvas
    const canvas = await html2canvas(printTarget, {
      scale: 2.5,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: 794,
      height: 1123
    });

    // Génération PDF
    const doc = new jsPDF('p', 'mm', 'a4', true);
    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    doc.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

    // Sauvegarde
    const filename = `DAS_Annuelle_${year}.pdf`;
    doc.save(filename);
    
    return true;
  } catch (error: any) {
    console.error("Erreur génération DAS:", error);
    alert(`Échec de la génération de la DAS: ${error.message}`);
    return false;
  } finally {
    // Nettoyage
    setTimeout(() => {
      root.unmount();
      if (document.body.contains(container)) {
        document.body.removeChild(container);
      }
    }, 1500);
  }
};
