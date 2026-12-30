import { useState } from 'react';
import { Bot, Download, Send, Sparkles, Trash2 } from 'lucide-react';
import { AnomalyBadge } from './AnomalyBadge.jsx';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';
import { CitationBadge } from './CitationBadge.jsx';

const GROUNDING_TONE = {
  VERIFIED: { tone: 'positive', label: 'Grounded & Verified' },
  ANOMALY_CONFLICT: { tone: 'critical', label: 'Anomaly Highlighted' },
  MISSING_DATA_FLAGGED: { tone: 'warning', label: 'Missing Data Gap' },
  PARTIAL_UNOBSERVABLE: { tone: 'warning', label: 'Partially Unobservable' },
  UNAVAILABLE_IN_DATASET: { tone: 'info', label: 'Refused: Not in Dataset' },
};

/**
 * Grounded Filing Analyst interface using FileSure deep navy header, high-contrast messages,
 * touch-friendly prompt pills, and zero-hallucination provenance chips.
 */
export function AnalystPanel({ chat, onInspect }) {
  const [input, setInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    chat.askQuestion(input);
    setInput('');
  };

  const handleDownloadTranscript = () => {
    const md = chat.exportMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `filesure-analyst-session-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card padding="p-0" className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#0B1F3A] px-4 sm:px-5 py-3.5 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-400 shrink-0">
            <Bot className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-white truncate">
              Grounded Filing Analyst
            </h2>
            <p className="text-[11px] text-slate-300 truncate">
              Deterministic evidence retrieval over{' '}
              <code className="font-mono">public/filings.json</code>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="subtle"
            size="sm"
            onClick={handleDownloadTranscript}
            aria-label="Export conversation transcript as Markdown"
            className="bg-white/10 text-white border-white/15 hover:bg-white/20 focus-visible:outline-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export</span>
          </Button>
          <Button
            variant="subtle"
            size="sm"
            onClick={chat.clearChat}
            title="Reset conversation"
            aria-label="Reset conversation"
            className="bg-white/10 text-white border-white/15 hover:bg-white/20 focus-visible:outline-white"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Suggested Forensic Queries */}
      <div className="border-b border-slate-200 bg-slate-50 px-4 sm:px-5 py-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5 text-[#0B1F3A]" aria-hidden="true" />
          <span>Suggested Due-Diligence Queries</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {chat.suggestedQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => chat.askQuestion(q)}
              className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-[#0B1F3A] transition-colors hover:border-[#0B1F3A]/40 hover:bg-slate-100 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation History */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Filing analyst conversation"
        className="max-h-[460px] overflow-y-auto p-4 sm:p-5 space-y-4 scrollbar-thin bg-[#F8FAFC]"
      >
        {chat.messages.map((msg) => {
          const isUser = msg.role === 'user';
          const badge = GROUNDING_TONE[msg.groundingStatus];
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-3xl rounded-xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                  isUser
                    ? 'bg-[#0B1F3A] text-white'
                    : 'border border-slate-200 bg-white text-slate-800'
                }`}
              >
                {!isUser && badge && (
                  <div className="mb-2">
                    <AnomalyBadge tone={badge.tone} label={badge.label} />
                  </div>
                )}
                <p>{msg.text}</p>
                {!isUser && msg.citations?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2">
                    <span className="text-[11px] font-semibold text-slate-600">Provenance:</span>
                    {[...new Set(msg.citations)].map((id) => (
                      <CitationBadge key={id} filingId={id} onInspect={onInspect} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 border-t border-slate-200 bg-white p-3.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Ask a question about Tarangini Packaging filings"
          placeholder="Ask about S1239 unit anomaly, S1102/S1190 loan, FY 2020-21, or any Sxxxx ID..."
          className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-[#0B1F3A] placeholder:text-slate-500 focus:border-[#0B1F3A] focus:bg-white"
        />
        <Button type="submit" variant="primary" size="md" disabled={!input.trim()}>
          <Send className="h-4 w-4" />
          <span>Ask Analyst</span>
        </Button>
      </form>
    </Card>
  );
}
