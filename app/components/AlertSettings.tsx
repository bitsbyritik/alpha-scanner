'use client';

import { useState, useEffect } from 'react';

interface AlertConfig {
  chatId: string;
  enabled: boolean;
  breakout: boolean;
  whale: boolean;
  newListing: boolean;
  dumpAlert: boolean;
}

const DEFAULT_CONFIG: AlertConfig = {
  chatId: '',
  enabled: false,
  breakout: true,
  whale: true,
  newListing: false,
  dumpAlert: true,
};

const LS_KEY = 'alpha-scanner-alerts';

interface AlertSettingsProps {
  onClose: () => void;
}

export default function AlertSettings({ onClose }: AlertSettingsProps) {
  const [config, setConfig] = useState<AlertConfig>(DEFAULT_CONFIG);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LS_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) setConfig(JSON.parse(stored) as AlertConfig);
    } catch { /* ignore */ }
  }, []);

  function save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(config));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch { /* ignore */ }
  }

  function toggle(key: keyof AlertConfig) {
    setConfig(prev => ({ ...prev, [key]: !prev[key] }));
  }

  const toggles: Array<{ key: keyof AlertConfig; label: string; desc: string; color: string }> = [
    { key: 'breakout', label: 'Breakout Signals', desc: 'Price up >15% + high volume', color: '#4da8ff' },
    { key: 'whale', label: 'Whale Activity', desc: 'Large wallet buys >$50k', color: '#00ff88' },
    { key: 'newListing', label: 'Safe New Listings', desc: 'Score ≥70 + $500k+ volume', color: '#a78bfa' },
    { key: 'dumpAlert', label: 'Dump Alerts', desc: 'Whale sells + rug signals', color: '#ff3b5c' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-md rounded-xl overflow-hidden"
        style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid #1e2230' }}
        >
          <div className="flex items-center gap-2">
            <span style={{ color: '#4da8ff', fontSize: '1.1rem' }}>⚙</span>
            <span style={{ color: '#e2e8f0', fontFamily: 'var(--font-syne), sans-serif', fontWeight: 700 }}>
              Telegram Alerts
            </span>
          </div>
          <button onClick={onClose} style={{ color: '#4a5568', fontSize: '1.3rem' }}>×</button>
        </div>

        <div className="px-6 py-4 flex flex-col gap-4">
          {/* Master toggle */}
          <div className="flex items-center justify-between">
            <div>
              <div style={{ color: '#e2e8f0', fontFamily: 'var(--font-space-mono), monospace', fontSize: '0.8rem', fontWeight: 700 }}>Enable Alerts</div>
              <div style={{ color: '#718096', fontSize: '0.65rem', fontFamily: 'var(--font-space-mono), monospace' }}>Send signals to Telegram</div>
            </div>
            <button
              onClick={() => toggle('enabled')}
              className="relative rounded-full transition-colors"
              style={{
                width: '44px',
                height: '24px',
                backgroundColor: config.enabled ? '#a78bfa' : '#1e2230',
              }}
            >
              <span
                className="absolute top-1 rounded-full transition-all"
                style={{
                  width: '16px',
                  height: '16px',
                  backgroundColor: '#e2e8f0',
                  left: config.enabled ? '24px' : '4px',
                }}
              />
            </button>
          </div>

          {/* Chat ID input */}
          <div>
            <label style={{ color: '#718096', fontSize: '0.65rem', fontFamily: 'var(--font-space-mono), monospace', display: 'block', marginBottom: '6px' }}>
              TELEGRAM CHAT ID
            </label>
            <input
              type="text"
              value={config.chatId}
              onChange={e => setConfig(prev => ({ ...prev, chatId: e.target.value }))}
              placeholder="-1001234567890 or @username"
              className="w-full px-3 py-2 rounded-lg outline-none"
              style={{
                backgroundColor: '#0a0c10',
                border: '1px solid #1e2230',
                color: '#e2e8f0',
                fontFamily: 'var(--font-space-mono), monospace',
                fontSize: '0.75rem',
              }}
            />
            <p style={{ color: '#4a5568', fontSize: '0.6rem', fontFamily: 'var(--font-space-mono), monospace', marginTop: '4px' }}>
              Message @userinfobot on Telegram to get your chat ID
            </p>
          </div>

          {/* Alert type toggles */}
          <div className="flex flex-col gap-2">
            <div style={{ color: '#718096', fontSize: '0.65rem', fontFamily: 'var(--font-space-mono), monospace', marginBottom: '2px' }}>ALERT TYPES</div>
            {toggles.map(t => (
              <div key={t.key} className="flex items-center justify-between py-2 px-3 rounded-lg" style={{ backgroundColor: '#0a0c10', border: '1px solid #1e2230' }}>
                <div>
                  <div style={{ color: t.color, fontSize: '0.75rem', fontFamily: 'var(--font-space-mono), monospace', fontWeight: 700 }}>{t.label}</div>
                  <div style={{ color: '#4a5568', fontSize: '0.6rem', fontFamily: 'var(--font-space-mono), monospace' }}>{t.desc}</div>
                </div>
                <button
                  onClick={() => toggle(t.key)}
                  className="relative rounded-full transition-colors shrink-0"
                  style={{
                    width: '36px',
                    height: '20px',
                    backgroundColor: config[t.key] ? t.color : '#1e2230',
                  }}
                >
                  <span
                    className="absolute top-0.5 rounded-full transition-all"
                    style={{
                      width: '14px',
                      height: '14px',
                      backgroundColor: '#e2e8f0',
                      left: config[t.key] ? '20px' : '2px',
                    }}
                  />
                </button>
              </div>
            ))}
          </div>

          {/* Save */}
          <button
            onClick={save}
            className="w-full py-2.5 rounded-lg font-bold transition-all"
            style={{
              backgroundColor: saved ? '#00ff88' : '#a78bfa',
              color: '#0a0c10',
              fontFamily: 'var(--font-space-mono), monospace',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {saved ? '✓ Saved' : 'Save Settings'}
          </button>

          <p style={{ color: '#2d3748', fontSize: '0.6rem', fontFamily: 'var(--font-space-mono), monospace', textAlign: 'center' }}>
            Requires TELEGRAM_BOT_TOKEN in environment variables
          </p>
        </div>
      </div>
    </div>
  );
}
