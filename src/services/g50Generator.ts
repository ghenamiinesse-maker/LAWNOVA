import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import React from 'react';
import { createRoot } from 'react-dom/client';
import G50Print from '../components/G50Print';
import axios from 'axios';

/**
 * Générateur de Formulaire G50
 * Inclut la synchronisation comptable automatique après génération
 */
export const generateG50PDF = async (data: any, company: any) => {
  if (!data) {
    alert("Aucune donnée G50 disponible pour la période sélectionnée. Veuillez vérifier le calcul des paies.");
    return false;
  }
  const container = document.createElement('div');
  container.style.opacity = '0';
  container.style.position = 'absolute';
  container.style.top = '-10000px';
  document.body.appendChild(container);
  
  const root = createRoot(container);

  try {
    root.render(React.createElement(G50Print, { data, company }));

    await (document as any).fonts.ready;
    await new Promise(resolve => setTimeout(resolve, 600));

    const printTarget = document.getElementById('g50-print-template');
    if (!printTarget) throw new Error("Template G50 introuvable");

    const canvas = await html2canvas(printTarget, {
      scale: 2.5,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: 794,
      height: 1123
    });

    const doc = new jsPDF('p', 'mm', 'a4', true);
    doc.addImage(canvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    
    const filename = `G50_${data.mois}_${data.annee}.pdf`;
    doc.save(filename);

    // Synchronisation comptable automatique
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:3001/api/accounting/sync', {
        type: 'G50',
        month: data.mois,
        year: data.annee,
        amount: data.totalIRG,
        label: `G50 Mensuel - ${data.mois}/${data.annee}`,
        source_link: filename
      }, { headers: { Authorization: `Bearer ${token}` } });
    } catch (e) {
      console.warn("Synchronisation comptable échouée (G50)", e);
    }
    
    return true;
  } catch (error: any) {
    console.error("Erreur G50:", error);
    alert(`Échec de la génération du G50: ${error.message}`);
    return false;
  } finally {
    setTimeout(() => {
      root.unmount();
      if (document.body.contains(container)) {
        document.body.removeChild(container);
      }
    }, 1500);
  }
};
