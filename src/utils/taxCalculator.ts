import type {
  Incomes,
  Deductions,
  TaxSummary,
  IncomeDetails,
  DeductionDetails,
  IndividualTaxSummary,
  TaxBracketItem,
  TaxComparison,
} from '../types';

const MIN_TAX_NOTICE = 'เข้าเกณฑ์ภาษีขั้นต่ำ 0.5% (มาตรา 48(2)) เนื่องจากสูงกว่าภาษีแบบขั้นบันได';

const TAX_BRACKETS: ReadonlyArray<{ label: string; min: number; max: number | null; rate: number }> = [
  { label: '0 - 150,000', min: 0, max: 150000, rate: 0 },
  { label: '150,001 - 300,000', min: 150000, max: 300000, rate: 0.05 },
  { label: '300,001 - 500,000', min: 300000, max: 500000, rate: 0.10 },
  { label: '500,001 - 750,000', min: 500000, max: 750000, rate: 0.15 },
  { label: '750,001 - 1,000,000', min: 750000, max: 1000000, rate: 0.20 },
  { label: '1,000,001 - 2,000,000', min: 1000000, max: 2000000, rate: 0.25 },
  { label: '2,000,001 - 5,000,000', min: 2000000, max: 5000000, rate: 0.30 },
  { label: 'มากกว่า 5,000,000', min: 5000000, max: null, rate: 0.35 },
];

const getNum = (val: unknown): number => {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const formatBaht = (val: number): string =>
  new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 }).format(val);

export const calculateTaxBrackets = (
  netIncome: number
): { brackets: TaxBracketItem[]; totalTax: number; marginalRate: number; topBracketExcess: number } => {
  const income = getNum(netIncome);
  let totalTax = 0;
  let marginalRate = 0;
  let topBracketExcess = 0;

  const brackets: TaxBracketItem[] = TAX_BRACKETS.map((tier) => {
    const upper = tier.max ?? Infinity;
    const taxableAmount = Math.max(0, Math.min(income, upper) - tier.min);
    const taxAmount = taxableAmount * tier.rate;
    totalTax += taxAmount;
    if (taxableAmount > 0 && tier.rate > 0) {
      marginalRate = tier.rate;
      topBracketExcess = taxableAmount;
    }
    return {
      label: tier.label,
      min: tier.min,
      max: tier.max,
      rate: tier.rate,
      taxableAmount,
      taxAmount,
    };
  });

  return { brackets, totalTax, marginalRate, topBracketExcess };
};

export const calculateProgressiveTax = (netIncome: number): number => {
  const income = getNum(netIncome);
  if (income > 5000000) return (income - 5000000) * 0.35 + 1265000;
  if (income > 2000000) return (income - 2000000) * 0.30 + 365000;
  if (income > 1000000) return (income - 1000000) * 0.25 + 115000;
  if (income > 750000) return (income - 750000) * 0.20 + 65000;
  if (income > 500000) return (income - 500000) * 0.15 + 27500;
  if (income > 300000) return (income - 300000) * 0.10 + 7500;
  if (income > 150000) return (income - 150000) * 0.05;
  return 0;
};

/**
 * ภาษีวิธีที่ 2 (ภาษีขั้นต่ำ 0.5%) ตามประมวลรัษฎากร มาตรา 48(2)
 * ใช้กับเงินได้ประเภทอื่นนอกจาก 40(1) เมื่อรวมกันตั้งแต่ 120,000 บาทขึ้นไป
 * และภาษีที่คำนวณได้เกิน 5,000 บาท (คือมากกว่า 1,000,000 บาท)
 */
export const calculateMinimumTax05 = (non40_1Income: number): number => {
  const base = getNum(non40_1Income);
  if (base >= 120000 && base * 0.005 > 5000) {
    return base * 0.005;
  }
  return 0;
};

const calculateIndividual = (income: IncomeDetails, deduction: DeductionDetails): IndividualTaxSummary => {
  const capNotices: string[] = [];
  const addNotice = (msg: string) => {
    if (!capNotices.includes(msg)) capNotices.push(msg);
  };

  const s40_1 = getNum(income.section40_1);
  const s40_2 = getNum(income.section40_2);
  const s40_3 = getNum(income.section40_3);
  const s40_4 = getNum(income.section40_4);
  const s40_5 = getNum(income.section40_5);
  const s40_6 = getNum(income.section40_6);
  const s40_7 = getNum(income.section40_7);
  const s40_8 = getNum(income.section40_8);

  const non40_1Income = s40_2 + s40_3 + s40_4 + s40_5 + s40_6 + s40_7 + s40_8;
  const totalIncome = s40_1 + non40_1Income;

  // กบข./กองทุนสำรองเลี้ยงชีพ (ยกเว้นภาษี สูงสุด 500,000 บาท และหักจาก 40(1) ก่อนคิดค่าใช้จ่าย)
  const rawProvidentFund = getNum(deduction.providentFund);
  const cappedProvidentFund = Math.min(rawProvidentFund, 500000);
  if (rawProvidentFund > 500000) {
    addNotice('กองทุนสำรองเลี้ยงชีพ/กบข. จำกัดสูงสุด 500,000 บาท');
  }
  const exemptedIncome = cappedProvidentFund;
  const net40_1 = Math.max(0, s40_1 - exemptedIncome);

  let expense40_1_2 = (net40_1 + s40_2) * 0.5;
  if (expense40_1_2 > 100000) expense40_1_2 = 100000;

  const capSectionExpense = (label: string, rawVal: unknown, maxIncome: number): number => {
    const raw = getNum(rawVal);
    if (raw > maxIncome) {
      addNotice(`ค่าใช้จ่าย ${label} ถูกปรับให้ไม่เกินเงินได้ (${formatBaht(maxIncome)} บาท)`);
      return maxIncome;
    }
    return raw;
  };

  const exp40_3 = capSectionExpense('40(3)', income.expense40_3, s40_3);
  const exp40_5 = capSectionExpense('40(5)', income.expense40_5, s40_5);
  const exp40_6 = capSectionExpense('40(6)', income.expense40_6, s40_6);
  const exp40_7 = capSectionExpense('40(7)', income.expense40_7, s40_7);
  const exp40_8 = capSectionExpense('40(8)', income.expense40_8, s40_8);

  const totalExpense = expense40_1_2 + exp40_3 + exp40_5 + exp40_6 + exp40_7 + exp40_8;

  // เพื่อให้ตัวเลขในหน้าจอสรุปผล (A - B - C = D) คำนวณได้ตรงกัน
  const incomeAfterExpense = totalIncome - totalExpense;

  // เพดานค่าลดหย่อนตามกฎหมาย
  const rawPersonal = getNum(deduction.personal);
  const cappedPersonal = Math.min(rawPersonal, 60000);
  if (rawPersonal > 60000) {
    addNotice('ลดหย่อนส่วนตัวจำกัดสูงสุด 60,000 บาท');
  }

  const rawSpouse = getNum(deduction.spouse);
  const cappedSpouse = Math.min(rawSpouse, 60000);
  if (rawSpouse > 60000) {
    addNotice('ลดหย่อนคู่สมรส (ไม่มีเงินได้) จำกัดสูงสุด 60,000 บาท');
  }

  const rawLife = getNum(deduction.lifeInsurance);
  const cappedLife = Math.min(rawLife, 100000);
  if (rawLife > 100000) {
    addNotice('เบี้ยประกันชีวิตทั่วไปจำกัดสูงสุด 100,000 บาท');
  }

  const rawHealth = getNum(deduction.healthInsurance);
  let cappedHealth = Math.min(rawHealth, 25000);
  if (rawHealth > 25000) {
    addNotice('เบี้ยประกันสุขภาพจำกัดสูงสุด 25,000 บาท');
  }

  if (cappedLife + cappedHealth > 100000) {
    cappedHealth = Math.max(0, 100000 - cappedLife);
    addNotice('เบี้ยประกันชีวิตและสุขภาพรวมกันจำกัดสูงสุด 100,000 บาท');
  }

  const rawParentsHealth = getNum(deduction.parentsHealthInsurance);
  const cappedParentsHealth = Math.min(rawParentsHealth, 15000);
  if (rawParentsHealth > 15000) {
    addNotice('เบี้ยประกันสุขภาพบิดามารดาจำกัดสูงสุด 15,000 บาท');
  }

  const rawHomeLoan = getNum(deduction.homeLoanInterest);
  const cappedHomeLoan = Math.min(rawHomeLoan, 100000);
  if (rawHomeLoan > 100000) {
    addNotice('ดอกเบี้ยเงินกู้ยืมเพื่อที่อยู่อาศัยจำกัดสูงสุด 100,000 บาท');
  }

  // กลุ่มกองทุนเพื่อการเกษียณ (PVD + RMF + SSF รวมกันไม่เกิน 500,000 บาท)
  const rmfCap = Math.min(500000, totalIncome * 0.30);
  const rawRmf = getNum(deduction.rmf);
  let cappedRmf = Math.min(rawRmf, rmfCap);
  if (rawRmf > rmfCap) {
    addNotice(`RMF จำกัดสูงสุด 30% ของเงินได้และไม่เกิน 500,000 บาท (${formatBaht(rmfCap)} บาท)`);
  }

  const ssfCap = Math.min(200000, totalIncome * 0.30);
  const rawSsf = getNum(deduction.ssf);
  let cappedSsf = Math.min(rawSsf, ssfCap);
  if (rawSsf > ssfCap) {
    addNotice(`SSF จำกัดสูงสุด 30% ของเงินได้และไม่เกิน 200,000 บาท (${formatBaht(ssfCap)} บาท)`);
  }

  const retirementTotal = cappedProvidentFund + cappedRmf + cappedSsf;
  if (retirementTotal > 500000) {
    let excess = retirementTotal - 500000;
    const ssfTrim = Math.min(cappedSsf, excess);
    cappedSsf -= ssfTrim;
    excess -= ssfTrim;
    if (excess > 0) {
      const rmfTrim = Math.min(cappedRmf, excess);
      cappedRmf -= rmfTrim;
    }
    addNotice('กลุ่มกองทุนเพื่อการเกษียณ (กบข./PVD + RMF + SSF) รวมกันจำกัดสูงสุด 500,000 บาท');
  }

  // Thai ESG แยกวงเงินจากกลุ่มเกษียณ (30% ของเงินได้ สูงสุด 300,000 บาท)
  const thaiEsgCap = Math.min(300000, totalIncome * 0.30);
  const rawThaiEsg = getNum(deduction.thaiEsg);
  const cappedThaiEsg = Math.min(rawThaiEsg, thaiEsgCap);
  if (rawThaiEsg > thaiEsgCap) {
    addNotice(`Thai ESG จำกัดสูงสุด 30% ของเงินได้และไม่เกิน 300,000 บาท (${formatBaht(thaiEsgCap)} บาท)`);
  }

  // Thai ESGX (เงินลงทุนใหม่) แยกวงเงินจาก Thai ESG ปกติและกลุ่มเกษียณ (30% ของเงินได้ สูงสุด 300,000 บาท)
  const thaiEsgXCap = Math.min(300000, totalIncome * 0.30);
  const rawThaiEsgX = getNum(deduction.thaiEsgX);
  const cappedThaiEsgX = Math.min(rawThaiEsgX, thaiEsgXCap);
  if (rawThaiEsgX > thaiEsgXCap) {
    addNotice(`Thai ESGX จำกัดสูงสุด 30% ของเงินได้และไม่เกิน 300,000 บาท (${formatBaht(thaiEsgXCap)} บาท)`);
  }

  // บริจาคพรรคการเมือง สูงสุด 10,000 บาท (ไม่รวมในเพดาน 10%)
  const rawPolitical = getNum(deduction.politicalDonation);
  const cappedPolitical = Math.min(rawPolitical, 10000);
  if (rawPolitical > 10000) {
    addNotice('เงินบริจาคพรรคการเมืองจำกัดสูงสุด 10,000 บาท');
  }

  const deductionsBeforeDonations =
    exemptedIncome +
    cappedPersonal +
    cappedSpouse +
    getNum(deduction.children) +
    getNum(deduction.parents) +
    getNum(deduction.disabled) +
    cappedLife +
    cappedHealth +
    cappedParentsHealth +
    cappedSsf +
    cappedRmf +
    cappedThaiEsg +
    cappedThaiEsgX +
    getNum(deduction.socialSecurity) +
    cappedHomeLoan +
    getNum(deduction.easyEReceipt) +
    cappedPolitical;

  // เงินบริจาคเรียงตามลำดับกฎหมาย: บริจาค 2 เท่า (ไม่เกิน 10%) ก่อน แล้วจึงบริจาคทั่วไป (ไม่เกิน 10% ของส่วนที่เหลือ)
  const incomeBeforeDonations = Math.max(0, incomeAfterExpense - deductionsBeforeDonations);

  const rawEdu = getNum(deduction.educationDonations);
  const eduDeductionRaw = rawEdu * 2;
  const eduCap = incomeBeforeDonations * 0.10;
  const cappedEdu = Math.min(eduDeductionRaw, eduCap);
  if (eduDeductionRaw > eduCap) {
    addNotice(`เงินบริจาคการศึกษา/กีฬา/รพ.รัฐ (2 เท่า) จำกัดสูงสุด 10% ของเงินได้หลังหักลดหย่อน (${formatBaht(eduCap)} บาท)`);
  }

  const remainingAfterEdu = Math.max(0, incomeBeforeDonations - cappedEdu);
  const rawDonations = getNum(deduction.donations);
  const generalCap = remainingAfterEdu * 0.10;
  const cappedDonations = Math.min(rawDonations, generalCap);
  if (rawDonations > generalCap) {
    addNotice(`เงินบริจาคทั่วไปจำกัดสูงสุด 10% ของเงินได้หลังหักค่าใช้จ่ายและลดหย่อน (${formatBaht(generalCap)} บาท)`);
  }

  const totalDeductions = deductionsBeforeDonations + cappedEdu + cappedDonations;
  const netIncome = Math.max(0, incomeAfterExpense - totalDeductions);

  const { brackets, totalTax: progressiveTax, marginalRate, topBracketExcess } = calculateTaxBrackets(netIncome);
  const minimumTax05 = calculateMinimumTax05(non40_1Income);
  const useMinTax = minimumTax05 > progressiveTax;
  const taxCalculated = useMinTax ? minimumTax05 : progressiveTax;
  const taxMethod: 'progressive' | 'minimum_0_5' = useMinTax ? 'minimum_0_5' : 'progressive';

  if (useMinTax) {
    addNotice(MIN_TAX_NOTICE);
  }

  const effectiveRate = totalIncome > 0 ? (taxCalculated / totalIncome) * 100 : 0;
  const withholdingTax = getNum(income.withholdingTax);
  const totalTax = taxCalculated - withholdingTax;

  return {
    totalIncome,
    totalExpense,
    incomeAfterExpense,
    totalDeductions,
    netIncome,
    taxCalculated,
    withholdingTax,
    totalTax,
    progressiveTax,
    minimumTax05,
    taxMethod,
    non40_1Income,
    marginalRate,
    effectiveRate,
    brackets,
    topBracketExcess,
    ...(capNotices.length > 0 ? { capNotices } : {}),
  };
};

export const calculateTax = (
  incomes: Incomes,
  deductions: Deductions,
  filingStatus: string,
  maritalStatus: string = 'สมรส'
): TaxSummary => {
  const taxpayerSummary = calculateIndividual(incomes.taxpayer, deductions.taxpayer);

  if (maritalStatus !== 'สมรส') {
    return {
      taxpayer: taxpayerSummary,
    };
  }

  const spouseSummary = calculateIndividual(incomes.spouse, deductions.spouse);

  // คำนวณยอดรวมเสมอเมื่อสมรส เพื่อใช้เปรียบเทียบ "แยกยื่น vs ยื่นรวม" (Tax Optimizer)
  const combinedTotalIncome = taxpayerSummary.totalIncome + spouseSummary.totalIncome;
  const combinedTotalExpense = taxpayerSummary.totalExpense + spouseSummary.totalExpense;
  const combinedIncomeAfterExpense = taxpayerSummary.incomeAfterExpense + spouseSummary.incomeAfterExpense;
  const combinedNon40_1Income = (taxpayerSummary.non40_1Income ?? 0) + (spouseSummary.non40_1Income ?? 0);

  let combinedTotalDeductions = taxpayerSummary.totalDeductions + spouseSummary.totalDeductions;
  const combinedNotices: string[] = [
    ...(taxpayerSummary.capNotices ?? []).filter((n) => n !== MIN_TAX_NOTICE),
    ...(spouseSummary.capNotices ?? []).filter((n) => n !== MIN_TAX_NOTICE),
  ];

  // ป้องกันการหักลดหย่อนส่วนตัว + คู่สมรสซ้ำซ้อน (รวมกันสูงสุด 120,000 บาท)
  const totalPersonalAndSpouse =
    Math.min(getNum(deductions.taxpayer.personal), 60000) +
    Math.min(getNum(deductions.taxpayer.spouse), 60000) +
    Math.min(getNum(deductions.spouse.personal), 60000) +
    Math.min(getNum(deductions.spouse.spouse), 60000);

  if (totalPersonalAndSpouse > 120000) {
    combinedTotalDeductions -= totalPersonalAndSpouse - 120000;
    combinedNotices.push('ลดหย่อนส่วนตัวและคู่สมรสรวมกันสูงสุด 120,000 บาท (ระบบตัดส่วนที่ซ้ำซ้อนออกแล้ว)');
  }

  const netIncome = Math.max(0, combinedIncomeAfterExpense - combinedTotalDeductions);
  const { brackets, totalTax: progressiveTax, marginalRate, topBracketExcess } = calculateTaxBrackets(netIncome);
  const minimumTax05 = calculateMinimumTax05(combinedNon40_1Income);
  const useMinTax = minimumTax05 > progressiveTax;
  const taxCalculated = useMinTax ? minimumTax05 : progressiveTax;
  const taxMethod: 'progressive' | 'minimum_0_5' = useMinTax ? 'minimum_0_5' : 'progressive';

  if (useMinTax) {
    combinedNotices.push(MIN_TAX_NOTICE);
  }

  const uniqueNotices = Array.from(new Set(combinedNotices));
  const effectiveRate = combinedTotalIncome > 0 ? (taxCalculated / combinedTotalIncome) * 100 : 0;
  const combinedWithholdingTax = taxpayerSummary.withholdingTax + spouseSummary.withholdingTax;
  const totalTax = taxCalculated - combinedWithholdingTax;

  const combinedSummary: IndividualTaxSummary = {
    totalIncome: combinedTotalIncome,
    totalExpense: combinedTotalExpense,
    incomeAfterExpense: combinedIncomeAfterExpense,
    totalDeductions: combinedTotalDeductions,
    netIncome,
    taxCalculated,
    withholdingTax: combinedWithholdingTax,
    totalTax,
    progressiveTax,
    minimumTax05,
    taxMethod,
    non40_1Income: combinedNon40_1Income,
    marginalRate,
    effectiveRate,
    brackets,
    topBracketExcess,
    ...(uniqueNotices.length > 0 ? { capNotices: uniqueNotices } : {}),
  };

  const separateTaxCalculated = taxpayerSummary.taxCalculated + spouseSummary.taxCalculated;
  const separateTotalTax = taxpayerSummary.totalTax + spouseSummary.totalTax;
  const diff = separateTaxCalculated - combinedSummary.taxCalculated;
  const comparison: TaxComparison = {
    separateTaxCalculated,
    combinedTaxCalculated: combinedSummary.taxCalculated,
    separateTotalTax,
    combinedTotalTax: combinedSummary.totalTax,
    recommended: Math.abs(diff) < 0.01 ? 'เท่ากัน' : diff > 0 ? 'รวมคำนวณ' : 'แยกยื่น',
    savings: Math.abs(diff) < 0.01 ? 0 : Math.abs(diff),
  };

  if (filingStatus === 'รวมคำนวณ') {
    return {
      taxpayer: taxpayerSummary,
      spouse: spouseSummary,
      combined: combinedSummary,
      comparison,
    };
  }

  // แยกยื่น (กรณีสมรส)
  return {
    taxpayer: taxpayerSummary,
    spouse: spouseSummary,
    comparison,
  };
};
