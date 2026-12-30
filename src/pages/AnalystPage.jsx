import { ShieldCheck } from 'lucide-react';
import { AnalystPanel } from '../components/AnalystPanel.jsx';
import { Card, CardHeader } from '../components/Card.jsx';

/**
 * Full-page Grounded Filing Analyst workspace and non-hallucination guardrails specification.
 */
export function AnalystPage({ chat, onInspect }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 min-w-0">
        <AnalystPanel chat={chat} onInspect={onInspect} />
      </div>

      <aside className="space-y-4">
        <Card className="space-y-3">
          <CardHeader
            title="AI Grounding & Non-Hallucination Contract"
            icon={ShieldCheck}
            iconTone="positive"
          />

          <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-disc pl-4">
            <li>
              <strong className="text-[#0B1F3A]">Zero Free-Form Arithmetic:</strong> INR conversions,
              margins, YoY changes, and reconciliation sums are computed deterministically before
              response synthesis.
            </li>
            <li>
              <strong className="text-[#0B1F3A]">Mandatory Provenance:</strong> Every factual answer
              cites clickable <code className="font-mono">[Sxxxx]</code> filing IDs verified against{' '}
              <code className="font-mono">public/filings.json</code>.
            </li>
            <li>
              <strong className="text-[#0B1F3A]">Explicit Refusals:</strong> Missing FY 2020-21
              figures, shareholder names, DINs, balance-sheet items, and disputed loan settlement dates
              are flagged as unavailable or conflicting rather than guessed.
            </li>
            <li>
              <strong className="text-[#0B1F3A]">Transcript Archival:</strong> Export any due-diligence
              Q&A session as Markdown for <code className="font-mono">ai-chats/</code>.
            </li>
          </ul>
        </Card>
      </aside>
    </div>
  );
}
