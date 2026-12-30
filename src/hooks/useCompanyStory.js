import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadFilingsJson, processFilingsDataset } from '../services/filingService.js';
import { runForensicAudit } from '../services/auditService.js';
import { buildCompanyStory } from '../services/storyService.js';

/**
 * Loads public/filings.json safely with retry support, loading/error states,
 * and deterministic normalization + audit derivation.
 */
export function useCompanyStory(datasetUrl = '/filings.json') {
  const [rawData, setRawData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryToken, setRetryToken] = useState(0);

  const [unitMode, setUnitMode] = useState('auto');
  const [showDiagnosticOverlay, setShowDiagnosticOverlay] = useState(false);
  const [inspectedFilingId, setInspectedFilingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    loadFilingsJson(datasetUrl)
      .then((payload) => {
        if (!cancelled) {
          setRawData(payload);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRawData(null);
          setError({
            code: err?.code ?? 'DATASET_LOAD_ERROR',
            message: err instanceof Error ? err.message : 'Unable to load filings dataset.',
          });
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [datasetUrl, retryToken]);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setRetryToken((n) => n + 1);
  }, []);

  const computed = useMemo(() => {
    if (!rawData) return { story: null, processingError: null };
    try {
      const processed = processFilingsDataset(rawData);
      const audit = runForensicAudit(processed);
      return { story: buildCompanyStory(processed, audit), processingError: null };
    } catch (err) {
      return {
        story: null,
        processingError: {
          code: err?.code ?? 'PROCESSING_ERROR',
          message: err instanceof Error ? err.message : 'Unable to process filings dataset.',
        },
      };
    }
  }, [rawData]);

  const inspectedRecords = useMemo(() => {
    if (!computed.story || !inspectedFilingId) return [];
    return computed.story.normalized.rawRecords.filter((r) => r.id === inspectedFilingId);
  }, [computed.story, inspectedFilingId]);

  return {
    loading,
    error: error ?? computed.processingError,
    retry,
    rawData,
    story: computed.story,
    unitMode,
    setUnitMode,
    showDiagnosticOverlay,
    setShowDiagnosticOverlay,
    inspectedFilingId,
    inspectedRecords,
    openProvenance: (id) => setInspectedFilingId(id),
    closeProvenance: () => setInspectedFilingId(null),
  };
}
