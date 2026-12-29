import { useState, useEffect, useMemo } from 'react';
import Step1Personal from './components/Step1Personal';
import Step2Income from './components/Step2Income';
import Step3Deduction from './components/Step3Deduction';
import Step4Summary from './components/Step4Summary';
import type { TaxFormData } from './types';
import { calculateTax } from './utils/taxCalculator';
import { initialData, normalizeFormData } from './utils/formData';

const STEP_LABELS: Record<number, string> = {
  1: 'ขั้นตอนที่ 1 ข้อมูลส่วนตัวและสถานภาพ',
  2: 'ขั้นตอนที่ 2 รายได้พึงประเมิน',
  3: 'ขั้นตอนที่ 3 รายการลดหย่อน',
  4: 'ขั้นตอนที่ 4 สรุปผลการคำนวณภาษี',
};

function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [apiToken, setApiToken] = useState<string>(() => {
    try {
      return sessionStorage.getItem('taxflowApiToken') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      if (apiToken) {
        sessionStorage.setItem('taxflowApiToken', apiToken);
      } else {
        sessionStorage.removeItem('taxflowApiToken');
      }
    } catch {
      // ignore storage errors
    }
  }, [apiToken]);

  const [formData, setFormData] = useState<TaxFormData>(() => {
    try {
      const savedData = localStorage.getItem('taxFormDataV2');
      if (savedData) {
        return normalizeFormData(JSON.parse(savedData));
      }
    } catch {
      return initialData;
    }
    return initialData;
  });

  const computedSummary = useMemo(
    () =>
      calculateTax(
        formData.incomes,
        formData.deductions,
        formData.personalInfo.filingStatus,
        formData.personalInfo.maritalStatus
      ),
    [
      formData.incomes,
      formData.deductions,
      formData.personalInfo.filingStatus,
      formData.personalInfo.maritalStatus,
    ]
  );

  useEffect(() => {
    try {
      localStorage.setItem('taxFormDataV2', JSON.stringify(formData));
    } catch {
      // ignore storage quota or private mode errors
    }
  }, [formData]);

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const updateData = <K extends keyof TaxFormData>(section: K, data: Partial<TaxFormData[K]>) => {
    setFormData(prev => ({
      ...prev,
      [section]: { ...prev[section], ...data }
    }));
  };

  const loadFullData = (data: TaxFormData) => {
    setFormData(normalizeFormData(data));
  };

  const resetData = () => {
    setFormData(initialData);
    setCurrentStep(1);
  };

  return (
    <div className="glass-card">
      <div className="text-center mb-4">
        <h1 className="app-title">
          <img src="/logo.svg" alt="TaxFlow Logo" className="app-logo" />
          TaxFlow
        </h1>
        <p className="app-subtitle">คำนวณภาษีเงินได้บุคคลธรรมดา (ภ.ง.ด.90)</p>
      </div>

      <nav className="wizard-header" aria-label="ขั้นตอนการกรอกข้อมูลภาษี">
        {[1, 2, 3, 4].map(step => (
          <button
            key={step}
            type="button"
            aria-label={STEP_LABELS[step]}
            aria-current={currentStep === step ? 'step' : undefined}
            className={`step-indicator ${currentStep === step ? 'active' : ''} ${currentStep > step ? 'completed' : ''}`}
            onClick={() => setCurrentStep(step)}
          >
            {step}
          </button>
        ))}
      </nav>

      <div className="wizard-content">
        {currentStep === 1 && (
          <Step1Personal
            data={formData.personalInfo}
            updateData={(data) => updateData('personalInfo', data)}
            loadFullData={loadFullData}
            resetData={resetData}
            apiToken={apiToken}
            onApiTokenChange={setApiToken}
          />
        )}
        {currentStep === 2 && (
          <Step2Income data={formData.incomes} updateData={(data) => updateData('incomes', data)} maritalStatus={formData.personalInfo.maritalStatus} />
        )}
        {currentStep === 3 && (
          <Step3Deduction data={formData.deductions} updateData={(data) => updateData('deductions', data)} maritalStatus={formData.personalInfo.maritalStatus} />
        )}
        {currentStep === 4 && (
          <Step4Summary
            formData={{ ...formData, summary: computedSummary }}
            onChangeFilingStatus={(filingStatus) => updateData('personalInfo', { filingStatus })}
            apiToken={apiToken}
            onApiTokenChange={setApiToken}
          />
        )}
      </div>

      <div className="wizard-actions">
        {currentStep > 1 ? (
          <button type="button" className="btn btn-secondary" onClick={handlePrev}>ย้อนกลับ</button>
        ) : (
          <div></div>
        )}
        
        {currentStep < 4 && (
          <button type="button" className="btn btn-primary" onClick={handleNext}>ถัดไป</button>
        )}
      </div>
    </div>
  );
}

export default App;
