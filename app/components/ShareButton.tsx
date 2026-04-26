'use client';

import type { CSSProperties } from 'react';

interface ShareButtonProps {
  text: string;
  className?: string;
  label?: string;
  style?: CSSProperties;
}

export default function ShareButton({ text, className, label = '𝕏 Share', style }: ShareButtonProps) {
  function share() {
    const url = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text);
    window.open(url, '_blank', 'noopener,noreferrer,width=550,height=420');
  }

  return (
    <button
      onClick={share}
      className={className}
      style={{
        fontFamily: 'var(--font-space-mono), monospace',
        fontSize: '0.65rem',
        fontWeight: 'bold',
        cursor: 'pointer',
        ...style,
      }}
    >
      {label}
    </button>
  );
}
