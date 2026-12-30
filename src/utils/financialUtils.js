/**
 * Deterministic financial normalization, calculation, and Indian numbering formatters.
 *
 * Design guarantees:
 * - Missing, null, or invalid values stay null and are NEVER coerced to 0.
 * - Calculations use deterministic rounding to prevent IEEE-754 drift.
 * - Safe variants allow isolating bad records without crashing the application.
 */

export const UNIT_MULTIPLIERS = Object.freeze({
  rupees: 1,
  lakhs: 100_000,
  crores: 10_000_000,
});

export const SUPPORTED_UNITS = Object.freeze(Object.keys(UNIT_MULTIPLIERS));

const INR_EXACT_FORMATTER = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const EN_IN_DECIMAL_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function isValidFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Strict INR normalizer (returns null for null/undefined, throws on bad number or unknown unit).
 */
export function normalizeToInr(value, unit) {
  if (value === null || value === undefined) {
    return null;
  }
  if (!isValidFiniteNumber(value)) {
    throw new Error(`Invalid numeric financial value: ${String(value)}`);
  }
  const multiplier = UNIT_MULTIPLIERS[unit];
  if (!multiplier) {
    throw new Error(
      `Unsupported financial unit "${String(unit)}". Expected one of: ${SUPPORTED_UNITS.join(', ')}.`
    );
  }
  return Number((value * multiplier).toFixed(2));
}

/**
 * Non-throwing INR normalizer for resilient ingestion of incomplete/unknown-unit records.
 * Returns { ok, valueInr, error } with valueInr strictly null when invalid (never 0).
 */
export function safeNormalizeToInr(value, unit) {
  if (value === null || value === undefined) {
    return { ok: false, valueInr: null, error: 'Missing numeric financial value.' };
  }
  if (!isValidFiniteNumber(value)) {
    return { ok: false, valueInr: null, error: `Invalid numeric value "${String(value)}".` };
  }
  const multiplier = UNIT_MULTIPLIERS[unit];
  if (!multiplier) {
    return {
      ok: false,
      valueInr: null,
      error: `Unknown financial unit "${String(unit)}" (supported: ${SUPPORTED_UNITS.join(', ')}).`,
    };
  }
  return {
    ok: true,
    valueInr: Number((value * multiplier).toFixed(2)),
    error: null,
  };
}

export function convertInrToScale(inrAmount, targetUnit) {
  if (inrAmount === null || inrAmount === undefined) {
    return null;
  }
  if (!isValidFiniteNumber(inrAmount)) {
    throw new Error(`Invalid INR amount: ${String(inrAmount)}`);
  }
  const multiplier = UNIT_MULTIPLIERS[targetUnit];
  if (!multiplier) {
    throw new Error(`Unsupported target unit "${String(targetUnit)}".`);
  }
  return inrAmount / multiplier;
}

export function calculateNetMarginPct(profitInr, revenueInr) {
  if (
    !isValidFiniteNumber(profitInr) ||
    !isValidFiniteNumber(revenueInr) ||
    revenueInr === 0
  ) {
    return null;
  }
  return Number(((profitInr / revenueInr) * 100).toFixed(4));
}

export function calculatePeriodChange(currentValue, previousValue) {
  if (!isValidFiniteNumber(currentValue) || !isValidFiniteNumber(previousValue)) {
    return null;
  }
  const absoluteDiff = Number((currentValue - previousValue).toFixed(2));
  const pctChange =
    previousValue === 0
      ? null
      : Number((((currentValue - previousValue) / Math.abs(previousValue)) * 100).toFixed(4));
  return { absoluteDiff, pctChange };
}

export function calculateCagrPct(startValue, endValue, periods) {
  if (
    !isValidFiniteNumber(startValue) ||
    !isValidFiniteNumber(endValue) ||
    !isValidFiniteNumber(periods) ||
    startValue <= 0 ||
    endValue <= 0 ||
    periods <= 0
  ) {
    return null;
  }
  return Number(((Math.pow(endValue / startValue, 1 / periods) - 1) * 100).toFixed(4));
}

export function formatExactInr(amount) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  const sign = amount < 0 ? '-' : '';
  return `${sign}₹${INR_EXACT_FORMATTER.format(Math.abs(Math.round(amount)))}`;
}

export function formatInr(amount, mode = 'auto') {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);

  if (mode === 'exact') {
    return formatExactInr(amount);
  }
  if (mode === 'crores') {
    return `${sign}₹${EN_IN_DECIMAL_FORMATTER.format(abs / 10_000_000)} Cr`;
  }
  if (mode === 'lakhs') {
    return `${sign}₹${EN_IN_DECIMAL_FORMATTER.format(abs / 100_000)} L`;
  }

  if (abs >= 10_000_000) {
    return `${sign}₹${EN_IN_DECIMAL_FORMATTER.format(abs / 10_000_000)} Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${EN_IN_DECIMAL_FORMATTER.format(abs / 100_000)} L`;
  }
  return formatExactInr(amount);
}

export function formatPercent(pct, showPlus = true) {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return 'N/A';
  const sign = pct > 0 && showPlus ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

export function formatCount(num) {
  if (num === null || num === undefined || Number.isNaN(num)) return '—';
  return INR_EXACT_FORMATTER.format(num);
}
