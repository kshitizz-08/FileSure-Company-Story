import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { processFilingsDataset } from '../src/services/filingService.js';
import { runForensicAudit } from '../src/services/auditService.js';
import { buildCompanyStory } from '../src/services/storyService.js';
import { answerAnalystQuestion } from '../src/services/analystService.js';

const rawJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/filings.json'), 'utf-8')
);
const processed = processFilingsDataset(rawJson);
const audit = runForensicAudit(processed);
const story = buildCompanyStory(processed, audit);

describe('Grounded Filing Analyst Guardrails', () => {
  it('refuses to invent unrecorded attributes like GST, balance sheet, or DIN', () => {
    const res = answerAnalystQuestion('What is the EBITDA and GST number?', story);
    expect(res.groundingStatus).toBe('UNAVAILABLE_IN_DATASET');
    expect(res.answer).toMatch(/Not available in the uploaded dataset/i);
  });

  it('refuses to fabricate the 5 shareholder names', () => {
    const res = answerAnalystQuestion('Who are the 5 shareholders?', story);
    expect(res.groundingStatus).toBe('PARTIAL_UNOBSERVABLE');
    expect(res.citations).toContain('S1205');
    expect(res.answer).toMatch(/NOT recorded/i);
  });

  it('reports FY 2020-21 as missing rather than interpolating', () => {
    const res = answerAnalystQuestion('What was revenue in FY 2020-21?', story);
    expect(res.groundingStatus).toBe('MISSING_DATA_FLAGGED');
    expect(res.citations).toEqual(expect.arrayContaining(['S1130', 'S1131']));
  });

  it('explains the S1102 / S1190 204-day loan contradiction without clearing debt', () => {
    const res = answerAnalystQuestion('Is the Sample Bank loan repaid?', story);
    expect(res.groundingStatus).toBe('ANOMALY_CONFLICT');
    expect(res.citations).toEqual(['S1102', 'S1190']);
    expect(res.answer).toMatch(/INDETERMINATE/i);
    expect(res.answer).toMatch(/204/);
  });

  it('explains S1239 unit anomaly while keeping ₹8,91,000 as-reported', () => {
    const res = answerAnalystQuestion('Why did revenue drop 98.6% in FY 2023-24?', story);
    expect(res.groundingStatus).toBe('ANOMALY_CONFLICT');
    expect(res.citations).toContain('S1239');
    expect(res.answer).toMatch(/8,91,000/);
    expect(res.answer).toMatch(/8\.64%/);
  });
});
