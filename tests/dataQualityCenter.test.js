import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { processFilingsDataset } from '../src/services/filingService.js';
import {
  buildDataQualityCatalog,
  calculatePrototypeDataQualityScore,
  CLASSIFICATIONS,
  filterDataQualityCatalog,
  SEVERITIES,
} from '../src/utils/dataQualityCenterUtils.js';

const rawJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/filings.json'), 'utf-8')
);
const processed = processFilingsDataset(rawJson);

describe('Data Quality Center Catalog & Scoring', () => {
  const catalog = buildDataQualityCatalog(processed);

  it('covers all 9 required issue areas and enforces 7 mandatory fields per item', () => {
    const ids = catalog.map((c) => c.id);
    expect(ids).toContain('DQC_DUP_S1081');
    expect(ids).toContain('DQC_REVISED_S1171');
    expect(ids).toContain('DQC_MIXED_DATE_FORMATS');
    expect(ids).toContain('DQC_UNIT_DIFFERENCES');
    expect(ids).toContain('DQC_NEGATIVE_PROFITS');
    expect(ids).toContain('DQC_MISSING_FY_2020_21');
    expect(ids).toContain('DQC_UNUSUAL_FLUCTUATION_S1239');
    expect(ids).toContain('DQC_LOAN_CHRONOLOGY');
    expect(ids).toContain('DQC_MISSING_ANNUAL_RETURNS');

    for (const item of catalog) {
      expect(item.title).toBeTruthy();
      expect(SEVERITIES).toContain(item.severity);
      expect(CLASSIFICATIONS).toContain(item.classification);
      expect(item.relatedFilingIds.length).toBeGreaterThan(0);
      expect(item.originalReportedValue).toBeTruthy();
      expect(item.detectedDescription).toBeTruthy();
      expect(item.handlingDescription).toBeTruthy();
      expect(typeof item.manualVerification.required).toBe('boolean');
      expect(item.manualVerification.statusLabel).toBeTruthy();
    }
  });

  it('separates Data-Quality Problems, Actual Business Events, and Potential Business Risks', () => {
    for (const cls of CLASSIFICATIONS) {
      expect(catalog.filter((c) => c.classification === cls).length).toBeGreaterThan(0);
    }

    const s1171 = catalog.find((c) => c.id === 'DQC_REVISED_S1171');
    expect(s1171.classification).toBe('Actual Business Event');

    const s1081 = catalog.find((c) => c.id === 'DQC_DUP_S1081');
    expect(s1081.classification).toBe('Data-Quality Problem');
    expect(s1081.severity).toBe('High');

    const s1239 = catalog.find((c) => c.id === 'DQC_UNUSUAL_FLUCTUATION_S1239');
    expect(s1239.classification).toBe('Potential Business Risk');
    expect(s1239.manualVerification.required).toBe(true);
  });

  it('filters cleanly by severity, classification, issueType, manualOnly, and searchQuery', () => {
    const highOnly = filterDataQualityCatalog(catalog, {
      severityFilter: 'High',
      classificationFilter: 'ALL',
      issueTypeFilter: 'ALL',
      manualOnly: false,
      searchQuery: '',
    });
    expect(highOnly.every((i) => i.severity === 'High')).toBe(true);
    expect(highOnly.length).toBeGreaterThanOrEqual(4);

    const searchLoan = filterDataQualityCatalog(catalog, {
      severityFilter: 'ALL',
      classificationFilter: 'ALL',
      issueTypeFilter: 'ALL',
      manualOnly: true,
      searchQuery: 'S1190',
    });
    expect(searchLoan.map((i) => i.id)).toEqual(['DQC_LOAN_CHRONOLOGY', 'DQC_RISK_UNVERIFIED_DEBT']);
  });

  it('computes transparent prototype data-quality score with explicit non-official disclaimer', () => {
    const index = calculatePrototypeDataQualityScore(processed);
    // 20*(8/9) + 10*(3/9) = 21.11 coverage; 10 hygiene (30 - 10 - 5 - 5); 5 consistency (40 - 20 - 15) => 36.11 -> 36
    expect(index.score).toBe(36);
    expect(index.maxScore).toBe(100);
    expect(index.disclaimer).toMatch(/NOT an official FileSure rating/i);
    expect(index.breakdown).toHaveLength(7);
  });
});
