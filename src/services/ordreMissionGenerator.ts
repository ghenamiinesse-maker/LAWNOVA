import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import React from 'react';
import { createRoot } from 'react-dom/client';
import OrdreMissionPrint from '../components/OrdreMissionPrint';

/**
 * Migration vers html2canvas pour garantir le rendu parfait de l'arabe (RTL)
 * et le respect strict de la mise en page officielle.
 */
export const generateOrdreMission = async (
  mission: any, 
  employee: any, 
  companySettings: any, 
  highQuality = false
) => {
  // 1. Créer un conteneur temporaire pour le rendu hors-écran
  const container = document.createElement('div');
  container.style.opacity = '0';
  container.style.position = 'absolute';
  container.style.top = '-10000px';
  document.body.appendChild(container);
  
  const root = createRoot(container);

  try {
    // 2. Rendre le composant React dans le conteneur
    root.render(
      React.createElement(OrdreMissionPrint, { 
        mission, 
        employee, 
        companySettings 
      })
    );

    // 3. Attendre le chargement complet des polices (Amiri via Google Fonts)
    // Contrairement à un setTimeout, document.fonts.ready attend le chargement réel des ressources
    await (document as any).fonts.ready;

    // Un léger délai supplémentaire pour assurer le rendu du DOM après le chargement des fonts
    await new Promise(resolve => setTimeout(resolve, 300));

    const printTarget = document.getElementById('om-print-container');
    if (!printTarget) {
      throw new Error("Erreur système : Conteneur de rendu introuvable.");
    }

    const pages = printTarget.querySelectorAll('.a4-page');
    if (pages.length === 0) {
      throw new Error("Erreur de rendu : Aucune page générée.");
    }

    // 4. Initialiser le PDF
    const doc = new jsPDF('p', 'mm', 'a4', true);
    const scale = highQuality ? 3 : 2;

    // 5. Capturer chaque page (Recto / Verso)
    for (let i = 0; i < pages.length; i++) {
      const canvas = await html2canvas(pages[i] as HTMLElement, {
        scale: scale,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: 794,
        height: 1123
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      
      if (i > 0) doc.addPage();
      
      // Ajouter l'image en pleine page A4 (210x297mm)
      doc.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }

    // 6. Sauvegarder et informer
    const filename = `Ordre_Mission_${mission.numero || mission.id}.pdf`;
    doc.save(filename);
    
    console.log(`Ordre de mission généré avec succès — dimensions : ${794 * scale}x${1123 * scale}`);
    
  } catch (error: any) {
    console.error("Erreur génération PDF:", error);
    
    // Tenter d'utiliser un système d'alerte global si présent, sinon alert standard
    const errorMsg = `Échec de la génération du PDF: ${error.message}`;
    alert(errorMsg);
    
  } finally {
    // 7. Nettoyage obligatoire pour éviter les fuites de mémoire
    setTimeout(() => {
      root.unmount();
      if (document.body.contains(container)) {
        document.body.removeChild(container);
      }
    }, 1000);
  }
};
