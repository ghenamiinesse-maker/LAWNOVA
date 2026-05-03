import React from 'react';

interface Props {
  mission: any;
  employee: any;
  companySettings: any;
}

const OrdreMissionPrint: React.FC<Props> = ({ mission, employee, companySettings }) => {
  return (
    <div id="om-print-container" style={{ 
      position: 'absolute', 
      left: '-9999px', 
      top: 0, 
      zIndex: -1,
      pointerEvents: 'none'
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&display=swap');
        
        .om-print-wrapper {
          background: #f0f0f0;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .a4-page {
          width: 794px;
          height: 1123px;
          padding: 50px 60px;
          background: white;
          font-family: 'Amiri', Arial, serif;
          position: relative;
          box-sizing: border-box;
          color: black;
          direction: rtl;
          display: flex;
          flex-direction: column;
          box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }

        .header-section { text-align: center; margin-bottom: 20px; }
        .republique { font-size: 18px; font-weight: bold; margin-bottom: 5px; }
        .annexe { font-size: 14px; margin-bottom: 5px; }
        
        .main-title { 
          text-align: center; 
          font-size: 28px; 
          font-weight: bold; 
          margin: 40px 0;
          text-decoration: underline;
          text-underline-offset: 8px;
        }

        .org-header { font-size: 16px; margin-bottom: 40px; }

        .service-stamp-box {
          border: 1.5px solid black;
          width: 220px;
          height: 110px;
          padding: 10px;
          text-align: center;
          font-size: 14px;
          margin-right: auto;
          margin-bottom: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1.6;
        }

        .content-body { flex: 1; }

        .field-line { 
          margin-bottom: 18px; 
          font-size: 17px; 
          line-height: 1.8;
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
        }
        
        .label { font-weight: bold; margin-left: 8px; white-space: nowrap; }
        .dots { flex: 1; border-bottom: 1px dotted #000; min-width: 50px; padding: 0 5px; color: #333; }
        .static-label { color: #666; font-size: 13px; font-style: italic; width: 100%; text-align: center; margin-top: -10px; margin-bottom: 15px; }

        .footer-date { margin-top: 40px; text-align: left; padding-left: 100px; font-size: 16px; }
        .signature-area { margin-top: 60px; text-align: center; font-weight: bold; font-size: 18px; }

        /* VERSO STYLES */
        .verso-title { text-align: center; font-weight: bold; font-size: 16px; margin-bottom: 15px; }
        
        .grid-table { 
          width: 100%; 
          border: 1.5px solid black; 
          border-collapse: collapse; 
          margin-bottom: 20px;
        }
        .grid-table th, .grid-table td { 
          border: 1px solid black; 
          padding: 8px; 
          text-align: center; 
          font-size: 13px;
        }
        .grid-table th { background: #f8f8f8; font-weight: bold; }

        .table-divider { 
          background: #eee; 
          font-weight: bold; 
          text-align: center; 
          padding: 8px; 
          border: 1.5px solid black; 
          font-size: 16px;
          margin-bottom: -1.5px;
        }

        .summary-section { margin-top: 30px; border-top: 1px solid #ccc; pt: 20px; }
        
        .sign-box-container { 
          display: flex; 
          justify-content: space-between; 
          margin-top: 50px; 
          gap: 40px;
        }
        .sign-box { 
          flex: 1; 
          text-align: center; 
          font-weight: bold;
        }
      `}</style>

      <div className="om-print-wrapper">
        {/* PAGE 1: RECTO */}
        <div className="a4-page" lang="ar" dir="rtl">
          <div className="header-section">
            <div className="annexe">الملحق</div>
            <div className="republique">الجمهورية الجزائرية الديمقراطية الشعبية</div>
          </div>

          <div className="org-header">
            وزارة / مؤسسة / هيئة : <strong>{companySettings.organisme_nom || '................................'}</strong>
          </div>

          <div className="service-stamp-box">
             تعيين المصلحة<br/>المؤهلة لإصدار<br/>الأمر بمهمة
          </div>

          <div className="main-title">أمر بمهمة</div>

          <div className="content-body">
            <div className="field-line">
              <span className="label">رقم :</span>
              <span className="dots">{mission.numero || '................................'}</span>
            </div>

            <div className="field-line">
              <span className="label">إن السيد (ة) :</span>
              <span className="dots">{companySettings.ordonnateur_nom || '................................'}</span>
            </div>
            <div className="static-label">(تحديد مسؤول المصلحة الذي أصدر الأمر بالمهمة)</div>

            <div className="field-line">
              <span className="label">يأمر السيد (ة) :</span>
              <span className="dots">{employee.last_name_ar || employee.last_name} {employee.first_name_ar || employee.first_name}</span>
            </div>

            <div style={{ display: 'flex', gap: '30px' }}>
              <div className="field-line" style={{ flex: 1 }}>
                <span className="label">المنصب :</span>
                <span className="dots">{employee.position || employee.post}</span>
              </div>
              <div className="field-line" style={{ flex: 1.5 }}>
                <span className="label">التابع (ة) لـ (مكان العمل : المصلحة، المديرية) :</span>
                <span className="dots">{employee.service || '................................'}</span>
              </div>
            </div>

            <div className="field-row" style={{ display: 'flex', gap: '20px' }}>
              <div className="field-line" style={{ flex: 1 }}>
                <span className="label">بالذهاب في مهمة من :</span>
                <span className="dots">{companySettings.wilaya || '................'}</span>
              </div>
              <div className="field-line" style={{ flex: 1 }}>
                <span className="label">إلى :</span>
                <span className="dots">{mission.destination || '................'}</span>
              </div>
              <span className="label" style={{ fontSize: '13px' }}>(تحديد دقيق)</span>
            </div>

            <div className="field-line">
              <span className="label">الموضوع الكامل للمهمة :</span>
              <span className="dots">{mission.subject || mission.motif || '................................'}</span>
            </div>

            <div className="field-line">
              <span className="label">وسائل النقل :</span>
              <span className="dots">{mission.transport || '................................'}</span>
            </div>

            <div style={{ display: 'flex', gap: '20px' }}>
              <div className="field-line" style={{ flex: 1 }}>
                <span className="label">تاريخ الذهاب :</span>
                <span className="dots">{mission.date_depart || '................'}</span>
              </div>
              <div className="field-line" style={{ flex: 1 }}>
                <span className="label">تاريخ الرجوع :</span>
                <span className="dots">{mission.date_retour || '................'}</span>
              </div>
            </div>

            <div style={{ marginTop: '30px', fontSize: '16px', lineHeight: '1.6' }}>
              يرجى من السلطات المدنية والعسكرية أن تسهل للسيد (ة) في أداء مهمته (ها)
            </div>

            <div className="field-line" style={{ marginTop: '20px' }}>
              <span className="label">وثيقة الهوية :</span>
              <span className="dots">
                {employee.national_id || '................'} المسلّمة في .................... بـ: ....................
              </span>
            </div>
          </div>

          <div className="footer-date">
             في .................... بتاريخ ....................
          </div>

          <div className="signature-area">
             مسؤول المصلحة الذي أصدر الأمر بالمهمة
          </div>
        </div>

        {/* PAGE 2: VERSO */}
        <div className="a4-page" lang="ar" dir="rtl">
          <div className="verso-title">خانة مخصصة للتأشيرات (1)</div>
          
          <table className="grid-table">
            <thead>
              <tr>
                <th style={{ width: '50%' }}>تاريخ ووقت الوصول</th>
                <th style={{ width: '50%' }}>تاريخ ووقت الخروج</th>
              </tr>
            </thead>
            <tbody>
               <tr style={{ height: '70px' }}><td></td><td></td></tr>
            </tbody>
          </table>

          <div style={{ margin: '20px 0', fontSize: '15px' }}>
             <div className="field-line">
               <span className="label">تسبيق محصل عند الذهاب - حصل على مبلغ :</span>
               <span className="dots">................................</span>
             </div>
             <div className="field-line">
               <span className="label">بعنوان تسبيق تبعا لكشف الحساب رقم :</span>
               <span className="dots">................................</span>
               <span className="label">لهذا اليوم</span>
               <span className="dots">................................</span>
             </div>
             <div className="field-line">
               <span className="label">بـ :</span>
               <span className="dots">................................</span>
               <span className="label">في :</span>
               <span className="dots">................................</span>
             </div>
          </div>

          <div className="table-divider">تنفيذ التنقل</div>
          
          <table className="grid-table">
            <thead>
              <tr>
                <th rowSpan={2} style={{ width: '100px' }}>الوجهات</th>
                <th colSpan={2}>الذهاب من الموقع</th>
                <th colSpan={2}>الوصول إلى الوجهة</th>
                <th colSpan={2}>العودة إلى الموقع</th>
                <th colSpan={2}>الوصول إلى الموقع</th>
                <th rowSpan={2} style={{ width: '80px' }}>وسيلة النقل</th>
              </tr>
              <tr>
                <th>التاريخ</th><th>الساعة</th>
                <th>التاريخ</th><th>الساعة</th>
                <th>التاريخ</th><th>الساعة</th>
                <th>التاريخ</th><th>الساعة</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4].map(i => (
                <tr key={i} style={{ height: '55px' }}>
                  <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="summary-section">
            <div className="field-line">
               <span className="label">مجموع مدة التنقل : </span> 
               <span className="dots">..................</span>
               <span className="label">أيام</span>
               <span className="dots">..................</span>
               <span className="label">ساعات</span>
            </div>
            
            <div className="field-line">
               <span className="label">عدد الليالي في ضيافة المصلحة المستقبلة : </span> 
               <span className="dots">..................</span>
            </div>
          </div>

          <div className="sign-box-container">
            <div className="sign-box">
              إن السيد / السيدة : .................... يشهد بصحة البيانات المسجلة أعلاه<br/><br/>الإمضاء
            </div>
            <div className="sign-box">
              يثبت حقيقة الخدمة وصحة المعلومات المسجلة أعلاه<br/><br/>الإمضاء
            </div>
          </div>
          
          <div style={{ marginTop: 'auto', fontSize: '11px', color: '#666', fontStyle: 'italic' }}>
            (1) الهيئة أو المصلحة المستقبلة.<br/>
            ملاحظة : يجب على كل إدارة أو مؤسسة أو هيئة ملء الخانة المناسبة.
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrdreMissionPrint;
