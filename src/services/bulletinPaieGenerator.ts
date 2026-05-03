import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import React from 'react';
import { createRoot } from 'react-dom/client';
import BulletinPaiePrint from '../components/BulletinPaiePrint';

/**
 * Générateur de Bulletin de Paie certifié via html2canvas
 * Respecte la mise en page administrative officielle
 */
export const generateBulletinPaie = async (
  payroll: any, 
  employee: any, 
  company: any,
  highQuality = true
) => {
  // 1. Créer un conteneur temporaire pour le rendu hors-écran
  const container = document.createElement('div');
  container.style.opacity = '0';
  container.style.position = 'absolute';
  container.style.top = '-10000px';
  document.body.appendChild(container);
  
  const root = createRoot(container);

  try {
    // 2. Rendre le composant React
    root.render(
      React.createElement(BulletinPaiePrint, { 
        payroll, 
        employee, 
        company 
      })
    );

    // 3. Attendre le chargement des ressources
    await (document as any).fonts.ready;
    await new Promise(resolve => setTimeout(resolve, 500));

    const printTarget = document.getElementById('bulletin-paie-print-template');
    if (!printTarget) {
      throw new Error("Erreur système : Template de rendu introuvable.");
    }

    // 4. Capture Canvas
    const scale = highQuality ? 2.5 : 2;
    const canvas = await html2canvas(printTarget as HTMLElement, {
      scale: scale,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: 794,
      height: 1123
    });

    // 5. Génération PDF
    const doc = new jsPDF('p', 'mm', 'a4', true);
    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    doc.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

    // 6. Sauvegarde
    const filename = `Bulletin_Paie_${employee.matricule}_${payroll.month}_${payroll.year}.pdf`;
    doc.save(filename);
    
    return true;
  } catch (error: any) {
    console.error("Erreur génération Bulletin de Paie:", error);
    alert(`Échec de la génération du bulletin: ${error.message}`);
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
