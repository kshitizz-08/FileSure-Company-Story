/**
 * Date parsing and Indian Financial Year (Apr 1 - Mar 31) utilities.
 * Supports ISO (YYYY-MM-DD) and DD/MM/YYYY formats, plus safe non-throwing helpers.
 */

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_SLASH_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function buildValidatedDate(year, month, day) {
  const utcMs = Date.UTC(year, month - 1, day);
  const d = new Date(utcMs);
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: ${year}-${month}-${day}`);
  }
  const isoDate = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { isoDate, timestampMs: utcMs };
}

/**
 * Strict date parser (throws on invalid dates).
 * @param {string} rawDate
 */
export function parseFilingDate(rawDate) {
  if (typeof rawDate !== 'string') {
    throw new Error(`Expected string date, received ${typeof rawDate}`);
  }
  const trimmed = rawDate.trim();

  const isoMatch = ISO_DATE_RE.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const { isoDate, timestampMs } = buildValidatedDate(Number(y), Number(m), Number(d));
    return { rawDate, isoDate, timestampMs, format: 'YYYY-MM-DD', isNonIso: false };
  }

  const dmyMatch = DMY_SLASH_RE.exec(trimmed);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const { isoDate, timestampMs } = buildValidatedDate(Number(y), Number(m), Number(d));
    return { rawDate, isoDate, timestampMs, format: 'DD/MM/YYYY', isNonIso: true };
  }

  throw new Error(`Unsupported or invalid filing date: "${rawDate}"`);
}

/**
 * Safe non-throwing date parser for resilient pipeline ingestion.
 * @param {unknown} rawDate
 */
export function safeParseFilingDate(rawDate) {
  try {
    const parsed = parseFilingDate(rawDate);
    return { ok: true, ...parsed, error: null };
  } catch (err) {
    return {
      ok: false,
      rawDate: rawDate == null ? 'null' : String(rawDate),
      isoDate: null,
      timestampMs: null,
      format: 'INVALID',
      isNonIso: true,
      error: err.message,
    };
  }
}

/**
 * Derives Indian Financial Year (April 1 to March 31) from an ISO date.
 * Returns null if isoDate is null/invalid rather than crashing.
 * @param {string|null|undefined} isoDate
 * @returns {string|null}
 */
export function deriveFinancialYear(isoDate) {
  if (typeof isoDate !== 'string') return null;
  const match = ISO_DATE_RE.exec(isoDate);
  if (!match) {
    throw new Error(`deriveFinancialYear requires ISO YYYY-MM-DD, got "${isoDate}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

/**
 * Computes signed calendar day difference (end - start).
 * Returns null if either date is missing or invalid.
 */
export function diffDays(startIso, endIso) {
  if (!startIso || !endIso) return null;
  const start = safeParseFilingDate(startIso);
  const end = safeParseFilingDate(endIso);
  if (!start.ok || !end.ok) return null;
  return Math.round((end.timestampMs - start.timestampMs) / 86_400_000);
}

/**
 * Parses start year from "YYYY-YY" label.
 */
export function fyStartYear(fyLabel) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(fyLabel ?? ''));
  if (!match) {
    throw new Error(`Invalid FY label: "${fyLabel}"`);
  }
  return Number(match[1]);
}

/**
 * Generates an inclusive ordered list of Indian FY strings from startFy to endFy.
 * Safely caps abnormally wide ranges and returns [] when startFy/endFy are missing.
 */
export function enumerateFinancialYears(startFy, endFy) {
  if (!startFy || !endFy) return [];
  const start = fyStartYear(startFy);
  const end = fyStartYear(endFy);
  if (end < start) return [];
  if (end - start > 200) {
    throw new Error(`Fiscal year span ${startFy}..${endFy} exceeds 200-year safety limit.`);
  }
  const result = [];
  for (let y = start; y <= end; y += 1) {
    result.push(`${y}-${String((y + 1) % 100).padStart(2, '0')}`);
  }
  return result;
}

const DISPLAY_DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Formats an ISO date string into readable Indian display format (e.g., "11 Jul 2016").
 * Safely handles null or invalid dates without throwing.
 * @param {string|null|undefined} isoDate
 * @param {string} [fallback='Date Unavailable']
 * @returns {string}
 */
export function formatDisplayDate(isoDate, fallback = 'Date Unavailable') {
  if (!isoDate || typeof isoDate !== 'string') return fallback;
  const parsed = safeParseFilingDate(isoDate);
  if (!parsed.ok) return `Invalid (${parsed.rawDate})`;
  return DISPLAY_DATE_FORMATTER.format(new Date(parsed.timestampMs));
}
