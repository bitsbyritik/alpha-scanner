'use client';

import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  label?: string;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          className="rounded-xl px-6 py-8 text-center"
          style={{ backgroundColor: '#111318', border: '1px solid #ff3b5c' }}
        >
          <div style={{ color: '#ff3b5c', fontSize: '1.5rem', marginBottom: '8px' }}>⚠</div>
          <p style={{ color: '#ff3b5c', fontFamily: 'var(--font-space-mono), monospace', fontSize: '0.8rem', fontWeight: 700 }}>
            {this.props.label ?? 'Panel Error'}
          </p>
          <p style={{ color: '#4a5568', fontFamily: 'var(--font-space-mono), monospace', fontSize: '0.65rem', marginTop: '4px' }}>
            {this.state.error.message}
          </p>
          <button
            onClick={() => this.setState({ error: null })}
            className="mt-4 px-4 py-2 rounded-lg text-xs"
            style={{
              backgroundColor: '#1e2230',
              color: '#e2e8f0',
              fontFamily: 'var(--font-space-mono), monospace',
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
