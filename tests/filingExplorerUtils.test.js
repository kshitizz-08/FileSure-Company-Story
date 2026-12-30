import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { processFilingsDataset } from '../src/services/filingService.js';
import {
  buildExplorerRows,
  filterAndSortExplorerRows,
} from '../src/utils/filingExplorerUtils.js';

const rawJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/filings.json'), 'utf-8')
);
const processed = processFilingsDataset(rawJson);

describe('Filing Explorer Utilities', () => {
  const rows = buildExplorerRows(processed, 'auto');

  it('preserves all 19 original filings with verbatim raw JSON and normalized traces', () => {
    expect(rows).toHaveLength(19);
    expect(rows[0].id).toBe('S1001');
    expect(rows[6].id).toBe('S1081');
    expect(rows[6].rawFiled).toBe('29/10/2019');
    expect(rows[7].id).toBe('S1081');
    expect(rows[7].rawFiled).toBe('2019-10-29');

    const s1171 = rows.find((r) => r.id === 'S1171');
    const revTrace = s1171.normalizedFields.find((f) => f.label === 'Normalized Revenue (INR)');
    expect(revTrace.value).toContain('412.9 × ₹1,00,000 = ₹4,12,90,000');
  });

  it('identifies duplicate records, revised filings, and anomaly warnings', () => {
    const dupRows = filterAndSortExplorerRows(rows, {
      idSearch: '',
      typeSearch: '',
      fyFilter: 'ALL',
      statusFilter: 'DUPLICATES',
      sortMode: 'array',
    });
    expect(dupRows.map((r) => `${r.id}[${r.arrayIndex}]`)).toEqual(['S1081[6]', 'S1081[7]']);
    expect(dupRows[0].processingStatusLabel).toBe('Duplicate Excluded');
    expect(dupRows[1].processingStatusLabel).toBe('Canonical (Dedup Kept)');

    const revRows = filterAndSortExplorerRows(rows, {
      idSearch: '',
      typeSearch: '',
      fyFilter: 'ALL',
      statusFilter: 'REVISED',
      sortMode: 'array',
    });
    expect(revRows.map((r) => r.id)).toEqual(['S1166', 'S1171']);
    expect(revRows[0].processingStatusLabel).toBe('Superseded (S1171)');
    expect(revRows[1].processingStatusLabel).toBe('Revised (Active)');

    const anomalyRows = filterAndSortExplorerRows(rows, {
      idSearch: '',
      typeSearch: '',
      fyFilter: 'ALL',
      statusFilter: 'ANOMALIES',
      sortMode: 'array',
    });
    const anomIds = anomalyRows.map((r) => r.id);
    expect(anomIds).toEqual(expect.arrayContaining(['S1081', 'S1129', 'S1166', 'S1190', 'S1239']));
  });

  it('supports search by ID/type, FY filtering, and filing date sorting', () => {
    const byId = filterAndSortExplorerRows(rows, {
      idSearch: 'S119',
      typeSearch: '',
      fyFilter: 'ALL',
      statusFilter: 'ALL',
      sortMode: 'date_asc',
    });
    expect(byId.map((r) => r.id)).toEqual(['S1190']);

    const byType = filterAndSortExplorerRows(rows, {
      idSearch: '',
      typeSearch: 'loan',
      fyFilter: 'ALL',
      statusFilter: 'ALL',
      sortMode: 'date_asc',
    });
    // Sorted by parsed filing date: S1190 (2019-06-30) precedes S1102 (2020-01-20)
    expect(byType.map((r) => r.id)).toEqual(['S1190', 'S1102']);

    const byFyDesc = filterAndSortExplorerRows(rows, {
      idSearch: '',
      typeSearch: '',
      fyFilter: '2022-23',
      statusFilter: 'ALL',
      sortMode: 'date_desc',
    });
    expect(byFyDesc.map((r) => r.id)).toEqual(['S1205', 'S1204']);
  });
});
