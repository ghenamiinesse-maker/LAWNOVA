import React from 'react';
import { numberToWords } from '../utils/numberToWords';

interface Props {
  payroll: any;
  employee: any;
  company: any;
}

const BulletinPaiePrint: React.FC<Props> = ({ payroll, employee, company }) => {
  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  // Logic pour le calendrier (L, M, M, J, V, S, D)
  const daysInMonth = new Date(payroll.year, payroll.month, 0).getDate();
  const calendarDays = Array.from({ length: 31 }, (_, i) => {
    if (i >= daysInMonth) return null;
    const date = new Date(payroll.year, payroll.month - 1, i + 1);
    const dayNames = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
    const dayLabel = dayNames[date.getDay()];
    
    // Jours Fériés Officiels 2026 (Format MM-DD)
    const holidays2026 = [
      '01-01', '01-12', '03-05', '03-06', '05-01', 
      '07-12', '08-13', '08-14', '09-05', '11-01'
    ];
    const currentDate = `${(payroll.month).toString().padStart(2,'0')}-${(i+1).toString().padStart(2,'0')}`;
    const isJF = holidays2026.includes(currentDate);

    return { day: i + 1, label: dayLabel, incident: isJF ? 'JF' : '' };
  });

  const convention = employee.convention_collective || "Fonction Publique Algérienne";
  
  // Analyse des indemnités
  let indemnities: any[] = [];
  try {
    const rawIndem = typeof payroll.indemnities_json === 'string' 
      ? JSON.parse(payroll.indemnities_json) 
      : (payroll.indemnities_json || {});
    indemnities = Object.entries(rawIndem).map(([name, amount]) => ({ name, amount: Number(amount) }));
  } catch (e) { 
    console.error("Error parsing indemnities", e); 
  }

  const totalLines = 8 + indemnities.length; 
  const fontSize = totalLines > 20 ? '9px' : '10.5px';

  return (
    <div id="bulletin-paie-print-template" style={{
      position: 'absolute', 
      left: '-9999px', 
      top: 0,
      width: '794px', 
      height: '1123px', 
      padding: '40px',
      backgroundColor: 'white', 
      color: 'black', 
      fontFamily: 'serif', 
      fontSize: fontSize, 
      overflow: 'hidden', 
      boxSizing: 'border-box'
    }}>
      <style>{`
        table { width: 100%; border-collapse: collapse; border: 1.5px solid black; }
        th, td { border: 1px solid black; padding: 4px 6px; text-align: left; }
      `}</style>

      {/* EN-TÊTE SANS LOGO */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '15px' }}>
        <div style={{ flex: 1, border: '1.5px solid black', padding: '10px' }}>
          <p style={{ fontWeight: 'bold', margin: '0 0 4px 0' }}>{company?.organisme_nom || 'Organisme Public'}</p>
          <p style={{ margin: '0 0 2px 0' }}>{company?.ordonnateur_adresse || 'Adresse de l\'administration'}</p>
          <p style={{ margin: 0 }}>Wilaya : {company?.wilaya || 'Alger'}</p>
        </div>
        <div style={{ flex: 1.5, border: '1.5px solid black', padding: '10px' }}>
          <p style={{ fontWeight: 'bold', margin: '0 0 8px 0', fontSize: '12px' }}>
            BULLETIN DE PAIE — {payroll.month && monthNames[payroll.month-1].toUpperCase()} {payroll.year}
          </p>
          <p style={{ margin: '0 0 2px 0' }}>Salarié : <span style={{ fontWeight: 'bold' }}>{(employee?.last_name || '').toUpperCase()} {employee?.first_name || ''}</span></p>
          <p style={{ margin: '0 0 2px 0' }}>Matricule : {employee?.matricule || '—'} | SS : {employee?.ss_number || '—'}</p>
          <p style={{ margin: 0 }}>Convention : {convention}</p>
        </div>
      </div>

      <div style={{ display: 'flex' }}>
        {/* TABLEAU PRINCIPAL DES CALCULS */}
        <table style={{ flex: 1, borderRight: 'none' }}>
          <thead>
            <tr style={{ backgroundColor: '#f2f2f2', fontWeight: 'bold', textAlign: 'center' }}>
              <th rowSpan={2}>Désignation</th>
              <th rowSpan={2} style={{ textAlign: 'center' }}>Nombre / Base</th>
              <th rowSpan={2} style={{ textAlign: 'center' }}>Taux %</th>
              <th colSpan={2} style={{ textAlign: 'center' }}>Montants</th>
              <th colSpan={2} style={{ textAlign: 'center' }}>Cotisations Patronales</th>
            </tr>
            <tr style={{ backgroundColor: '#f2f2f2', fontWeight: 'bold', textAlign: 'center' }}>
              <th style={{ textAlign: 'center' }}>À ajouter</th>
              <th style={{ textAlign: 'center' }}>À déduire</th>
              <th style={{ textAlign: 'center' }}>Taux</th>
              <th style={{ textAlign: 'center' }}>Montant</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ fontWeight: 'bold' }}>Salaire de Base</td>
              <td style={{ textAlign: 'right' }}>{payroll.sb?.toLocaleString()}</td>
              <td style={{ textAlign: 'center' }}>—</td>
              <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{payroll.sb?.toLocaleString()}</td>
              <td></td>
              <td style={{ textAlign: 'center' }}>—</td>
              <td style={{ textAlign: 'center' }}>—</td>
            </tr>
            <tr>
              <td>Indemnité d'Expérience (IEP)</td>
              <td style={{ textAlign: 'right' }}>{payroll.points_echelon || 0} pts</td>
              <td style={{ textAlign: 'right' }}>45,00</td>
              <td style={{ textAlign: 'right' }}>{payroll.iep?.toLocaleString()}</td>
              <td></td>
              <td style={{ textAlign: 'center' }}>—</td>
              <td style={{ textAlign: 'center' }}>—</td>
            </tr>
            {indemnities.map((ind, i) => (
              <tr key={i}>
                <td>{ind.name}</td>
                <td></td>
                <td></td>
                <td style={{ textAlign: 'right' }}>{ind.amount?.toLocaleString()}</td>
                <td></td>
                <td style={{ textAlign: 'center' }}>—</td>
                <td style={{ textAlign: 'center' }}>—</td>
              </tr>
            ))}
            <tr style={{ height: '100px' }}><td colSpan={7}></td></tr>
            <tr style={{ fontWeight: 'bold' }}>
              <td>CNAS Salariale (9%)</td>
              <td style={{ textAlign: 'right' }}>{payroll.gross_salary?.toLocaleString()}</td>
              <td style={{ textAlign: 'center' }}>9%</td>
              <td></td>
              <td style={{ textAlign: 'right' }}>{payroll.cnas?.toLocaleString()}</td>
              <td style={{ textAlign: 'center' }}>25%</td>
              <td style={{ textAlign: 'right' }}>{payroll.employer_cnas?.toLocaleString()}</td>
            </tr>
            <tr style={{ fontWeight: 'bold' }}>
              <td>IRG (Barème LF 2022)</td>
              <td style={{ textAlign: 'right' }}>{payroll.taxable?.toLocaleString()}</td>
              <td style={{ textAlign: 'center' }}>Barème</td>
              <td></td>
              <td style={{ textAlign: 'right' }}>{payroll.irg?.toLocaleString()}</td>
              <td></td>
              <td></td>
            </tr>
            {payroll.absence_days > 0 && (
              <tr style={{ fontWeight: 'bold', color: '#d32f2f' }}>
                <td>Absences injustifiées ({payroll.absence_days} j)</td>
                <td style={{ textAlign: 'right' }}>{(payroll.gross_salary/30).toFixed(2)}</td>
                <td style={{ textAlign: 'center' }}>—</td>
                <td></td>
                <td style={{ textAlign: 'right' }}>{( (payroll.gross_salary/30) * payroll.absence_days ).toLocaleString()}</td>
                <td></td>
                <td></td>
              </tr>
            )}
          </tbody>
        </table>

        {/* CALENDRIER LATÉRAL DROIT */}
        <table style={{ width: '100px' }}>
          <thead>
            <tr style={{ backgroundColor: '#f2f2f2', fontWeight: 'bold', textAlign: 'center' }}>
              <th>Jour</th>
              <th>Inc.</th>
            </tr>
          </thead>
          <tbody>
            {calendarDays.map((d, index) => (
              <tr key={index} style={{ height: '18.1px' }}>
                <td style={{ textAlign: 'center' }}>{d ? `${d.day}${d.label}` : ''}</td>
                <td style={{ textAlign: 'center', fontWeight: 'bold', color: d?.incident === 'JF' ? 'red' : 'inherit' }}>
                  {d?.incident || ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TOTAUX ET RÉCAPITULATIF */}
      <div style={{ marginTop: '15px' }}>
        <table style={{ width: '100%', border: '2px solid black' }}>
          <tbody>
            <tr style={{ backgroundColor: '#f2f2f2', fontWeight: 'bold' }}>
              <td style={{ width: '25%' }}>BRUT IMPOSABLE</td>
              <td style={{ width: '25%', textAlign: 'right' }}>{payroll.taxable?.toLocaleString()} DA</td>
              <td style={{ width: '25%' }}>NET À PAYER</td>
              <td style={{ width: '25%', fontSize: '16px', textAlign: 'right', textDecoration: 'underline' }}>
                {payroll.net_salary?.toLocaleString()} DA
              </td>
            </tr>
          </tbody>
        </table>
        <div style={{ padding: '10px', border: '1.5px solid black', borderTop: 'none' }}>
          <p style={{ fontWeight: 'bold', margin: '0 0 5px 0' }}>Arrêté la présente somme à la valeur de (en français) :</p>
          <p style={{ marginTop: '5px', fontSize: '12px', margin: 0 }}>{numberToWords(payroll.net_salary)}</p>
        </div>
      </div>

      <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'space-between' }}>
        <p>Date de virement : 20/{(payroll?.month || 1).toString().padStart(2,'0')}/{payroll.year}</p>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 60px 0' }}>
            CACHET ET SIGNATURE DE L'EMPLOYEUR
          </p>
        </div>
      </div>
    </div>
  );
};

export default BulletinPaiePrint;
