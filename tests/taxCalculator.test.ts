import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProgressiveTax,
  calculateTaxBrackets,
  calculateMinimumTax05,
  calculateTax,
} from '../src/utils/taxCalculator.ts';
import type { IncomeDetails, DeductionDetails } from '../src/types/index.ts';

const baseIncome = (overrides: Partial<IncomeDetails> = {}): IncomeDetails => ({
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
  ...overrides,
});

const baseDeduction = (overrides: Partial<DeductionDetails> = {}): DeductionDetails => ({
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
  ...overrides,
});

describe('calculateProgressiveTax', () => {
  it('computes all 8 Thai tax bracket boundaries accurately', () => {
    assert.equal(calculateProgressiveTax(0), 0);
    assert.equal(calculateProgressiveTax(150000), 0);
    assert.equal(calculateProgressiveTax(300000), 7500);
    assert.equal(calculateProgressiveTax(500000), 27500);
    assert.equal(calculateProgressiveTax(750000), 65000);
    assert.equal(calculateProgressiveTax(1000000), 115000);
    assert.equal(calculateProgressiveTax(2000000), 365000);
    assert.equal(calculateProgressiveTax(5000000), 1265000);
    assert.equal(calculateProgressiveTax(6000000), 1615000);
  });
});

describe('calculateTax regression & safety checks', () => {
  it('prevents withholdingTax string concatenation in joint filing', () => {
    const result = calculateTax(
      {
        taxpayer: baseIncome({ section40_1: 500000, withholdingTax: '10000' as unknown as number }),
        spouse: baseIncome({ section40_1: 500000, withholdingTax: '5000' as unknown as number }),
      },
      {
        taxpayer: baseDeduction(),
        spouse: baseDeduction(),
      },
      'รวมคำนวณ',
      'สมรส'
    );

    assert.equal(result.taxpayer.withholdingTax, 10000);
    assert.equal(result.spouse?.withholdingTax, 5000);
    assert.equal(result.combined?.withholdingTax, 15000);
  });

  it('coerces negative numbers, NaN, Infinity, and empty strings safely to 0', () => {
    const result = calculateTax(
      {
        taxpayer: baseIncome({
          section40_1: -100000,
          section40_2: Number.NaN,
          section40_3: Number.POSITIVE_INFINITY,
          section40_4: '' as unknown as number,
          withholdingTax: -500,
        }),
        spouse: baseIncome(),
      },
      {
        taxpayer: baseDeduction({
          personal: 60000,
          lifeInsurance: -1000,
          donations: Number.NaN,
        }),
        spouse: baseDeduction(),
      },
      'แยกยื่น',
      'โสด'
    );

    assert.equal(result.taxpayer.totalIncome, 0);
    assert.equal(result.taxpayer.totalExpense, 0);
    assert.equal(result.taxpayer.netIncome, 0);
    assert.equal(result.taxpayer.withholdingTax, 0);
    assert.equal(result.taxpayer.totalTax, 0);
  });

  it('returns only taxpayer summary for single and widowed status even if filingStatus is joint', () => {
    for (const maritalStatus of ['โสด', 'หม้าย']) {
      const result = calculateTax(
        {
          taxpayer: baseIncome({ section40_1: 600000 }),
          spouse: baseIncome({ section40_1: 400000 }),
        },
        {
          taxpayer: baseDeduction(),
          spouse: baseDeduction(),
        },
        'รวมคำนวณ',
        maritalStatus
      );

      assert.ok(result.taxpayer);
      assert.equal(result.spouse, undefined);
      assert.equal(result.combined, undefined);
    }
  });

  it('applies expense40_5 and caps it at section40_5 income', () => {
    const withinIncome = calculateTax(
      {
        taxpayer: baseIncome({ section40_5: 100000, expense40_5: 30000 }),
        spouse: baseIncome(),
      },
      {
        taxpayer: baseDeduction(),
        spouse: baseDeduction(),
      },
      'แยกยื่น',
      'โสด'
    );
    assert.equal(withinIncome.taxpayer.totalExpense, 30000);
    assert.equal(withinIncome.taxpayer.incomeAfterExpense, 70000);

    const overIncome = calculateTax(
      {
        taxpayer: baseIncome({ section40_5: 100000, expense40_5: 150000 }),
        spouse: baseIncome(),
      },
      {
        taxpayer: baseDeduction(),
        spouse: baseDeduction(),
      },
      'แยกยื่น',
      'โสด'
    );
    assert.equal(overIncome.taxpayer.totalExpense, 100000);
    assert.equal(overIncome.taxpayer.incomeAfterExpense, 0);
    assert.ok(overIncome.taxpayer.capNotices?.some(n => n.includes('40(5)')));
  });

  it('enforces Thai statutory deduction caps', () => {
    const result = calculateTax(
      {
        taxpayer: baseIncome({ section40_1: 2000000 }),
        spouse: baseIncome(),
      },
      {
        taxpayer: baseDeduction({
          personal: 60000,
          lifeInsurance: 90000,
          healthInsurance: 30000, // capped to 25k, then life+health capped to 100k -> health = 10k
          parentsHealthInsurance: 25000, // capped to 15k
          homeLoanInterest: 150000, // capped to 100k
          providentFund: 300000, // retirement group: 300k
          rmf: 250000, // 30% of 2M = 600k -> capped 250k, combined = 550k -> trim SSF then RMF
          ssf: 250000, // capped to 200k first, then trimmed to 0 by combined 500k cap
          thaiEsg: 500000, // separate 30% / 300k cap -> 300k
          donations: 500000, // 10% of remaining incomeAfterExpense - deductionsBeforeDonations
        }),
        spouse: baseDeduction(),
      },
      'แยกยื่น',
      'โสด'
    );

    const t = result.taxpayer;
    // totalIncome = 2,000,000
    // PVD = 300,000 -> net40_1 = 1,700,000 -> expense40_1_2 = 100,000
    // incomeAfterExpense = 1,900,000
    // deductionsBeforeDonations:
    //   PVD(300k) + personal(60k) + life(90k) + health(10k) + parentsHealth(15k)
    //   + homeLoan(100k) + rmf(200k) + ssf(0) + thaiEsg(300k) = 1,075,000
    // remaining before donation = 1,900,000 - 1,075,000 = 825,000
    // donation cap = 82,500
    // totalDeductions = 1,075,000 + 82,500 = 1,157,500
    // netIncome = 1,900,000 - 1,157,500 = 742,500
    assert.equal(t.totalExpense, 100000);
    assert.equal(t.incomeAfterExpense, 1900000);
    assert.equal(t.totalDeductions, 1157500);
    assert.equal(t.netIncome, 742500);
    assert.ok((t.capNotices?.length ?? 0) >= 6);
  });

  it('prevents personal + spouse double deduction over 120,000 in joint filing', () => {
    const result = calculateTax(
      {
        taxpayer: baseIncome({ section40_1: 1000000 }),
        spouse: baseIncome({ section40_1: 0 }),
      },
      {
        taxpayer: baseDeduction({ personal: 60000, spouse: 60000 }),
        spouse: baseDeduction({ personal: 60000, spouse: 0 }),
      },
      'รวมคำนวณ',
      'สมรส'
    );

    assert.equal(result.combined?.totalDeductions, 120000);
    assert.ok(result.combined?.capNotices?.some(n => n.includes('120,000')));
  });

  it('maintains conservation invariant totalIncome - totalExpense - totalDeductions === netIncome', () => {
    const result = calculateTax(
      {
        taxpayer: baseIncome({
          section40_1: 800000,
          section40_5: 120000,
          expense40_5: 36000,
          withholdingTax: 25000,
        }),
        spouse: baseIncome({
          section40_2: 300000,
          withholdingTax: 9000,
        }),
      },
      {
        taxpayer: baseDeduction({
          personal: 60000,
          socialSecurity: 9000,
          lifeInsurance: 40000,
          thaiEsg: 50000,
        }),
        spouse: baseDeduction({
          personal: 60000,
          donations: 10000,
        }),
      },
      'รวมคำนวณ',
      'สมรส'
    );

    for (const s of [result.taxpayer, result.spouse!, result.combined!]) {
      assert.equal(s.totalIncome - s.totalExpense, s.incomeAfterExpense);
      assert.equal(s.incomeAfterExpense - s.totalDeductions, s.netIncome);
      assert.equal(s.taxCalculated - s.withholdingTax, s.totalTax);
    }
  });
});

describe('calculateTaxBrackets', () => {
  it('reconciles taxable amounts and tax sums with calculateProgressiveTax', () => {
    const cases = [
      { income: 0, marginalRate: 0, topBracketExcess: 0 },
      { income: 250000, marginalRate: 0.05, topBracketExcess: 100000 },
      { income: 620000, marginalRate: 0.15, topBracketExcess: 120000 },
      { income: 6000000, marginalRate: 0.35, topBracketExcess: 1000000 },
    ];

    for (const c of cases) {
      const res = calculateTaxBrackets(c.income);
      const sumTaxable = res.brackets.reduce((acc, b) => acc + b.taxableAmount, 0);
      const sumTax = res.brackets.reduce((acc, b) => acc + b.taxAmount, 0);
      assert.equal(sumTaxable, c.income);
      assert.equal(sumTax, calculateProgressiveTax(c.income));
      assert.equal(res.totalTax, calculateProgressiveTax(c.income));
      assert.equal(res.marginalRate, c.marginalRate);
      assert.equal(res.topBracketExcess, c.topBracketExcess);
    }
  });
});

describe('Section 48(2) 0.5% Minimum Tax', () => {
  it('exempts non-40(1) income at or below 1,000,000 and triggers above it', () => {
    assert.equal(calculateMinimumTax05(1000000), 0);
    assert.equal(calculateMinimumTax05(2000000), 10000);

    const minTaxCase = calculateTax(
      {
        taxpayer: baseIncome({ section40_8: 2000000, expense40_8: 1200000 }),
        spouse: baseIncome(),
      },
      {
        taxpayer: baseDeduction({
          personal: 60000,
          rmf: 500000,
          thaiEsg: 200000,
        }),
        spouse: baseDeduction(),
      },
      'แยกยื่น',
      'โสด'
    );
    assert.equal(minTaxCase.taxpayer.progressiveTax, 0);
    assert.equal(minTaxCase.taxpayer.minimumTax05, 10000);
    assert.equal(minTaxCase.taxpayer.taxMethod, 'minimum_0_5');
    assert.equal(minTaxCase.taxpayer.taxCalculated, 10000);

    const salaryOnly = calculateTax(
      {
        taxpayer: baseIncome({ section40_1: 3000000 }),
        spouse: baseIncome(),
      },
      {
        taxpayer: baseDeduction(),
        spouse: baseDeduction(),
      },
      'แยกยื่น',
      'โสด'
    );
    assert.equal(salaryOnly.taxpayer.minimumTax05, 0);
    assert.equal(salaryOnly.taxpayer.taxMethod, 'progressive');
  });
});

describe('expanded deductions (Thai ESGX, 2x Education, Political)', () => {
  it('applies separate caps and statutory donation ordering correctly', () => {
    const result = calculateTax(
      {
        taxpayer: baseIncome({ section40_1: 1000000 }),
        spouse: baseIncome(),
      },
      {
        taxpayer: baseDeduction({
          personal: 60000,
          thaiEsg: 300000, // 30% of 1M = 300k
          thaiEsgX: 350000, // separate 30% / 300k cap -> 300k
          politicalDonation: 15000, // separate 10k cap
          educationDonations: 20000, // 2x = 40k, cap 10% of remaining 230k = 23k
          donations: 50000, // cap 10% of remaining (230k - 23k) = 20,700
        }),
        spouse: baseDeduction(),
      },
      'แยกยื่น',
      'โสด'
    );

    // totalIncome = 1,000,000, expense40_1_2 = 100,000 -> incomeAfterExpense = 900,000
    // deductionsBeforeDonations = 60k + 300k + 300k + 10k = 670,000
    // incomeBeforeDonations = 230,000
    // cappedEdu = min(40,000, 23,000) = 23,000
    // remainingAfterEdu = 207,000
    // cappedDonations = min(50,000, 20,700) = 20,700
    // totalDeductions = 670,000 + 23,000 + 20,700 = 713,700
    assert.equal(result.taxpayer.totalDeductions, 713700);
    assert.equal(result.taxpayer.netIncome, 186300);
  });
});

describe('Joint vs Separate Tax Optimizer (comparison)', () => {
  it('recommends separate filing for two equal high earners', () => {
    const res = calculateTax(
      {
        taxpayer: baseIncome({ section40_1: 1000000 }),
        spouse: baseIncome({ section40_1: 1000000 }),
      },
      {
        taxpayer: baseDeduction(),
        spouse: baseDeduction(),
      },
      'รวมคำนวณ',
      'สมรส'
    );
    assert.ok(res.comparison);
    assert.equal(res.comparison.recommended, 'แยกยื่น');
    assert.ok(res.comparison.savings > 0);
  });

  it('computes comparison even when current filingStatus is separate', () => {
    const res = calculateTax(
      {
        taxpayer: baseIncome({ section40_1: 1200000 }),
        spouse: baseIncome({ section40_1: 0 }),
      },
      {
        taxpayer: baseDeduction(),
        spouse: baseDeduction({ personal: 60000 }),
      },
      'แยกยื่น',
      'สมรส'
    );
    assert.ok(res.comparison);
    assert.equal(res.comparison.separateTaxCalculated, 125000);
    assert.equal(res.comparison.combinedTaxCalculated, 111000);
    assert.equal(res.comparison.recommended, 'รวมคำนวณ');
    assert.equal(res.comparison.savings, 14000);
  });

  it('reports equal when taxpayer already claimed spouse allowance with zero-income spouse', () => {
    const res = calculateTax(
      {
        taxpayer: baseIncome({ section40_1: 1200000 }),
        spouse: baseIncome({ section40_1: 0 }),
      },
      {
        taxpayer: baseDeduction({ personal: 60000, spouse: 60000 }),
        spouse: baseDeduction({ personal: 60000 }),
      },
      'แยกยื่น',
      'สมรส'
    );
    assert.ok(res.comparison);
    assert.equal(res.comparison.separateTaxCalculated, 111000);
    assert.equal(res.comparison.combinedTaxCalculated, 111000);
    assert.equal(res.comparison.recommended, 'เท่ากัน');
    assert.equal(res.comparison.savings, 0);
  });
});
