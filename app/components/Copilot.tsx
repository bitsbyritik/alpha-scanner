'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface CopilotProps {
  context?: Record<string, unknown>;
}

const QUICK_QUESTIONS = [
  'Which tokens look safest right now?',
  'Any rug pull red flags?',
  'What are whales accumulating?',
  'Best breakout opportunity?',
];

export default function Copilot({ context }: CopilotProps) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const responseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (responseRef.current) {
      responseRef.current.scrollTop = responseRef.current.scrollHeight;
    }
  }, [response]);

  const ask = useCallback(async (q: string) => {
    if (!q.trim() || loading) return;
    setResponse('');
    setLoading(true);
    setQuestion('');

    try {
      // Fetch live dashboard data to inject as context.
      let liveContext = context ?? {};
      try {
        const trendRes  = await fetch('/api/trending');
        const trendJson = await trendRes.json();
        const whaleRes  = await fetch('/api/whale-tracker');
        const whaleJson = await whaleRes.json();
        liveContext = {
          trending: trendJson.tokens?.slice(0, 10) ?? [],
          whaleTransactions: whaleJson.transactions?.slice(0, 8) ?? [],
        };
      } catch { /* use empty context if fetch fails */ }

      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, context: liveContext }),
      });

      if (!res.ok) throw new Error('API error');

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No stream');

      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setResponse(prev => prev + decoder.decode(value, { stream: true }));
      }
    } catch {
      setResponse('Error connecting to Alpha Copilot. Check your API key in .env.local.');
    } finally {
      setLoading(false);
    }
  }, [context, loading]);

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={() => { setOpen(o => !o); setTimeout(() => inputRef.current?.focus(), 50); }}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-full shadow-lg transition-all hover:scale-105"
        style={{
          backgroundColor: '#a78bfa',
          color: '#0a0c10',
          fontFamily: 'var(--font-space-mono), monospace',
          fontSize: '0.75rem',
          fontWeight: 'bold',
          boxShadow: '0 0 20px rgba(167,139,250,0.4)',
        }}
        title="AI Alpha Copilot (press / to open)"
      >
        <span style={{ fontSize: '1rem' }}>⚡</span>
        <span className="hidden sm:inline">Alpha Copilot</span>
        <span
          className="text-xs px-1.5 py-0.5 rounded"
          style={{ backgroundColor: 'rgba(0,0,0,0.25)', fontSize: '0.6rem' }}
        >
          /
        </span>
      </button>

      {/* Panel */}
      {open && (
        <div
          className="fixed bottom-20 right-6 z-50 flex flex-col rounded-xl overflow-hidden shadow-2xl"
          style={{
            width: '380px',
            maxWidth: 'calc(100vw - 48px)',
            maxHeight: '480px',
            backgroundColor: '#111318',
            border: '1px solid #a78bfa',
            boxShadow: '0 0 40px rgba(167,139,250,0.2)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3"
            style={{ borderBottom: '1px solid #1e2230' }}
          >
            <div className="flex items-center gap-2">
              <span style={{ color: '#a78bfa', fontSize: '1rem' }}>⚡</span>
              <span
                style={{
                  color: '#e2e8f0',
                  fontFamily: 'var(--font-syne), sans-serif',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                }}
              >
                Alpha Copilot
              </span>
              <span
                className="px-1.5 py-0.5 rounded text-xs"
                style={{ backgroundColor: '#1a1f2e', color: '#a78bfa', fontSize: '0.6rem' }}
              >
                AI
              </span>
            </div>
            <button
              onClick={() => setOpen(false)}
              style={{ color: '#4a5568', fontSize: '1.1rem' }}
              className="hover:text-white transition-colors"
            >
              ×
            </button>
          </div>

          {/* Response area */}
          <div
            ref={responseRef}
            className="flex-1 overflow-y-auto px-4 py-3"
            style={{ minHeight: '180px', maxHeight: '280px' }}
          >
            {!response && !loading && (
              <div style={{ color: '#4a5568', fontSize: '0.75rem', fontFamily: 'var(--font-space-mono), monospace' }}>
                <p style={{ marginBottom: '12px' }}>Ask me anything about the current market data...</p>
                <div className="flex flex-col gap-2">
                  {QUICK_QUESTIONS.map(q => (
                    <button
                      key={q}
                      onClick={() => ask(q)}
                      className="text-left px-3 py-2 rounded-lg transition-colors hover:border-accent"
                      style={{
                        backgroundColor: '#0a0c10',
                        border: '1px solid #1e2230',
                        color: '#718096',
                        fontSize: '0.7rem',
                        fontFamily: 'var(--font-space-mono), monospace',
                      }}
                    >
                      → {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && !response && (
              <div className="flex items-center gap-2" style={{ color: '#a78bfa', fontSize: '0.75rem', fontFamily: 'var(--font-space-mono), monospace' }}>
                <span className="animate-pulse">●</span>
                <span className="animate-pulse" style={{ animationDelay: '0.2s' }}>●</span>
                <span className="animate-pulse" style={{ animationDelay: '0.4s' }}>●</span>
                <span style={{ marginLeft: '4px' }}>Analyzing market data...</span>
              </div>
            )}

            {response && (
              <div
                style={{
                  color: '#e2e8f0',
                  fontSize: '0.78rem',
                  fontFamily: 'var(--font-space-mono), monospace',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {response}
                {loading && (
                  <span
                    className="inline-block w-1.5 h-3 ml-0.5 animate-pulse"
                    style={{ backgroundColor: '#a78bfa', verticalAlign: 'text-bottom' }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Quick questions row (when response exists) */}
          {response && !loading && (
            <div
              className="flex gap-1 px-4 py-2 overflow-x-auto"
              style={{ borderTop: '1px solid #1e2230' }}
            >
              {QUICK_QUESTIONS.slice(0, 3).map(q => (
                <button
                  key={q}
                  onClick={() => ask(q)}
                  className="whitespace-nowrap px-2 py-1 rounded text-xs shrink-0"
                  style={{
                    backgroundColor: '#0a0c10',
                    border: '1px solid #1e2230',
                    color: '#718096',
                    fontSize: '0.65rem',
                    fontFamily: 'var(--font-space-mono), monospace',
                  }}
                >
                  {q.split(' ').slice(0, 3).join(' ')}…
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div
            className="flex gap-2 px-4 py-3"
            style={{ borderTop: '1px solid #1e2230' }}
          >
            <input
              ref={inputRef}
              type="text"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && ask(question)}
              placeholder="Ask about any token or signal..."
              className="flex-1 px-3 py-2 rounded-lg text-sm outline-none"
              style={{
                backgroundColor: '#0a0c10',
                border: '1px solid #1e2230',
                color: '#e2e8f0',
                fontFamily: 'var(--font-space-mono), monospace',
                fontSize: '0.75rem',
              }}
              disabled={loading}
            />
            <button
              onClick={() => ask(question)}
              disabled={loading || !question.trim()}
              className="px-3 py-2 rounded-lg transition-all"
              style={{
                backgroundColor: question.trim() && !loading ? '#a78bfa' : '#1e2230',
                color: question.trim() && !loading ? '#0a0c10' : '#4a5568',
                fontSize: '0.85rem',
                fontWeight: 'bold',
                cursor: question.trim() && !loading ? 'pointer' : 'not-allowed',
              }}
            >
              →
            </button>
          </div>
        </div>
      )}
    </>
  );
}
