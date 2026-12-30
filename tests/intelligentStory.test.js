import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { processFilingsDataset } from '../src/services/filingService.js';
import { runForensicAudit } from '../src/services/auditService.js';
import {
  buildCompanyStory,
  EPISTEMIC_CATEGORIES,
} from '../src/services/storyService.js';

const rawJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/filings.json'), 'utf-8')
);
const processed = processFilingsDataset(rawJson);
const audit = runForensicAudit(processed);
const story = buildCompanyStory(processed, audit);

describe('Intelligent Company Story Section', () => {
  const { intelligentStory } = story;

  it('includes all 8 required business story topics in plain language', () => {
    expect(intelligentStory.sections.map((s) => s.title)).toEqual([
      'Company Beginnings',
      'Early Financial Performance',
      'Revenue & Profitability Changes',
      'Director Changes',
      'Capital & Share Allotment Activity',
      'Loan Activity',
      'Latest Financial Position',
      'Important Irregularities & Data Limitations',
    ]);
  });

  it('provides a concise one-minute executive brief with epistemic labels', () => {
    expect(intelligentStory.oneMinuteBrief.length).toBeGreaterThanOrEqual(3);
    for (const item of intelligentStory.oneMinuteBrief) {
      expect(EPISTEMIC_CATEGORIES).toContain(item.epistemicCategory);
      expect(item.references.length).toBeGreaterThan(0);
    }
  });

  it('tags every statement with epistemic category and filing ID + FY references', () => {
    const seenCategories = new Set();
    for (const section of intelligentStory.sections) {
      expect(section.statements.length).toBeGreaterThan(0);
      for (const stmt of section.statements) {
        expect(EPISTEMIC_CATEGORIES).toContain(stmt.epistemicCategory);
        seenCategories.add(stmt.epistemicCategory);
        expect(stmt.references.length).toBeGreaterThan(0);
        for (const r of stmt.references) {
          expect(r.filingId).toMatch(/^S\d{4}$/);
          expect(r.financialYear).toMatch(/^\d{4}-\d{2}$/);
        }
      }
    }
    expect([...seenCategories].sort()).toEqual([...EPISTEMIC_CATEGORIES].sort());
  });

  it('never invents unrecorded business causes or market conditions', () => {
    const fullText = [
      ...intelligentStory.oneMinuteBrief.map((b) => b.text),
      ...intelligentStory.sections.flatMap((s) => s.statements.map((st) => st.text)),
    ].join(' ');

    expect(fullText).not.toMatch(/covid|pandemic|lockdown|macroeconomic|management decided/i);
  });
});
