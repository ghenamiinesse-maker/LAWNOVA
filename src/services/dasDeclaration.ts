import { PAYROLL_REFERENCE_YEAR } from '../utils/constants.paie';

/**
 * SERVICE DÉCLARATION DAS (Déclaration Annuelle des Salaires)
 * Format administratif algérien - Génération XML/CSV.
 */
export interface DASRecord {
  matricule: string;
  nomPrenom: string;
  nif: string;
  numSS: string;
  salaireAnnuelBrut: number;
  cotisationCNAS: number;
  irgRetenu: number;
}

class DASDeclarationService {
  
  /**
   * Agrège les données de paie pour l'année complète via l'API.
   * @param year Année fiscale
   * @param folio Folio spécifique (ex: 901) - Optionnel
   */
  async aggregateAnnualSalaries(year: number, folio?: string): Promise<DASRecord[]> {
    const hdrs = { Authorization: `Bearer ${localStorage.getItem('token')}` };
    const url = `http://localhost:3001/api/das/aggregation/${year}${folio ? `?folio=${folio}` : ''}`;
    
    const response = await fetch(url, { headers: hdrs });
    if (!response.ok) {
      let errorMsg = 'Erreur inconnue';
      try {
        const errJson = await response.json();
        errorMsg = errJson.error || errJson.message || response.statusText;
      } catch (e) {
        errorMsg = response.statusText;
      }
      const err: any = new Error(errorMsg);
      err.status = response.status;
      throw err;
    }
    return await response.json();
  }

  /**
   * Génère le fichier XML au format DAS Algérie.
   */
  generateXML(records: DASRecord[]): string {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<DAS_Declaration>\n';
    xml += '  <Employer NIF="000123456789012" />\n';
    xml += '  <Employees>\n';
    
    records.forEach(r => {
      xml += '    <Employee>\n';
      xml += `      <Matricule>${r.matricule}</Matricule>\n`;
      xml += `      <Full_Name>${r.nomPrenom}</Full_Name>\n`;
      xml += `      <Num_SS>${r.numSS}</Num_SS>\n`;
      xml += `      <Gross_Annual>${r.salaireAnnuelBrut.toFixed(2)}</Gross_Annual>\n`;
      xml += `      <CNAS_Contrib>${r.cotisationCNAS.toFixed(2)}</CNAS_Contrib>\n`;
      xml += `      <IRG_Retained>${r.irgRetenu.toFixed(2)}</IRG_Retained>\n`;
      xml += '    </Employee>\n';
    });

    xml += '  </Employees>\n';
    xml += '</DAS_Declaration>';
    
    return xml;
  }

  /**
   * Télécharge le fichier DAS
   */
  downloadDAS(xml: string, filename: string = `DAS_ALGERIE_${PAYROLL_REFERENCE_YEAR}.xml`) {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
}

export const dasService = new DASDeclarationService();
