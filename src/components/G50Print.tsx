import React from 'react';

interface Props {
  data: any;
  company: any;
}

const G50Print: React.FC<Props> = ({ data, company }) => {
  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  return (
    <div id="g50-print-template" style={{
      position: 'absolute', 
      left: '-9999px', 
      top: 0,
      width: '794px', 
      height: '1123px', 
      padding: '50px',
      backgroundColor: 'white', 
      color: 'black', 
      fontFamily: 'Arial, sans-serif', 
      fontSize: '11px',
      boxSizing: 'border-box', 
      overflow: 'hidden'
    }}>
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <p style={{ fontWeight: 'bold', fontSize: '14px', margin: 0 }}>RÉPUBLIQUE ALGÉRIENNE DÉMOCRATIQUE ET POPULAIRE</p>
        <p style={{ fontWeight: 'bold', margin: '5px 0' }}>MINISTÈRE DES FINANCES — DIRECTION GÉNÉRALE DES IMPÔTS</p>
        <p style={{ textDecoration: 'underline', fontWeight: 'bold' }}>
          DIRECTION DES IMPÔTS DE LA WILAYA DE {company?.wilaya?.toUpperCase() || 'ALGER'}
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div style={{ border: '1.5px solid black', padding: '10px', width: '300px' }}>
          <p style={{ fontWeight: 'bold', margin: '0 0 5px 0' }}>RECETTE DES IMPÔTS DE :</p>
          <div style={{ borderBottom: '1px dotted black', height: '20px' }}></div>
        </div>
        <div style={{ border: '1.5px solid black', padding: '10px', textAlign: 'center', width: '150px' }}>
          <p style={{ fontWeight: 'bold', margin: 0 }}>SÉRIE G N° 50</p>
          <p style={{ fontSize: '9px', margin: 0 }}>Avis de Versement</p>
        </div>
      </div>

      <div style={{ border: '1.5px solid black', padding: '10px', marginBottom: '20px', textAlign: 'center', backgroundColor: '#f9f9f9' }}>
        <span style={{ fontWeight: 'bold', fontSize: '14px' }}>
          PÉRIODE : {data?.mois ? monthNames[data.mois - 1].toUpperCase() : '---'} {data?.annee}
        </span>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid black' }}>
        <thead>
          <tr style={{ backgroundColor: '#f2f2f2', textAlign: 'center' }}>
            <th style={{ border: '1.5px solid black', padding: '10px', width: '60%' }}>NATURE DES IMPÔTS ET TAXES</th>
            <th style={{ border: '1.5px solid black', padding: '10px' }}>BASE D'IMPOSITION</th>
            <th style={{ border: '1.5px solid black', padding: '10px' }}>MONTANT À VERSER</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ border: '1.5px solid black', padding: '8px' }}>1. TAXE SUR L'ACTIVITÉ PROFESSIONNELLE (TAP)</td>
            <td style={{ border: '1.5px solid black', padding: '8px', textAlign: 'right' }}>0,00</td>
            <td style={{ border: '1.5px solid black', padding: '8px', textAlign: 'right' }}>0,00</td>
          </tr>
          <tr>
            <td style={{ border: '1.5px solid black', padding: '8px' }}>2. VERSEMENT FORFAITAIRE (VF)</td>
            <td style={{ border: '1.5px solid black', padding: '8px', textAlign: 'right' }}>0,00</td>
            <td style={{ border: '1.5px solid black', padding: '8px', textAlign: 'right' }}>0,00</td>
          </tr>
          <tr style={{ fontWeight: 'bold' }}>
            <td style={{ border: '1.5px solid black', padding: '10px' }}>3. IRG / SALAIRES (Retenue à la source)</td>
            <td style={{ border: '1.5px solid black', padding: '10px', textAlign: 'right' }}>{data?.totalBrut?.toLocaleString()}</td>
            <td style={{ border: '1.5px solid black', padding: '10px', textAlign: 'right' }}>{data?.totalIRG?.toLocaleString()}</td>
          </tr>
          <tr>
            <td style={{ border: '1.5px solid black', padding: '8px' }}>4. AUTRES DROITS ET TAXES</td>
            <td style={{ border: '1.5px solid black', padding: '8px', textAlign: 'right' }}>—</td>
            <td style={{ border: '1.5px solid black', padding: '8px', textAlign: 'right' }}>0,00</td>
          </tr>
          <tr style={{ backgroundColor: '#f2f2f2', fontWeight: 'bold', fontSize: '13px' }}>
            <td style={{ border: '1.5px solid black', padding: '12px' }}>MONTANT TOTAL DU VERSEMENT</td>
            <td style={{ border: '1.5px solid black' }}></td>
            <td style={{ border: '1.5px solid black', padding: '12px', textAlign: 'right', borderBottom: '3px double black' }}>
              {(data?.versementTotal || 0).toLocaleString()} DA
            </td>
          </tr>
        </tbody>
      </table>

      <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ width: '45%' }}>
          <p style={{ color: 'red', fontWeight: 'bold', fontSize: '11px', border: '2px solid red', padding: '10px', textAlign: 'center', textTransform: 'uppercase' }}>
            DATE LIMITE DE VERSEMENT : {data?.dateLimite?.split('-').reverse().join('/') || '20/--/----'}
          </p>
          <p style={{ fontSize: '9px', marginTop: '10px', fontStyle: 'italic' }}>
            * Le défaut de versement dans les délais entraîne l'application des sanctions prévues par le Code des Procédures Fiscales.
          </p>
        </div>
        
        <div style={{ width: '40%', border: '1.5px solid black', padding: '20px', textAlign: 'center' }}>
          <p style={{ fontWeight: 'bold', textDecoration: 'underline', marginBottom: '10px', fontSize: '10px' }}>CADRE RÉSERVÉ À L'ADMINISTRATION</p>
          <div style={{ fontSize: '9px', textAlign: 'left', height: '60px' }}>
             <p>Date de réception : ..../..../20...</p>
             <p>N° Quittance : .........................</p>
          </div>
        </div>
      </div>

      <div style={{ marginTop: '50px', display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontWeight: 'bold', marginBottom: '60px' }}>SIGNATURE ET CACHET DU REDEVABLE</p>
          <p>Fait à {company?.wilaya || 'Alger'}, le ..../..../20...</p>
        </div>
      </div>
    </div>
  );
};

export default G50Print;
