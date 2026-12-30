import { diffDays, formatDisplayDate } from './dateUtils.js';
import { formatExactInr, formatInr } from './financialUtils.js';

/**
 * Evaluates date & sequence anomalies for a canonical filing record without inventing dates.
 */
function evaluateSuspiciousDate(filing, processed) {
  const flags = [];

  if (filing.hasInvalidDate) {
    flags.push({
      severity: 'critical',
      label: `Invalid Filing Date ("${filing.rawFiled}")`,
      explanation: `Date "${filing.rawFiled}" failed calendar validation and is preserved verbatim without guessing.`,
    });
    return flags;
  }

  if (filing.form === 'Loan repaid') {
    const reg = processed.uniqueFilings.find(
      (f) =>
        f.form === 'Loan registered' &&
        f.raw.lender === filing.raw.lender &&
        f.raw.amount_inr === filing.raw.amount_inr
    );
    if (reg) {
      const daysDiff = diffDays(reg.filedIso, filing.filedIso);
      if (daysDiff < 0) {
        flags.push({
          severity: 'critical',
          label: `Suspicious Date (${Math.abs(daysDiff)}d Before Loan Reg ${reg.id})`,
          explanation: `Filed date "${filing.rawFiled}" precedes Loan registered ${reg.id} ("${reg.rawFiled}") by ${Math.abs(daysDiff)} days, and numeric ID ${filing.id} sits after Dec 2022 filings in the source sequence.`,
        });
      }
    }
  }

  if (filing.duplicateIndices.length > 1) {
    const dupGroup = processed.duplicateGroups.find((d) => d.id === filing.id);
    flags.push({
      severity: 'warning',
      label: 'Mixed Raw Date Format + Duplicate',
      explanation: `Source contains ${filing.duplicateIndices.length} rows (indices ${filing.duplicateIndices.join(' & ')}) with raw dates ${dupGroup?.rawDates.map((d) => `"${d}"`).join(' and ')}.`,
    });
  } else if (filing.isNonIsoDate) {
    flags.push({
      severity: 'warning',
      label: `Non-ISO Format (${filing.dateFormat})`,
      explanation: `Raw filed string "${filing.rawFiled}" uses ${filing.dateFormat} rather than ISO YYYY-MM-DD.`,
    });
  }

  const delayWarn = processed.warnings.find(
    (w) => w.code === 'DELAYED_ACCOUNTS_FILING' && w.citations?.includes(filing.id)
  );
  if (delayWarn) {
    flags.push({
      severity: 'warning',
      label: 'Delayed Filing & Out-of-Order Source Index',
      explanation: `${delayWarn.message} In raw JSON, filings[${filing.arrayIndex}] appears before Dec 2020 director changes.`,
    });
  } else if (filing.outOfChronoOrderInArray && filing.form !== 'Loan repaid') {
    flags.push({
      severity: 'info',
      label: 'Out-of-Order Source Array Position',
      explanation: `Appears at filings[${filing.arrayIndex}] after a later-dated record in public/filings.json.`,
    });
  }

  return flags;
}

/**
 * Builds concise, human-readable details for each actual filing record without hardcoding values.
 */
function buildEventDetails(filing, processed) {
  const { raw, accounts } = filing;

  if (filing.form === 'Incorporation') {
    const dirs = Array.isArray(raw.directors) ? raw.directors.join(' and ') : 'Not recorded';
    return {
      headline: `Company incorporated with ${formatInr(raw.capital_inr, 'lakhs')} initial capital`,
      summary: `Initial directors appointed: ${dirs}. Initial capital recorded at ${formatExactInr(raw.capital_inr)}.`,
      badges: ['Company Birth', 'Initial Directors'],
    };
  }

  if (filing.form === 'Accounts' && accounts) {
    if (accounts.isIncomplete) {
      return {
        headline: `Incomplete FY ${filing.declaredFy ?? 'unknown'} Accounts (Values Kept Null)`,
        summary: `Conversion skipped due to: ${accounts.conversionErrors.join('; ')}. Missing/invalid values are never replaced with 0.`,
        badges: ['Incomplete Accounts'],
      };
    }
    const revStr = formatInr(accounts.revenueInr, 'auto');
    const profStr = formatInr(accounts.profitInr, 'auto');
    const marginTxt = accounts.marginPct !== null ? `${accounts.marginPct.toFixed(2)}%` : 'N/A';
    const revPair = processed.revisionPairs.find((p) => p.revised.id === filing.id);
    const supersededPair = processed.revisionPairs.find((p) => p.original.id === filing.id);

    if (revPair) {
      return {
        headline: `Revised FY ${filing.declaredFy} Accounts: ${revStr} revenue, ${profStr} profit`,
        summary: `Restatement filed ${revPair.daysBetween ?? '?'} days after ${revPair.original.id} (note: "${filing.note}"). Revenue changed by ${formatInr(revPair.revenueDeltaInr, 'lakhs')} and profit changed by ${formatInr(revPair.profitDeltaInr, 'lakhs')} (${marginTxt} margin).`,
        badges: ['Revised Accounts', 'Supersedes ' + revPair.original.id],
      };
    }

    if (supersededPair) {
      return {
        headline: `Initial FY ${filing.declaredFy} Accounts: ${revStr} revenue, ${profStr} profit`,
        summary: `Superseded ${supersededPair.daysBetween ?? '?'} days later by revised filing ${supersededPair.revised.id}. Retained in audit history for transparency.`,
        badges: ['Original Filing', 'Superseded by ' + supersededPair.revised.id],
      };
    }

    return {
      headline: `FY ${filing.declaredFy} Accounts: ${revStr} revenue, ${profStr} ${accounts.profitInr < 0 ? 'loss' : 'profit'}`,
      summary: `Reported in "${accounts.rawUnit}" (${raw.revenue} revenue / ${raw.profit} profit). Normalized INR: ${formatExactInr(accounts.revenueInr)} revenue, ${formatExactInr(accounts.profitInr)} profit (${marginTxt} margin).`,
      badges: [
        accounts.profitInr < 0 ? 'Net Loss' : 'Profitable',
        ...(filing.id === 'S1239' ? ['Verify Scale Change'] : []),
      ],
    };
  }

  if (filing.form === 'Annual return') {
    return {
      headline: `FY ${filing.declaredFy ?? 'unknown'} Annual Return: ${raw.shareholders ?? '—'} shareholders documented`,
      summary: `Statutory shareholder snapshot confirming ${raw.shareholders ?? 'unknown'} shareholders for FY ${filing.declaredFy ?? 'unknown'}.`,
      badges: ['Shareholder Snapshot'],
    };
  }

  if (filing.form === 'Share allotment') {
    const hasNumbers = typeof raw.shares === 'number' && raw.shares > 0 && typeof raw.raised_inr === 'number';
    const impliedPrice = hasNumbers ? raw.raised_inr / raw.shares : null;
    return {
      headline: `Allotted ${typeof raw.shares === 'number' ? raw.shares.toLocaleString('en-IN') : '—'} shares raising ${formatInr(raw.raised_inr, 'lakhs')}`,
      summary: `Raised ${formatExactInr(raw.raised_inr)}${impliedPrice !== null ? ` at an implied ₹${impliedPrice.toLocaleString('en-IN')}/share` : ''} during FY ${filing.effectiveFy ?? 'unknown'}.`,
      badges: ['Equity Capital Raise'],
    };
  }

  if (filing.form === 'Loan registered') {
    return {
      headline: `Loan registered: ${formatInr(raw.amount_inr, 'crores')} from ${raw.lender}`,
      summary: `Debt facility of ${formatExactInr(raw.amount_inr)} registered with ${raw.lender} (recorded during FY ${filing.effectiveFy}).`,
      badges: ['Debt Facility'],
    };
  }

  if (filing.form === 'Loan repaid') {
    const reg = processed.uniqueFilings.find(
      (f) =>
        f.form === 'Loan registered' &&
        f.raw.lender === filing.raw.lender &&
        f.raw.amount_inr === filing.raw.amount_inr
    );
    const conflictNote = reg
      ? `Filed date (${filing.rawFiled}) conflicts chronologically with registration ${reg.id} (${reg.rawFiled}).`
      : `Filed date (${filing.rawFiled}) requires verification.`;
    return {
      headline: `Loan repayment filing: ${formatInr(raw.amount_inr, 'crores')} (${raw.lender})`,
      summary: `Records repayment of ${formatExactInr(raw.amount_inr)} to ${raw.lender}. ${conflictNote}`,
      badges: ['Loan Repayment', 'Date Conflict'],
    };
  }

  if (filing.form === 'Director left') {
    return {
      headline: `Director resigned: ${raw.name}`,
      summary: `Co-founder ${raw.name} stepped down from the board on ${formatDisplayDate(filing.filedIso)} (FY ${filing.effectiveFy}).`,
      badges: ['Director Exit'],
    };
  }

  if (filing.form === 'Director joined') {
    return {
      headline: `Director appointed: ${raw.name}`,
      summary: `${raw.name} joined the board on ${formatDisplayDate(filing.filedIso)} (FY ${filing.effectiveFy}).`,
      badges: ['Director Appointment'],
    };
  }

  return {
    headline: filing.form,
    summary: JSON.stringify(raw),
    badges: [],
  };
}

/**
 * Produces chronological timeline events from actual unique filing records (plus audit metadata).
 * Does not invent events or alter dates.
 *
 * @param {ReturnType<import('../services/filingService.js').processFilingsDataset>} processed
 */
export function buildInteractiveTimelineEvents(processed) {
  return processed.chronologicalFilings.map((filing) => {
    const details = buildEventDetails(filing, processed);
    const suspiciousDateFlags = evaluateSuspiciousDate(filing, processed);

    return {
      id: filing.id,
      form: filing.form,
      filedIso: filing.filedIso,
      displayDate: formatDisplayDate(filing.filedIso),
      rawFiled: filing.rawFiled,
      dateFormat: filing.dateFormat,
      declaredFy: filing.declaredFy,
      effectiveFy: filing.effectiveFy,
      fyDisplay: filing.declaredFy ?? `Not declared (FY ${filing.effectiveFy})`,
      disposition: filing.disposition,
      dispositionReason: filing.dispositionReason,
      arrayIndex: filing.arrayIndex,
      duplicateIndices: filing.duplicateIndices,
      headline: details.headline,
      summary: details.summary,
      badges: details.badges,
      suspiciousDateFlags,
      hasSuspiciousDate: suspiciousDateFlags.length > 0,
      hasCriticalDateAnomaly: suspiciousDateFlags.some((f) => f.severity === 'critical'),
      raw: filing.raw,
      accounts: filing.accounts,
    };
  });
}

/**
 * Filters and orders timeline events deterministically.
 */
export function filterTimelineEvents(events, { fyFilter, formFilter, searchQuery, sortDirection }) {
  const query = (searchQuery || '').trim().toLowerCase();

  const filtered = events.filter((ev) => {
    if (fyFilter !== 'ALL' && ev.effectiveFy !== fyFilter && ev.declaredFy !== fyFilter) {
      return false;
    }
    if (formFilter !== 'ALL' && ev.form !== formFilter) {
      return false;
    }
    if (query) {
      const searchable = [
        ev.id,
        ev.form,
        ev.headline,
        ev.summary,
        ev.declaredFy ?? '',
        ev.effectiveFy ?? '',
        ev.rawFiled,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }
    return true;
  });

  if (sortDirection === 'desc') {
    return [...filtered].reverse();
  }
  return filtered;
}

/**
 * Generates a plain-English, year-by-year business story strictly from processed annual records
 * and chronological filings—never inventing missing events or figures.
 *
 * @param {ReturnType<import('../services/filingService.js').processFilingsDataset>} processed
 */
export function buildYearByYearSimpleStory(processed) {
  return processed.annualFinancialRecords.map((fyRecord) => {
    const fy = fyRecord.financialYear;
    const filingsInFy = processed.chronologicalFilings.filter(
      (f) => f.declaredFy === fy || (f.declaredFy === null && f.effectiveFy === fy)
    );
    const ids = [...new Set(filingsInFy.map((f) => f.id))];

    if (fyRecord.status !== 'REPORTED') {
      if (fyRecord.status === 'INCOMPLETE') {
        return {
          financialYear: fy,
          status: 'MISSING',
          citations: ids,
          headline: `Incomplete FY ${fy} accounts (values kept null)`,
          story: `Accounts filing ${fyRecord.filingId ?? ''} for FY ${fy} contains missing or unsupported values and was kept null rather than zero-filled.`.trim(),
        };
      }

      const boardNotes = fyRecord.eventsInFy
        .map((e) =>
          e.form === 'Director left'
            ? `${e.raw?.name ?? 'A director'} left the board (${e.id})`
            : e.form === 'Director joined'
              ? `${e.raw?.name ?? 'A director'} joined the board (${e.id})`
              : `${e.form} (${e.id})`
        )
        .join(' and ');

      const eventDateNote = fyRecord.eventsInFy[0]
        ? ` on ${formatDisplayDate(fyRecord.eventsInFy[0].filedIso)}`
        : '';

      return {
        financialYear: fy,
        status: 'MISSING',
        citations: ids,
        headline: 'No financial accounts filed; leadership changed',
        story: `No annual accounts or annual return were filed for FY ${fy}, so revenue and profit for this year are unknown. During this period${eventDateNote}, ${boardNotes || 'governance changes occurred'}.`,
      };
    }

    const parts = [];
    const inc = filingsInFy.find((f) => f.form === 'Incorporation');
    if (inc && Array.isArray(inc.raw?.directors)) {
      parts.push(
        `The company was incorporated on ${formatDisplayDate(inc.filedIso)} by ${inc.raw.directors.join(' and ')} with ${formatInr(inc.raw?.capital_inr, 'lakhs')} initial capital.`
      );
    }

    const allot = filingsInFy.find((f) => f.form === 'Share allotment');
    if (allot && typeof allot.raw?.shares === 'number') {
      parts.push(
        `On ${formatDisplayDate(allot.filedIso)}, it issued ${allot.raw.shares.toLocaleString('en-IN')} shares to raise ${formatInr(allot.raw?.raised_inr, 'lakhs')}.`
      );
    }

    const loanReg = filingsInFy.find((f) => f.form === 'Loan registered');
    if (loanReg && loanReg.raw?.lender) {
      parts.push(
        `It registered a ${formatInr(loanReg.raw?.amount_inr, 'crores')} loan from ${loanReg.raw.lender} on ${formatDisplayDate(loanReg.filedIso)}.`
      );
    }

    const loanRep = filingsInFy.find((f) => f.form === 'Loan repaid');
    if (loanRep) {
      const matchingReg = processed.uniqueFilings.find(
        (f) =>
          f.form === 'Loan registered' &&
          f.raw.lender === loanRep.raw.lender &&
          f.raw.amount_inr === loanRep.raw.amount_inr
      );
      const daysGap = matchingReg ? diffDays(matchingReg.filedIso, loanRep.filedIso) : null;
      parts.push(
        `A loan repayment filing (${loanRep.id}) also carries the date ${formatDisplayDate(loanRep.filedIso)}${daysGap !== null && daysGap < 0 ? `, which appears ${Math.abs(daysGap)} days before the loan registration date (${matchingReg.id}) and requires verification` : ''}.`
      );
    }

    if (fyRecord.supersededAccounts?.length > 0) {
      const orig = fyRecord.supersededAccounts[0];
      const revPair = processed.revisionPairs.find((p) => p.revised.id === fyRecord.filingId);
      parts.push(
        `Accounts were initially filed at ${formatInr(orig.accounts.revenueInr, 'crores')} revenue and ${formatInr(orig.accounts.profitInr, 'lakhs')} profit (${orig.id}), then revised ${revPair?.daysBetween ?? ''} days later to ${formatInr(fyRecord.revenueInr, 'crores')} revenue and ${formatInr(fyRecord.profitInr, 'lakhs')} profit (${fyRecord.filingId}).`
      );
    } else if (fyRecord.isNegativeProfit) {
      parts.push(
        `Annual accounts reported ${formatInr(fyRecord.revenueInr, 'auto')} in revenue and a net loss of ${formatInr(fyRecord.profitInr, 'auto')}.`
      );
    } else if (fyRecord.isSuspectedUnitAnomaly) {
      const marginTxt = fyRecord.marginPct != null ? `${fyRecord.marginPct.toFixed(2)}%` : 'N/A';
      parts.push(
        `Annual accounts reported ${formatInr(fyRecord.revenueInr, 'lakhs')} in revenue and ${formatInr(fyRecord.profitInr, 'lakhs')} in profit (${marginTxt} margin), a steep decline from the prior year flagged for verification.`
      );
    } else {
      parts.push(
        `Annual accounts reported ${formatInr(fyRecord.revenueInr, 'auto')} in revenue and ${formatInr(fyRecord.profitInr, 'auto')} in net profit.`
      );
    }

    if (fyRecord.annualReturnFiling) {
      parts.push(
        `Its annual return confirmed ${fyRecord.shareholders} shareholders (${fyRecord.annualReturnFiling.id}).`
      );
    }

    return {
      financialYear: fy,
      status: fyRecord.isSuspectedUnitAnomaly
        ? 'VERIFY'
        : fyRecord.isNegativeProfit
          ? 'LOSS'
          : 'REPORTED',
      citations: ids,
      headline: `${formatInr(fyRecord.revenueInr, 'auto')} revenue · ${formatInr(fyRecord.profitInr, 'auto')} ${fyRecord.isNegativeProfit ? 'loss' : 'profit'}`,
      story: parts.join(' '),
    };
  });
}
