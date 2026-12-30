import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { processFilingsDataset } from '../src/services/filingService.js';
import {
  buildInteractiveTimelineEvents,
  buildYearByYearSimpleStory,
  filterTimelineEvents,
} from '../src/utils/timelineUtils.js';

const rawJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/filings.json'), 'utf-8')
);
const processed = processFilingsDataset(rawJson);

describe('Interactive Company Timeline Utilities', () => {
  const events = buildInteractiveTimelineEvents(processed);

  it('includes all 18 unique chronological events with required metadata fields', () => {
    expect(events).toHaveLength(18);
    expect(events[0].id).toBe('S1001');
    expect(events[0].form).toBe('Incorporation');
    expect(events[events.length - 1].id).toBe('S1266');

    for (const ev of events) {
      expect(ev.id).toBeTruthy();
      expect(ev.form).toBeTruthy();
      expect(ev.filedIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(ev.headline).toBeTruthy();
      expect(ev.raw).toBeTruthy();
    }

    // Verify chronological ordering by parsed date
    for (let i = 1; i < events.length; i += 1) {
      expect(events[i].filedIso >= events[i - 1].filedIso).toBe(true);
    }
  });

  it('flags suspicious dates visually without altering original filing dates', () => {
    const s1190 = events.find((e) => e.id === 'S1190');
    expect(s1190.rawFiled).toBe('2019-06-30');
    expect(s1190.hasCriticalDateAnomaly).toBe(true);
    expect(s1190.suspiciousDateFlags[0].label).toMatch(/204d Before Loan Reg/i);

    const s1081 = events.find((e) => e.id === 'S1081');
    expect(s1081.hasSuspiciousDate).toBe(true);
    expect(s1081.duplicateIndices).toEqual([6, 7]);

    const s1129 = events.find((e) => e.id === 'S1129');
    expect(s1129.hasSuspiciousDate).toBe(true);
  });

  it('filters accurately by financial year, filing type, and ID search', () => {
    const byFy = filterTimelineEvents(events, {
      fyFilter: '2021-22',
      formFilter: 'ALL',
      searchQuery: '',
      sortDirection: 'asc',
    });
    expect(byFy.map((e) => e.id)).toEqual(['S1166', 'S1171']);

    const byType = filterTimelineEvents(events, {
      fyFilter: 'ALL',
      formFilter: 'Director joined',
      searchQuery: '',
      sortDirection: 'asc',
    });
    expect(byType.map((e) => e.id)).toEqual(['S1131']);

    const bySearch = filterTimelineEvents(events, {
      fyFilter: 'ALL',
      formFilter: 'ALL',
      searchQuery: 's1190',
      sortDirection: 'asc',
    });
    expect(bySearch.map((e) => e.id)).toEqual(['S1190']);
  });

  it('builds a 9-year plain-English business story preserving missing FY 2020-21', () => {
    const story = buildYearByYearSimpleStory(processed);
    expect(story).toHaveLength(9);

    const fy20 = story.find((s) => s.financialYear === '2020-21');
    expect(fy20.status).toBe('MISSING');
    expect(fy20.story).toMatch(/No annual accounts/i);
    expect(fy20.citations).toEqual(['S1130', 'S1131']);
  });
});
