import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AlertTriangle, FileWarning, RefreshCw } from 'lucide-react';
import { useCompanyStory } from './hooks/useCompanyStory.js';
import { useAnalystChat } from './hooks/useAnalystChat.js';
import { Button } from './components/Button.jsx';
import { EmptyState } from './components/EmptyState.jsx';
import { FilingProvenanceDrawer } from './components/FilingProvenanceDrawer.jsx';
import { Layout } from './components/Layout.jsx';
import { LoadingSkeleton } from './components/LoadingSkeleton.jsx';
import { StoryOverviewPage } from './pages/StoryOverviewPage.jsx';

const CompanyTimelinePage = lazy(() =>
  import('./pages/CompanyTimelinePage.jsx').then((m) => ({ default: m.CompanyTimelinePage }))
);
const FinancialAnalyticsPage = lazy(() =>
  import('./pages/FinancialAnalyticsPage.jsx').then((m) => ({ default: m.FinancialAnalyticsPage }))
);
const FilingsLedgerPage = lazy(() =>
  import('./pages/FilingsLedgerPage.jsx').then((m) => ({ default: m.FilingsLedgerPage }))
);
const DataQualityPage = lazy(() =>
  import('./pages/DataQualityPage.jsx').then((m) => ({ default: m.DataQualityPage }))
);
const AnalystPage = lazy(() =>
  import('./pages/AnalystPage.jsx').then((m) => ({ default: m.AnalystPage }))
);

const ERROR_TROUBLESHOOTING = {
  MISSING_JSON_FILE: 'Verify that public/filings.json exists and is served by Vite/Vercel.',
  MALFORMED_JSON: 'Check public/filings.json for syntax errors (trailing commas, invalid quotes).',
  INVALID_DATASET_STRUCTURE:
    'Ensure the JSON root is an object with non-empty "company" string and "filings" array.',
  NETWORK_LOAD_ERROR: 'Check your local dev server or browser network connection and retry.',
};

export function App() {
  const {
    loading,
    error,
    retry,
    story,
    unitMode,
    setUnitMode,
    showDiagnosticOverlay,
    setShowDiagnosticOverlay,
    inspectedFilingId,
    inspectedRecords,
    openProvenance,
    closeProvenance,
  } = useCompanyStory();

  const chat = useAnalystChat(story);

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error || !story) {
    const code = error?.code ?? 'DATASET_LOAD_ERROR';
    const hint = ERROR_TROUBLESHOOTING[code] ?? 'Retry loading the filings dataset.';

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-6">
        <div className="fs-card max-w-lg border-red-200 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-red-50 p-2 text-red-700 shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div className="space-y-1">
              <div className="font-mono text-[11px] font-bold uppercase text-red-700">
                {code}
              </div>
              <h1 className="font-display text-base font-bold text-[#0B1F3A]">
                Unable to Load Company Filings Dataset
              </h1>
              <p className="text-sm text-slate-700 leading-relaxed">
                {error?.message ?? 'An unexpected error occurred while reading public/filings.json.'}
              </p>
              <p className="text-xs text-slate-500">{hint}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            <Button variant="primary" size="sm" onClick={retry}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Loading Dataset</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const recordErrorCount = story.normalized.recordErrors?.length ?? 0;

  return (
    <>
      <Layout story={story} unitMode={unitMode} onUnitModeChange={setUnitMode}>
        {/* Graceful Warning Strip if any individual records were isolated */}
        {recordErrorCount > 0 && (
          <div
            role="alert"
            className="mb-5 flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <FileWarning className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
              <div>
                <strong>
                  {recordErrorCount} incomplete or invalid filing record(s) isolated safely:
                </strong>{' '}
                Missing or unsupported values remain <code className="font-mono">null</code> (never
                replaced with zero) so valid filings still render cleanly. Inspect details in Data
                Quality or Filing Explorer.
              </div>
            </div>
          </div>
        )}

        {!story.hasAnyFilings ? (
          <EmptyState
            title={`No Filings Found for ${story.company}`}
            description="The dataset loaded successfully, but the filings array is empty (0 records). Missing filings are never replaced with fabricated figures or zeros."
            actionLabel="Reload Dataset"
            onAction={retry}
          />
        ) : (
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                className="fs-card p-8 text-center text-sm text-slate-600"
              >
                Loading view...
              </div>
            }
          >
            <Routes>
              <Route
                path="/"
                element={
                  <StoryOverviewPage
                    story={story}
                    unitMode={unitMode}
                    showDiagnosticOverlay={showDiagnosticOverlay}
                    onToggleDiagnostic={() => setShowDiagnosticOverlay((v) => !v)}
                    onInspect={openProvenance}
                  />
                }
              />
              <Route
                path="/timeline"
                element={<CompanyTimelinePage story={story} onInspect={openProvenance} />}
              />
              <Route
                path="/analytics"
                element={
                  <FinancialAnalyticsPage
                    story={story}
                    unitMode={unitMode}
                    onInspect={openProvenance}
                  />
                }
              />
              <Route
                path="/filings"
                element={
                  <FilingsLedgerPage
                    story={story}
                    unitMode={unitMode}
                    showDiagnosticOverlay={showDiagnosticOverlay}
                    onToggleDiagnostic={() => setShowDiagnosticOverlay((v) => !v)}
                    onInspect={openProvenance}
                  />
                }
              />
              <Route
                path="/data-quality"
                element={<DataQualityPage story={story} onInspect={openProvenance} />}
              />
              <Route
                path="/analyst"
                element={<AnalystPage chat={chat} onInspect={openProvenance} />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        )}
      </Layout>

      <FilingProvenanceDrawer
        filingId={inspectedFilingId}
        records={inspectedRecords}
        onClose={closeProvenance}
      />
    </>
  );
}

export default App;
