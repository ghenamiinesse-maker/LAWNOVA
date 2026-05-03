import React from 'react';

interface Props {
  year: number;
  monthlyData: any[]; // Array de 12 mois { month, declared, paid }
  company: any;
}

const DASPrint: React.FC<Props> = ({ year, monthlyData, company }) => {
  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  const totalDeclared = monthlyData.reduce((acc, curr) => acc + curr.declared, 0);
  const totalPaid = monthlyData.reduce((acc, curr) => acc + curr.paid, 0);

  // Taux Algériens Officiels fournis
  const regimes = [
    { label: 'Assurance maladie maternité invalidité décès', s: 1.5, p: 13.0, base: totalDeclared },
    { label: 'Régime général de retraite', s: 6.75, p: 10.5, base: totalDeclared },
    { label: 'Accidents du travail', s: 0, p: 1.25, base: totalDeclared },
    { label: 'Allocations familiales', s: 0, p: 3.0, base: totalDeclared },
  ];

  const totalSalarial = regimes.reduce((acc, curr) => acc + (curr.base * curr.s / 100), 0);
  const totalPatronal = regimes.reduce((acc, curr) => acc + (curr.base * curr.p / 100), 0);
  const totalIII = totalSalarial + totalPatronal;

  return (
    <div id="das-print-template" style={{
      position: 'absolute', left: '-9999px', top: 0,
      width: '794px', height: '1123px', padding: '40px',
      backgroundColor: 'white', color: 'black', fontFamily: 'serif', fontSize: '10px',
      boxSizing: 'border-box', overflow: 'hidden'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div style={{ fontWeight: 'bold' }}>
          <p style={{ margin: 0 }}>Caisse Nationale des Assurances Sociales</p>
          <p style={{ margin: 0 }}>des travailleurs salariés (CNAS)</p>
        </div>
        <div style={{ textAlign: 'right', fontSize: '9px' }}>
          <p style={{ margin: 0 }}>EN-GRC-10 Version 04</p>
          <p style={{ margin: 0 }}>Page 1/1</p>
        </div>
      </div>

      <h1 style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '14px', marginBottom: '20px', textDecoration: 'underline', textTransform: 'uppercase' }}>
        DÉCLARATION ANNUELLE DES SALAIRES ET DES COTISATIONS
      </h1>

      <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
        <div style={{ flex: 1, border: '1px solid black', padding: '10px' }}>
          <p style={{ margin: '0 0 5px 0' }}><strong>Employeur :</strong> {company?.organisme_nom || 'Organisme Public'}</p>
          <p style={{ margin: '0 0 5px 0' }}><strong>Adresse :</strong> {company?.ordonnateur_adresse || '—'}</p>
          <p style={{ margin: 0 }}><strong>Wilaya :</strong> {company?.wilaya || 'Alger'}</p>
        </div>
        <div style={{ flex: 0.5, border: '1px solid black', padding: '10px' }}>
          <p style={{ margin: '0 0 5px 0' }}><strong>Matricule CNAS :</strong> {company?.rib_emetteur?.substring(0, 10) || '—'}</p>
          <p style={{ margin: 0 }}><strong>Exercice :</strong> {year}</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px' }}>
        <div style={{ flex: 1 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', border: '1.5px solid black', fontSize: '9px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f0f0f0' }}>
                <th style={{ border: '1px solid black', padding: '4px' }}>Mois / Trimestre</th>
                <th style={{ border: '1px solid black', padding: '4px' }}>Cotisations déclarées</th>
                <th style={{ border: '1px solid black', padding: '4px' }}>Paiements effectués</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.map((m, i) => (
                <tr key={i}>
                  <td style={{ border: '1px solid black', padding: '4px' }}>{monthNames[i]}</td>
                  <td style={{ border: '1px solid black', padding: '4px', textAlign: 'right' }}>{m.declared?.toLocaleString()}</td>
                  <td style={{ border: '1px solid black', padding: '4px', textAlign: 'right' }}>{m.paid?.toLocaleString()}</td>
                </tr>
              ))}
              <tr style={{ fontWeight: 'bold', backgroundColor: '#f0f0f0' }}>
                <td style={{ border: '1px solid black', padding: '4px' }}>TOTAL I & II</td>
                <td style={{ border: '1px solid black', padding: '4px', textAlign: 'right' }}>{totalDeclared.toLocaleString()}</td>
                <td style={{ border: '1px solid black', padding: '4px', textAlign: 'right' }}>{totalPaid.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '8px', fontStyle: 'italic', marginBottom: '10px', border: '1px solid black', padding: '8px', textAlign: 'justify' }}>
            "Le document récapitulatif destiné à effectuer la régularisation annuelle des cotisations est à retourner à la CNPS en même temps que la Déclaration Individuelle de Salaires Annuels"
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', border: '1.5px solid black', fontSize: '8px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f0f0f0' }}>
                <th style={{ border: '1px solid black', padding: '4px' }}>Régimes</th>
                <th style={{ border: '1px solid black', padding: '4px' }}>Sal. %</th>
                <th style={{ border: '1px solid black', padding: '4px' }}>Pat. %</th>
                <th style={{ border: '1px solid black', padding: '4px' }}>Montant</th>
              </tr>
            </thead>
            <tbody>
              {regimes.map((reg, i) => (
                <tr key={i}>
                  <td style={{ border: '1px solid black', padding: '4px' }}>{reg.label}</td>
                  <td style={{ border: '1px solid black', padding: '4px', textAlign: 'center' }}>{reg.s}%</td>
                  <td style={{ border: '1px solid black', padding: '4px', textAlign: 'center' }}>{reg.p}%</td>
                  <td style={{ border: '1px solid black', padding: '4px', textAlign: 'right' }}>
                    {( (reg.base * reg.s / 100) + (reg.base * reg.p / 100) ).toLocaleString()}
                  </td>
                </tr>
              ))}
              <tr style={{ fontWeight: 'bold', backgroundColor: '#f0f0f0' }}>
                <td colSpan={3} style={{ border: '1px solid black', padding: '4px' }}>TOTAL III (COTISATIONS ANNUELLES)</td>
                <td style={{ border: '1px solid black', padding: '4px', textAlign: 'right' }}>{totalIII.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ border: '1.5px solid black', padding: '12px', marginTop: '10px' }}>
            <p style={{ margin: '0 0 5px 0' }}>TOTAL IV (III - I) : {(totalIII - totalDeclared).toLocaleString()} DA</p>
            <p style={{ margin: '0 0 5px 0' }}>TOTAL V (I - II) : {(totalDeclared - totalPaid).toLocaleString()} DA</p>
            <p style={{ fontWeight: 'bold', borderTop: '1px solid black', paddingTop: '5px', marginTop: '5px' }}>
              RÉGULARISATION ANNUELLE (IV + V) : {( (totalIII - totalDeclared) + (totalDeclared - totalPaid) ).toLocaleString()} DA
            </p>
          </div>
        </div>
      </div>

      <div style={{ marginTop: '30px', border: '2px solid black' }}>
        <p style={{ backgroundColor: '#f0f0f0', padding: '6px', borderBottom: '1.5px solid black', fontWeight: 'bold', textAlign: 'center', margin: 0, fontSize: '9px' }}>
          CADRE RÉSERVÉ À LA CNAS / CNPS
        </p>
        <table style={{ border: 'none', margin: 0, width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ fontSize: '7px', textAlign: 'center', backgroundColor: '#fafafa' }}>
              <th style={{ border: '1px solid black', padding: '4px' }}>Date de journée</th>
              <th style={{ border: '1px solid black', padding: '4px' }}>Numéro pièce</th>
              <th style={{ border: '1px solid black', padding: '4px' }}>Période</th>
              <th style={{ border: '1px solid black', padding: '4px' }}>Code vers.</th>
              <th style={{ border: '1px solid black', padding: '4px' }}>Banque</th>
              <th style={{ border: '1px solid black', padding: '4px' }}>Réf. titre paiement</th>
              <th style={{ border: '1px solid black', padding: '4px' }}>Émission du</th>
              <th style={{ border: '1px solid black', padding: '4px' }}>Montant</th>
              <th style={{ border: '1px solid black', padding: '4px' }}>Visa</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ height: '60px' }}>
              {[...Array(9)].map((_, i) => <td key={i} style={{ border: '1px solid black' }}></td>)}
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'space-between' }}>
        <p>Fait à ......................................., le .......................................</p>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontWeight: 'bold', textDecoration: 'underline', marginBottom: '60px' }}>Cachet et Signature de l'Employeur</p>
        </div>
      </div>
    </div>
  );
};

export default DASPrint;
