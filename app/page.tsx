'use client';

import { useState, useCallback } from 'react';
import Header from './components/Header';
import NewTokenRadar from './components/tabs/NewTokenRadar';
import TrendingTab from './components/tabs/TrendingTab';
import WhaleTrackerTab from './components/tabs/WhaleTrackerTab';
import AlphaSignalsTab from './components/tabs/AlphaSignalsTab';
import PortfolioTab from './components/tabs/PortfolioTab';
import Copilot from './components/Copilot';
import AlertSettings from './components/AlertSettings';
import ErrorBoundary from './components/ErrorBoundary';

type Tab = 'radar' | 'trending' | 'whales' | 'signals' | 'portfolio';

const TABS: { id: Tab; label: string; icon: string; description: string }[] = [
  { id: 'radar',     label: 'New Token Radar',    icon: '◎', description: 'Fresh listings with safety scores' },
  { id: 'trending',  label: 'Trending',            icon: '▲', description: 'Top tokens by rank & volume' },
  { id: 'whales',    label: 'Whale Tracker',       icon: '⬡', description: 'Large wallet activity > $50k' },
  { id: 'signals',   label: 'Alpha Signals',       icon: '⚡', description: 'Synthesized intelligence' },
  { id: 'portfolio', label: 'My Portfolio',        icon: '◈', description: 'Wallet risk analysis & safety scores' },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<Tab>('radar');
  const [refreshKey, setRefreshKey] = useState(0);
  const [showAlerts, setShowAlerts] = useState(false);

  const handleRefreshAll = useCallback(() => {
    setRefreshKey(k => k + 1);
  }, []);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#0a0c10' }}>
      <Header onRefreshAll={handleRefreshAll} onOpenAlerts={() => setShowAlerts(true)} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* Tab Navigation */}
        <nav
          className="flex gap-1 p-1 rounded-xl overflow-x-auto"
          style={{ backgroundColor: '#111318', border: '1px solid #1e2230' }}
        >
          {TABS.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-lg whitespace-nowrap transition-all flex-1 min-w-fit justify-center sm:justify-start"
                style={{
                  backgroundColor: isActive ? '#1a1f2e' : 'transparent',
                  color: isActive ? '#e2e8f0' : '#4a5568',
                  border: isActive ? '1px solid #2d3748' : '1px solid transparent',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-space-mono), monospace',
                }}
              >
                <span
                  className="text-base shrink-0"
                  style={{ color: isActive ? '#a78bfa' : '#4a5568' }}
                >
                  {tab.icon}
                </span>
                <span className="text-xs sm:text-sm font-bold">
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                </span>
              </button>
            );
          })}
        </nav>

        {/* Tab description */}
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 rounded-full shrink-0" style={{ backgroundColor: '#a78bfa' }} />
          <span
            className="text-sm"
            style={{ color: '#718096', fontFamily: 'var(--font-space-mono), monospace' }}
          >
            {TABS.find(t => t.id === activeTab)?.description}
          </span>
        </div>

        {/* Tab Content */}
        <div className="flex-1 pb-8">
          {activeTab === 'radar'     && <ErrorBoundary label="New Token Radar"><NewTokenRadar key={`radar-${refreshKey}`} /></ErrorBoundary>}
          {activeTab === 'trending'  && <ErrorBoundary label="Trending"><TrendingTab key={`trending-${refreshKey}`} /></ErrorBoundary>}
          {activeTab === 'whales'    && <ErrorBoundary label="Whale Tracker"><WhaleTrackerTab key={`whales-${refreshKey}`} /></ErrorBoundary>}
          {activeTab === 'signals'   && <ErrorBoundary label="Alpha Signals"><AlphaSignalsTab key={`signals-${refreshKey}`} /></ErrorBoundary>}
          {activeTab === 'portfolio' && <ErrorBoundary label="Portfolio Analyzer"><PortfolioTab /></ErrorBoundary>}
        </div>
      </main>

      <footer
        className="text-center py-4 px-4 border-t"
        style={{ borderColor: '#1e2230' }}
      >
        <p
          className="text-xs"
          style={{ color: '#2d3748', fontFamily: 'var(--font-space-mono), monospace' }}
        >
          ALPHA SCANNER · Built for Birdeye BIP Competition Sprint 2 · Data by{' '}
          <span style={{ color: '#a78bfa' }}>Birdeye Data API</span>
        </p>
      </footer>

      {/* AI Alpha Copilot */}
      <Copilot />

      {/* Alert Settings Modal */}
      {showAlerts && <AlertSettings onClose={() => setShowAlerts(false)} />}
    </div>
  );
}
