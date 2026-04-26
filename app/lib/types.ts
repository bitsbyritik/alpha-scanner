export interface NewToken {
  address: string;
  symbol: string;
  name: string;
  price: number;
  volume24h: number;
  priceChange24h: number;
  createdAt: string;
  safetyScore: number;
  mintAuthority: boolean;
  freezeAuthority: boolean;
  holderCount: number;
}

export interface TrendingToken {
  rank: number;
  address: string;
  symbol: string;
  name: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  safetyScore: number;
}

export interface WhaleTransaction {
  wallet: string;
  walletLabel: string;
  type: 'BUY' | 'SELL';
  tokenAddress: string;
  tokenSymbol: string;
  usdAmount: number;
  timestamp: string;
}

export interface WhaleStats {
  totalTxns: number;
  buyPressure: number;
  largestMove: number;
}

export type SignalType = 'BREAKOUT' | 'WHALE_IN' | 'NEW_LISTING' | 'DUMP_ALERT';

export interface AlphaSignal {
  id: string;
  type: SignalType;
  conviction: number;
  token: string;
  tokenSymbol: string;
  description: string;
  timestamp: string;
}
