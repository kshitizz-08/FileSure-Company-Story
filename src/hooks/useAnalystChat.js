import { useCallback, useState } from 'react';
import {
  answerAnalystQuestion,
  SUGGESTED_ANALYST_QUESTIONS,
} from '../services/analystService.js';

let messageSeq = 0;

/**
 * Manages the grounded Filing Analyst chat state and transcript export.
 */
export function useAnalystChat(story) {
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask any question about Tarangini Packaging Private Limited filings, normalized INR figures, anomalies (S1081, S1190, S1239), or missing data. Every answer cites exact filing IDs from public/filings.json.',
      citations: ['S1001', 'S1171', 'S1266'],
      groundingStatus: 'VERIFIED',
      timestamp: new Date().toISOString(),
    },
  ]);

  const askQuestion = useCallback(
    (questionText) => {
      if (!story) return;
      const trimmed = (questionText || '').trim();
      if (!trimmed) return;

      const userMsg = {
        id: `u-${Date.now()}-${++messageSeq}`,
        role: 'user',
        text: trimmed,
        citations: [],
        timestamp: new Date().toISOString(),
      };

      const result = answerAnalystQuestion(trimmed, story);
      const assistantMsg = {
        id: `a-${Date.now()}-${++messageSeq}`,
        role: 'assistant',
        text: result.answer,
        citations: result.citations,
        groundingStatus: result.groundingStatus,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
    },
    [story]
  );

  const clearChat = useCallback(() => {
    setMessages((prev) => prev.slice(0, 1));
  }, []);

  const exportMarkdown = useCallback(() => {
    const lines = [
      `# FileSure Filing Analyst Session — ${story?.company ?? 'Company'}`,
      `Exported: ${new Date().toISOString()}`,
      '',
    ];
    for (const msg of messages) {
      const heading = msg.role === 'user' ? '## User' : `## Analyst (${msg.groundingStatus ?? 'GROUNDED'})`;
      lines.push(heading, msg.text);
      if (msg.citations?.length) {
        lines.push(`**Citations:** ${msg.citations.map((c) => `[${c}]`).join(', ')}`);
      }
      lines.push('');
    }
    return lines.join('\n');
  }, [messages, story]);

  return {
    messages,
    suggestedQuestions: SUGGESTED_ANALYST_QUESTIONS,
    askQuestion,
    clearChat,
    exportMarkdown,
  };
}
