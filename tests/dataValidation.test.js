import { describe, expect, it } from 'vitest';
import {
  detectChronologyIssues,
  detectDuplicates,
  validateDatasetStructure,
} from '../src/utils/dataValidation.js';
import { processFilingsDataset } from '../src/services/filingService.js';

describe('dataValidation Rules & Edge Cases', () => {
  it('rejects malformed top-level payloads', () => {
    expect(() => validateDatasetStructure(null)).toThrow(/object/);
    expect(() => validateDatasetStructure({ company: '', filings: [] })).toThrow(/company/);
    expect(() => validateDatasetStructure({ company: 'Acme', filings: 'bad' })).toThrow(/array/);
  });

  it('flags Accounts with missing numeric values gracefully without defaulting to 0 (and throws in strictRecords mode)', () => {
    const missingProfitPayload = {
      company: 'Test Corp',
      filings: [
        {
          id: 'S9001',
          form: 'Accounts',
          filed: '2024-10-10',
          financial_year: '2023-24',
          unit: 'lakhs',
          revenue: 50,
          profit: null,
        },
      ],
    };
    const report = validateDatasetStructure(missingProfitPayload);
    expect(report.isValid).toBe(false);
    expect(report.errors[0].code).toBe('MISSING_OR_INVALID_PROFIT');
    expect(() => validateDatasetStructure(missingProfitPayload, { strictRecords: true })).toThrow(
      /missing valid numeric "profit"/
    );
  });

  it('flags unsupported units, invalid calendar dates, and non-consecutive FY labels gracefully', () => {
    const badUnitPayload = {
      company: 'Test Corp',
      filings: [
        {
          id: 'S1',
          form: 'Accounts',
          filed: '2024-10-10',
          financial_year: '2023-24',
          unit: 'billions',
          revenue: 1,
          profit: 0.1,
        },
      ],
    };
    expect(validateDatasetStructure(badUnitPayload).errors[0].code).toBe(
      'UNSUPPORTED_FINANCIAL_UNIT'
    );
    expect(() => validateDatasetStructure(badUnitPayload, { strictRecords: true })).toThrow(
      /unknown unit/
    );

    const badFyPayload = {
      company: 'Test Corp',
      filings: [
        {
          id: 'S2',
          form: 'Annual return',
          filed: '2024-10-10',
          financial_year: '2023-25',
          shareholders: 2,
        },
      ],
    };
    expect(validateDatasetStructure(badFyPayload).errors[0].code).toBe(
      'INVALID_FINANCIAL_YEAR_LABEL'
    );
    expect(() => validateDatasetStructure(badFyPayload, { strictRecords: true })).toThrow(
      /consecutive YYYY-YY/
    );
  });

  it('detects duplicate content even when filing IDs differ', () => {
    const dupContentPayload = {
      company: 'Duplicate Content Ltd',
      filings: [
        {
          id: 'S1001',
          form: 'Accounts',
          filed: '2023-10-15',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 100,
          profit: 10,
        },
        {
          id: 'S1002',
          form: 'Accounts',
          filed: '15/10/2023',
          financial_year: '2022-23',
          unit: 'rupees',
          revenue: 10000000,
          profit: 1000000,
        },
      ],
    };
    const processed = processFilingsDataset(dupContentPayload);
    const dupResult = detectDuplicates(processed.rawRecords);
    expect(dupResult.duplicateContentGroups).toHaveLength(1);
    expect(dupResult.duplicateContentGroups[0].crossIdDuplicate).toBe(true);
    expect(processed.detectedAnomalies.some((a) => a.code === 'DUPLICATE_CONTENT_DIFFERENT_IDS')).toBe(
      true
    );
  });

  it('flags conflicting payloads sharing the same filing ID', () => {
    const records = [
      {
        arrayIndex: 0,
        id: 'S500',
        form: 'Annual return',
        rawFiled: '2023-11-01',
        filedIso: '2023-11-01',
        declaredFy: '2022-23',
        note: null,
        accounts: null,
        raw: { id: 'S500', form: 'Annual return', filed: '2023-11-01', financial_year: '2022-23', shareholders: 2 },
      },
      {
        arrayIndex: 1,
        id: 'S500',
        form: 'Annual return',
        rawFiled: '2023-11-01',
        filedIso: '2023-11-01',
        declaredFy: '2022-23',
        note: null,
        accounts: null,
        raw: { id: 'S500', form: 'Annual return', filed: '2023-11-01', financial_year: '2022-23', shareholders: 4 },
      },
    ];
    const dupResult = detectDuplicates(records);
    expect(dupResult.duplicateIdGroups[0].isContentIdentical).toBe(false);
    expect(dupResult.anomalies[0].code).toBe('CONFLICTING_DUPLICATE_ID');
  });

  it('flags chronology inversions when repayment precedes loan registration', () => {
    const records = [
      {
        arrayIndex: 0,
        id: 'S10',
        numericId: 10,
        form: 'Loan registered',
        filedIso: '2022-05-01',
        outOfChronoOrderInArray: false,
        raw: { lender: 'Axis', amount_inr: 5000000 },
      },
      {
        arrayIndex: 1,
        id: 'S11',
        numericId: 11,
        form: 'Loan repaid',
        filedIso: '2022-03-01',
        outOfChronoOrderInArray: true,
        raw: { lender: 'Axis', amount_inr: 5000000 },
      },
    ];
    const res = detectChronologyIssues(records, records);
    expect(res.anomalies.some((a) => a.code === 'TEMPORAL_LOAN_INVERSION')).toBe(true);
    expect(res.warnings.some((w) => w.code === 'UNSORTED_CHRONOLOGY')).toBe(true);
  });
});
