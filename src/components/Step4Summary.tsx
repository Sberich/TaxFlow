import { useState } from 'react';
import type { TaxFormData, IndividualTaxSummary, IncomeDetails, DeductionDetails } from '../types';
import { GAS_URL } from '../config';

interface Props {
  formData: TaxFormData;
  onChangeFilingStatus?: (status: 'แยกยื่น' | 'รวมคำนวณ') => void;
  apiToken: string;
  onApiTokenChange: (token: string) => void;
}

const incomeLabels: Record<string, string> = {
  section40_1: 'เงินเดือน โบนัส (40(1))',
  section40_2: 'รับจ้าง ฟรีแลนซ์ (40(2))',
  section40_3: 'ค่าลิขสิทธิ์ (40(3))',
  section40_4: 'ดอกเบี้ย ปันผล (40(4))',
  section40_5: 'ค่าเช่า (40(5))',
  section40_6: 'วิชาชีพอิสระ (40(6))',
  section40_7: 'รับเหมา (40(7))',
  section40_8: 'ธุรกิจอื่นๆ (40(8))',
  withholdingTax: 'ภาษีหัก ณ ที่จ่าย'
};

const deductionLabels: Record<string, string> = {
  personal: 'ลดหย่อนส่วนตัว',
  spouse: 'ลดหย่อนคู่สมรส',
  children: 'ลดหย่อนบุตร',
  parents: 'ดูแลบิดามารดา',
  disabled: 'ดูแลผู้พิการ',
  lifeInsurance: 'เบี้ยประกันชีวิต',
  healthInsurance: 'เบี้ยประกันสุขภาพ',
  parentsHealthInsurance: 'ประกันสุขภาพบิดามารดา',
  providentFund: 'กองทุนสำรองเลี้ยงชีพ/กบข.',
  ssf: 'กองทุน SSF',
  rmf: 'กองทุน RMF',
  thaiEsg: 'กองทุน ThaiESG',
  thaiEsgX: 'กองทุน ThaiESGX (ลงทุนใหม่)',
  socialSecurity: 'เงินสมทบประกันสังคม',
  homeLoanInterest: 'ดอกเบี้ยกู้ยืมเพื่อที่อยู่อาศัย',
  educationDonations: 'บริจาคการศึกษา/รพ. (ยอดจ่ายจริง x2)',
  donations: 'เงินบริจาคทั่วไป',
  politicalDonation: 'บริจาคพรรคการเมือง',
  easyEReceipt: 'Easy E-Receipt'
};

const formatTaxId = (raw?: string): string => {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length !== 13) return raw || '-';
  return `${digits[0]}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits[12]}`;
};

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(amount);

const formatBahtPlain = (amount: number): string =>
  new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 }).format(amount);

const Step4Summary = ({ formData, onChangeFilingStatus, apiToken, onApiTokenChange }: Props) => {
  const { summary, personalInfo } = formData;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const isMarried = personalInfo.maritalStatus === 'สมรส';
  const isCombined = isMarried && personalInfo.filingStatus === 'รวมคำนวณ';
  const printDate = new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date());

  const handleSubmit = async () => {
    const trimmedPin = apiToken.trim();
    if (trimmedPin.length < 4) {
      setSubmitStatus('error');
      setErrorMessage('กรุณากรอกรหัสผ่านส่วนตัว (PIN) อย่างน้อย 4 ตัวอักษร');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('');
    try {
      const response = await fetch(GAS_URL, {
        method: 'POST',
        body: JSON.stringify({ ...formData, pin: trimmedPin }),
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
      }

      const text = await response.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch {
        throw new Error('Invalid JSON response from server');
      }

      if (result.status === 'success') {
        setSubmitStatus('success');
      } else {
        setSubmitStatus('error');
        setErrorMessage(result.message || 'Unknown server error');
      }
    } catch (error: any) {
      console.error('Error submitting data:', error);
      setSubmitStatus('error');
      setErrorMessage(error.message || error.toString());
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderOptimizerCard = () => {
    const comp = summary.comparison;
    if (!isMarried || !comp) return null;

    const currentStatus = personalInfo.filingStatus;
    const canSwitch =
      onChangeFilingStatus && comp.recommended !== 'เท่ากัน' && comp.recommended !== currentStatus;

    return (
      <div className="optimizer-card">
        <div className="optimizer-header">
          <h3 className="optimizer-title">เปรียบเทียบวิธีที่ประหยัดภาษีที่สุด (Tax Optimizer)</h3>
          <span className="optimizer-badge">
            {comp.recommended === 'เท่ากัน'
              ? 'ภาษีเท่ากันทั้งสองวิธี'
              : `แนะนำ: ${comp.recommended === 'รวมคำนวณ' ? 'ยื่นรวม' : 'แยกยื่น'} (ประหยัด ${formatCurrency(comp.savings)})`}
          </span>
        </div>

        <div className="optimizer-grid">
          <div className={`optimizer-option ${comp.recommended === 'แยกยื่น' ? 'recommended' : ''}`}>
            <div className="help-text">แยกยื่น (ภาษีที่คำนวณได้รวม)</div>
            <div className="optimizer-amount">{formatCurrency(comp.separateTaxCalculated)}</div>
            <div className="help-text-sm">
              หลังหัก ณ ที่จ่าย: {comp.separateTotalTax > 0 ? `ชำระเพิ่ม ${formatCurrency(comp.separateTotalTax)}` : comp.separateTotalTax < 0 ? `ขอคืน ${formatCurrency(Math.abs(comp.separateTotalTax))}` : '0.00 บาท'}
            </div>
            {currentStatus === 'แยกยื่น' && <div className="optimizer-current-tag">วิธีที่เลือกอยู่</div>}
          </div>

          <div className={`optimizer-option ${comp.recommended === 'รวมคำนวณ' ? 'recommended' : ''}`}>
            <div className="help-text">ยื่นรวม (ภาษีที่คำนวณได้)</div>
            <div className="optimizer-amount">{formatCurrency(comp.combinedTaxCalculated)}</div>
            <div className="help-text-sm">
              หลังหัก ณ ที่จ่าย: {comp.combinedTotalTax > 0 ? `ชำระเพิ่ม ${formatCurrency(comp.combinedTotalTax)}` : comp.combinedTotalTax < 0 ? `ขอคืน ${formatCurrency(Math.abs(comp.combinedTotalTax))}` : '0.00 บาท'}
            </div>
            {currentStatus === 'รวมคำนวณ' && <div className="optimizer-current-tag">วิธีที่เลือกอยู่</div>}
          </div>
        </div>

        {canSwitch && (
          <div className="text-center" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="btn btn-primary no-print"
              onClick={() => onChangeFilingStatus(comp.recommended as 'แยกยื่น' | 'รวมคำนวณ')}
            >
              สลับไปใช้แบบ{comp.recommended === 'รวมคำนวณ' ? 'ยื่นรวม' : 'แยกยื่น'}
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderBracketSection = (data: IndividualTaxSummary) => {
    const brackets = data.brackets ?? [];
    if (brackets.length === 0) return null;

    const maxTaxable = Math.max(1, ...brackets.map((b) => b.taxableAmount));
    const marginalRate = data.marginalRate ?? 0;
    const topBracketExcess = data.topBracketExcess ?? 0;
    const potentialSaving = topBracketExcess * marginalRate;
    const isMinTax = data.taxMethod === 'minimum_0_5';

    return (
      <div className="bracket-section">
        <div className="bracket-title">ตารางขั้นบันไดภาษี (0% – 35%)</div>
        <div className="bracket-list">
          {brackets.map((b) => {
            const isActive = b.taxableAmount > 0;
            const widthPct = isActive ? Math.min(100, Math.max(4, (b.taxableAmount / maxTaxable) * 100)) : 0;
            return (
              <div key={b.label} className={`bracket-row ${isActive ? 'active' : 'inactive'}`}>
                <div className="bracket-range">{b.label}</div>
                <div className="bracket-rate">{Math.round(b.rate * 100)}%</div>
                <div className="bracket-bar-track" aria-hidden="true">
                  <div className="bracket-bar-fill" style={{ width: `${widthPct}%` }} />
                </div>
                <div className="bracket-tax">{b.taxAmount > 0 ? formatBahtPlain(b.taxAmount) : '-'}</div>
              </div>
            );
          })}
        </div>

        <div className={`insight-box ${isMinTax ? 'warning' : ''}`}>
          {isMinTax ? (
            <>
              <strong>หมายเหตุมาตรา 48(2):</strong> ยอดภาษีคำนวณจากเกณฑ์ภาษีขั้นต่ำ 0.5% ({formatCurrency(data.minimumTax05 ?? 0)})
              ซึ่งสูงกว่าวิธีขั้นบันได ({formatCurrency(data.progressiveTax ?? 0)}) ดังนั้นการซื้อค่าลดหย่อนส่วนตัวเพิ่มเติมจะไม่สามารถลดภาษีให้ต่ำกว่ายอดขั้นต่ำนี้ได้
            </>
          ) : marginalRate > 0 && topBracketExcess > 0 ? (
            <>
              <strong>มุมมองวางแผนภาษี:</strong> คุณอยู่ฐานภาษีสูงสุด <strong>{Math.round(marginalRate * 100)}%</strong> — หากลดหย่อนเพิ่มได้อีกไม่เกิน{' '}
              <strong>{formatBahtPlain(topBracketExcess)} บาท</strong> จะช่วยประหยัดภาษีได้สูงสุด{' '}
              <strong>{formatCurrency(potentialSaving)}</strong>
            </>
          ) : (
            <>
              <strong>สถานะภาษี:</strong> เงินได้สุทธิอยู่ในเกณฑ์ยกเว้นภาษี (ไม่เกิน 150,000 บาท)
            </>
          )}
        </div>
      </div>
    );
  };

  const renderSummaryCard = (title: string, data: IndividualTaxSummary, taxpayerData?: IndividualTaxSummary, spouseData?: IndividualTaxSummary) => {
    const isMinTax = data.taxMethod === 'minimum_0_5';
    return (
      <div className="summary-card-block" style={{ marginBottom: '2rem', padding: '1.5rem', background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--card-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h3 className="section-title" style={{ borderBottom: '2px solid var(--primary-color)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>{title}</h3>

        <div className="tax-metrics-row">
          <span className="metric-pill">
            อัตราภาษีเฉลี่ย: <strong>{(data.effectiveRate ?? 0).toFixed(2)}%</strong>
          </span>
          <span className="metric-pill">
            ฐานภาษีสูงสุด: <strong>{Math.round((data.marginalRate ?? 0) * 100)}%</strong>
          </span>
          {isMinTax && (
            <span className="metric-pill warning">
              วิธีที่ 2: ภาษีขั้นต่ำ 0.5% (มาตรา 48(2))
            </span>
          )}
        </div>

        {isMinTax && (
          <div className="method-alert-box" role="note">
            เงินได้ประเภทอื่นนอกจาก 40(1) รวม {formatCurrency(data.non40_1Income ?? 0)} × 0.5% ={' '}
            <strong>{formatCurrency(data.minimumTax05 ?? 0)}</strong> (สูงกว่าภาษีขั้นบันได{' '}
            {formatCurrency(data.progressiveTax ?? 0)}) จึงต้องใช้วิธีที่ 2 ตามมาตรา 48(2)
          </div>
        )}
        
        <div className="summary-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ padding: '1rem', background: 'var(--background-start)', borderRadius: '8px', border: '1px solid var(--card-border)', textAlign: 'center' }}>
            <div className="help-text" style={{ marginBottom: '0.5rem' }}>เงินได้ทั้งหมด</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)' }}>{formatCurrency(data.totalIncome)}</div>
            {taxpayerData && spouseData && (
              <div className="help-text-sm" style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span>ผู้ยื่น: {formatCurrency(taxpayerData.totalIncome)}</span>
                <span>คู่สมรส: {formatCurrency(spouseData.totalIncome)}</span>
              </div>
            )}
          </div>
          <div style={{ padding: '1rem', background: 'var(--background-start)', borderRadius: '8px', border: '1px solid var(--card-border)', textAlign: 'center' }}>
            <div className="help-text" style={{ marginBottom: '0.5rem' }}>หักค่าใช้จ่าย</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)' }}>{formatCurrency(data.totalExpense)}</div>
            {taxpayerData && spouseData && (
              <div className="help-text-sm" style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span>ผู้ยื่น: {formatCurrency(taxpayerData.totalExpense)}</span>
                <span>คู่สมรส: {formatCurrency(spouseData.totalExpense)}</span>
              </div>
            )}
          </div>
          <div style={{ padding: '1rem', background: 'var(--background-start)', borderRadius: '8px', border: '1px solid var(--card-border)', textAlign: 'center' }}>
            <div className="help-text" style={{ marginBottom: '0.5rem' }}>ลดหย่อน & เงินยกเว้น</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)' }}>{formatCurrency(data.totalDeductions)}</div>
            {taxpayerData && spouseData && (
              <div className="help-text-sm" style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span>ผู้ยื่น: {formatCurrency(taxpayerData.totalDeductions)}</span>
                <span>คู่สมรส: {formatCurrency(spouseData.totalDeductions)}</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <h4 className="help-text" style={{ margin: 0, fontSize: '1rem' }}>เงินได้สุทธิเพื่อคำนวณภาษี</h4>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--primary-color)', margin: '0.5rem 0' }}>
            {formatCurrency(data.netIncome)}
          </div>
          <div className="help-text-sm">
            ภาษีที่คำนวณได้: {formatCurrency(data.taxCalculated)} · หัก ณ ที่จ่าย: {formatCurrency(data.withholdingTax)}
          </div>
        </div>

        <div style={{ padding: '1rem', background: data.totalTax > 0 ? '#fff1f2' : 'var(--background-start)', borderRadius: '8px', border: `1px solid ${data.totalTax > 0 ? '#fecdd3' : 'var(--card-border)'}`, textAlign: 'center' }}>
          <h4 style={{ margin: 0, color: data.totalTax > 0 ? 'var(--error-color)' : 'var(--secondary-color)', fontSize: '1.1rem' }}>
            {data.totalTax > 0
              ? 'ภาษีที่ต้องชำระเพิ่มเติม'
              : data.totalTax < 0
                ? 'ภาษีที่ชำระไว้เกิน (ขอคืนได้)'
                : 'ไม่มีภาษีที่ต้องชำระเพิ่มเติม'}
          </h4>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: data.totalTax > 0 ? 'var(--error-color)' : 'var(--secondary-color)', margin: '0.5rem 0' }}>
            {formatCurrency(Math.abs(data.totalTax))}
          </div>
        </div>

        {renderBracketSection(data)}

        {data.capNotices && data.capNotices.length > 0 && (
          <div className="cap-notice-box" role="note">
            <div className="cap-notice-title">หมายเหตุ: ระบบปรับยอดตามเพดานกฎหมายอัตโนมัติ</div>
            <ul className="cap-notice-list">
              {data.capNotices.map((notice) => (
                <li key={notice}>{notice}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  const renderDetailRow = (label: string, taxpayerVal: number, spouseVal: number, showSpouseCol: boolean) => {
    const tp = Number(taxpayerVal) || 0;
    const sp = Number(spouseVal) || 0;
    if (tp === 0 && (!showSpouseCol || sp === 0)) return null;
    return (
      <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid var(--card-border)', fontSize: '0.85rem' }}>
        <div style={{ flex: showSpouseCol ? 1.5 : 2, color: 'var(--text-main)' }}>{label}</div>
        <div style={{ flex: 1, textAlign: 'right', color: tp ? 'var(--text-main)' : 'var(--text-muted)' }}>{tp ? formatCurrency(tp) : '-'}</div>
        {showSpouseCol && (
          <div style={{ flex: 1, textAlign: 'right', color: sp ? 'var(--text-main)' : 'var(--text-muted)' }}>{sp ? formatCurrency(sp) : '-'}</div>
        )}
      </div>
    );
  };

  const renderDetailedBreakdown = () => {
    return (
      <div style={{ marginBottom: '2.5rem' }}>
        <h3 className="section-title" style={{ borderBottom: '2px solid var(--primary-color)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>รายละเอียดข้อมูลที่กรอก</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem' }}>
          {/* Income Box */}
          <div className="summary-card-block" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '12px', padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
            <h4 style={{ color: 'var(--primary-color)', margin: '0 0 1rem 0', fontSize: '1.05rem' }}>รายได้ (Income)</h4>
            <div style={{ display: 'flex', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '0.5rem' }}>
              <div style={{ flex: isMarried ? 1.5 : 2 }}>รายการ</div>
              <div style={{ flex: 1, textAlign: 'right' }}>{isMarried ? 'ผู้ยื่น' : 'จำนวนเงิน'}</div>
              {isMarried && <div style={{ flex: 1, textAlign: 'right' }}>คู่สมรส</div>}
            </div>
            {Object.entries(incomeLabels).map(([key, label]) => 
              renderDetailRow(label, formData.incomes.taxpayer[key as keyof IncomeDetails] || 0, formData.incomes.spouse[key as keyof IncomeDetails] || 0, isMarried)
            )}
          </div>

          {/* Deductions Box */}
          <div className="summary-card-block" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: '12px', padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
            <h4 style={{ color: 'var(--primary-color)', margin: '0 0 1rem 0', fontSize: '1.05rem' }}>ลดหย่อน & เงินยกเว้น</h4>
            <div style={{ display: 'flex', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', borderBottom: '1px solid var(--card-border)', paddingBottom: '0.5rem' }}>
              <div style={{ flex: isMarried ? 1.5 : 2 }}>รายการ</div>
              <div style={{ flex: 1, textAlign: 'right' }}>{isMarried ? 'ผู้ยื่น' : 'จำนวนเงิน'}</div>
              {isMarried && <div style={{ flex: 1, textAlign: 'right' }}>คู่สมรส</div>}
            </div>
            {Object.entries(deductionLabels).map(([key, label]) => 
              renderDetailRow(label, formData.deductions.taxpayer[key as keyof DeductionDetails] || 0, formData.deductions.spouse[key as keyof DeductionDetails] || 0, isMarried)
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="print-only-header">
        <div className="print-title">ใบสรุปการคำนวณภาษีเงินได้บุคคลธรรมดา (ภ.ง.ด.90) — TaxFlow TH</div>
        <div className="print-meta-grid">
          <div><strong>ผู้มีเงินได้:</strong> {`${personalInfo.firstName} ${personalInfo.lastName}`.trim() || '-'}</div>
          <div><strong>เลขประจำตัวผู้เสียภาษี:</strong> {formatTaxId(personalInfo.taxId)}</div>
          <div><strong>สถานภาพ:</strong> {personalInfo.maritalStatus} {isMarried ? `(${personalInfo.filingStatus === 'รวมคำนวณ' ? 'ยื่นรวม' : 'แยกยื่น'})` : ''}</div>
          {isMarried && (
            <div><strong>คู่สมรส:</strong> {`${personalInfo.spouseFirstName || ''} ${personalInfo.spouseLastName || ''}`.trim() || '-'}</div>
          )}
          <div><strong>วันที่พิมพ์:</strong> {printDate}</div>
        </div>
      </div>

      <h2>4. สรุปผลการคำนวณภาษี</h2>

      {renderOptimizerCard()}
      
      {renderDetailedBreakdown()}

      {isCombined && summary.combined ? (
        renderSummaryCard('สรุปยอดรวม (ยื่นร่วมกัน)', summary.combined, summary.taxpayer, summary.spouse)
      ) : (
        <>
          {renderSummaryCard(`สรุปยอด ผู้มีเงินได้ (${personalInfo.firstName || 'ไม่ระบุชื่อ'})`, summary.taxpayer)}
          {isMarried && summary.spouse && renderSummaryCard(`สรุปยอด คู่สมรส (${personalInfo.spouseFirstName || 'ไม่ระบุชื่อ'})`, summary.spouse)}
        </>
      )}

      <div className="text-center no-print" style={{ marginTop: '2rem', padding: '1rem', borderTop: '1px solid var(--card-border)' }}>
        
        {submitStatus === 'success' && (
          <div style={{ color: 'var(--secondary-color)', marginBottom: '1rem', fontWeight: 500 }}>
            ✅ บันทึกข้อมูลลง Google Sheets เรียบร้อยแล้ว
          </div>
        )}
        
        {submitStatus === 'error' && (
          <div style={{ color: 'var(--error-color)', marginBottom: '1rem', fontWeight: 500 }}>
            ❌ เกิดข้อผิดพลาดในการบันทึกข้อมูล: {errorMessage}
          </div>
        )}

        <div style={{ maxWidth: '340px', margin: '0 auto 1rem', textAlign: 'left' }}>
          <label htmlFor="summaryApiToken" className="help-text">รหัสผ่านส่วนตัว (PIN อย่างน้อย 4 ตัว)</label>
          <input
            id="summaryApiToken"
            type="password"
            autoComplete="off"
            value={apiToken}
            onChange={(e) => {
              onApiTokenChange(e.target.value);
              if (submitStatus === 'error') setSubmitStatus('idle');
            }}
            placeholder="ตั้งเองได้เมื่อบันทึกครั้งแรก"
          />
          <div className="help-text-sm" style={{ marginTop: '0.25rem' }}>
            ใช้ PIN เดิมเพื่อดึงหรือแก้ไขข้อมูลของคุณในครั้งถัดไป
          </div>
        </div>

        <div className="summary-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => window.print()}
          >
            พิมพ์ / บันทึก PDF
          </button>

          <button 
            type="button"
            className="btn btn-primary" 
            onClick={handleSubmit}
            disabled={isSubmitting || submitStatus === 'success'}
          >
            {isSubmitting ? 'กำลังบันทึกข้อมูล...' : submitStatus === 'success' ? 'บันทึกสำเร็จ' : 'บันทึกข้อมูลลง Google Sheets'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Step4Summary;
