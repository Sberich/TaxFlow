import type { TaxFormData, IncomeDetails, DeductionDetails, PersonalInfo } from '../types';
import { calculateTax } from './taxCalculator';

export const emptyIncome: IncomeDetails = {
  section40_1: 0,
  section40_2: 0,
  section40_3: 0,
  section40_4: 0,
  section40_5: 0,
  section40_6: 0,
  section40_7: 0,
  section40_8: 0,
  expense40_1_2: 0,
  expense40_3: 0,
  expense40_5: 0,
  expense40_6: 0,
  expense40_7: 0,
  expense40_8: 0,
  withholdingTax: 0,
};

export const emptyDeduction: DeductionDetails = {
  personal: 60000,
  spouse: 0,
  children: 0,
  parents: 0,
  disabled: 0,
  lifeInsurance: 0,
  healthInsurance: 0,
  parentsHealthInsurance: 0,
  providentFund: 0,
  ssf: 0,
  rmf: 0,
  thaiEsg: 0,
  thaiEsgX: 0,
  socialSecurity: 0,
  homeLoanInterest: 0,
  educationDonations: 0,
  donations: 0,
  politicalDonation: 0,
  easyEReceipt: 0,
};

export const initialData: TaxFormData = {
  personalInfo: {
    taxId: '',
    firstName: '',
    lastName: '',
    birthDate: '',
    maritalStatus: 'โสด',
    filingStatus: 'แยกยื่น',
    refundRequest: false,
    politicalSubsidy: false,
    politicalPartyCode: '',
    spouseTaxId: '',
    spouseFirstName: '',
    spouseLastName: '',
  },
  incomes: {
    taxpayer: { ...emptyIncome },
    spouse: { ...emptyIncome },
  },
  deductions: {
    taxpayer: { ...emptyDeduction },
    spouse: { ...emptyDeduction },
  },
  summary: {
    taxpayer: {
      totalIncome: 0,
      totalExpense: 0,
      incomeAfterExpense: 0,
      totalDeductions: 0,
      netIncome: 0,
      taxCalculated: 0,
      withholdingTax: 0,
      totalTax: 0,
    },
  },
};

const toNonNegativeNumber = (value: unknown, fallback = 0): number => {
  if (value === '' || value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const toStringVal = (value: unknown): string => (typeof value === 'string' ? value : '');

const normalizeIncome = (raw: unknown): IncomeDetails => {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const result: IncomeDetails = { ...emptyIncome };
  for (const key of Object.keys(emptyIncome) as (keyof IncomeDetails)[]) {
    result[key] = toNonNegativeNumber(src[key], emptyIncome[key]);
  }
  return result;
};

const normalizeDeduction = (raw: unknown, defaultPersonal: number): DeductionDetails => {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const result: DeductionDetails = { ...emptyDeduction, personal: defaultPersonal };
  for (const key of Object.keys(emptyDeduction) as (keyof DeductionDetails)[]) {
    const fallback = key === 'personal' ? defaultPersonal : emptyDeduction[key];
    result[key] = toNonNegativeNumber(src[key], fallback);
  }
  return result;
};

export const normalizeFormData = (raw: unknown): TaxFormData => {
  if (!raw || typeof raw !== 'object') {
    return {
      personalInfo: { ...initialData.personalInfo },
      incomes: { taxpayer: { ...emptyIncome }, spouse: { ...emptyIncome } },
      deductions: { taxpayer: { ...emptyDeduction }, spouse: { ...emptyDeduction } },
      summary: { ...initialData.summary },
    };
  }

  const src = raw as Record<string, unknown>;
  const rawPersonal =
    src.personalInfo && typeof src.personalInfo === 'object'
      ? (src.personalInfo as Record<string, unknown>)
      : {};

  const validMarital = rawPersonal.maritalStatus;
  const maritalStatus: PersonalInfo['maritalStatus'] =
    validMarital === 'สมรส' || validMarital === 'หม้าย' || validMarital === 'โสด'
      ? validMarital
      : 'โสด';

  const rawFiling = rawPersonal.filingStatus;
  const filingStatus: PersonalInfo['filingStatus'] =
    maritalStatus === 'สมรส' && rawFiling === 'รวมคำนวณ' ? 'รวมคำนวณ' : 'แยกยื่น';

  const personalInfo: PersonalInfo = {
    taxId: toStringVal(rawPersonal.taxId),
    firstName: toStringVal(rawPersonal.firstName),
    lastName: toStringVal(rawPersonal.lastName),
    birthDate: toStringVal(rawPersonal.birthDate),
    maritalStatus,
    filingStatus,
    refundRequest: Boolean(rawPersonal.refundRequest),
    politicalSubsidy: Boolean(rawPersonal.politicalSubsidy),
    politicalPartyCode: toStringVal(rawPersonal.politicalPartyCode),
    spouseTaxId: toStringVal(rawPersonal.spouseTaxId),
    spouseFirstName: toStringVal(rawPersonal.spouseFirstName),
    spouseLastName: toStringVal(rawPersonal.spouseLastName),
  };

  const rawIncomes =
    src.incomes && typeof src.incomes === 'object' ? (src.incomes as Record<string, unknown>) : {};
  const incomes = {
    taxpayer: normalizeIncome(rawIncomes.taxpayer),
    spouse: normalizeIncome(rawIncomes.spouse),
  };

  const rawDeductions =
    src.deductions && typeof src.deductions === 'object'
      ? (src.deductions as Record<string, unknown>)
      : {};
  const deductions = {
    taxpayer: normalizeDeduction(rawDeductions.taxpayer, 60000),
    spouse: normalizeDeduction(rawDeductions.spouse, 60000),
  };

  const summary = calculateTax(incomes, deductions, filingStatus, maritalStatus);

  return {
    personalInfo,
    incomes,
    deductions,
    summary,
  };
};
