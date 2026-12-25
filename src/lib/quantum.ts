import type { Coin } from '../types/market';

/**
 * Coins with post-quantum signatures. One rule for all:
 * - live: a holder can already sign a transfer with one on mainnet (`native`: every address has it from the start, otherwise opt-in);
 * - testing: working code on a public testnet / devnet, or on mainnet only as an experiment.
 * Plans, drafts, research and tests on developers' own machines do not count (Celestia, Cronos, Conflux on the
 * check date; Cosmos: another chain of the stack tests it, not the Hub). No chain here is fully quantum-proof yet: consensus, bridges and old
 * keys are separate work. The filter itself looks only through our top 300, so small projects never show up. Checked by hand: after any change update QUANTUM_CHECKED and keep a source.
 */
export interface QuantumInfo {
  symbol: string;
  stage: 'live' | 'testing';
  native?: boolean;
  /** the team's own target for mainnet; hidden once the quarter is over */
  eta?: `Q${1 | 2 | 3 | 4} ${number}`;
  source: string;
}

export const QUANTUM_CHECKED = '2026-12-25';

const tracker = (slug: string) => `https://pqtracker.xyz/chains/${slug}/`;

/** by CoinGecko id: tickers collide */
export const QUANTUM: Readonly<Record<string, QuantumInfo>> = {
  // XMSS signatures since the launch in 2018
  'quantum-resistant-ledger': { symbol: 'QRL', stage: 'live', native: true, source: 'https://www.theqrl.org/' },
  // Bonsai transparent addresses since NU8, 17 Dec 2026; shielded funds are not covered
  zcash: { symbol: 'ZEC', stage: 'live', source: 'https://zfnd.org/nu8-is-live-post-quantum-signatures-arrive-on-zcash-mainnet' },
  // SLH-DSA, AIP-137, 21 Dec 2026
  aptos: { symbol: 'APT', stage: 'live', source: tracker('aptos') },
  // ML-DSA-65, July 2026
  near: { symbol: 'NEAR', stage: 'live', source: tracker('near') },
  // Falcon-1024, August 2026
  algorand: { symbol: 'ALGO', stage: 'live', source: tracker('algorand') },
  // ML-DSA-65, December 2026
  sui: { symbol: 'SUI', stage: 'live', source: tracker('sui') },
  // ML-DSA-65 and Falcon
  bittensor: { symbol: 'TAO', stage: 'live', source: tracker('bittensor') },
  // ML-DSA-65 for new wallets, 19 Dec 2026
  'canton-network': { symbol: 'CC', stage: 'live', source: tracker('canton') },

  ethereum: { symbol: 'ETH', stage: 'testing', source: tracker('ethereum') },
  binancecoin: { symbol: 'BNB', stage: 'testing', eta: 'Q1 2027', source: tracker('bnb-chain') },
  ripple: { symbol: 'XRP', stage: 'testing', source: tracker('xrp-ledger') },
  // ML-DSA-44 on Edgenet, a public test cluster
  solana: { symbol: 'SOL', stage: 'testing', eta: 'Q1 2027', source: 'https://www.certik.com/post-quantum' },
  hyperliquid: { symbol: 'HYPE', stage: 'testing', source: tracker('hyperliquid') },
  tron: { symbol: 'TRX', stage: 'testing', eta: 'Q1 2027', source: tracker('tron') },
  // contracts on mainnet verify ML-DSA, ordinary accounts do not sign with it yet
  stellar: { symbol: 'XLM', stage: 'testing', eta: 'Q1 2027', source: tracker('stellar') },
  okb: { symbol: 'OKB', stage: 'testing', source: tracker('x-layer') },
  tezos: { symbol: 'XTZ', stage: 'testing', eta: 'Q1 2027', source: tracker('tezos') },
  // the devnet verifies ML-DSA for contracts; the public Amoy testnet is next
  'polygon-ecosystem-token': { symbol: 'POL', stage: 'testing', source: tracker('polygon') },
  // devnet only; Core 25.1 with the new addresses is planned for February
  dash: { symbol: 'DASH', stage: 'testing', eta: 'Q1 2027', source: tracker('dash') },
  optimism: { symbol: 'OP', stage: 'testing', source: tracker('optimism') },
  // unaudited accounts of one wallet
  starknet: { symbol: 'STRK', stage: 'testing', source: tracker('starknet') },
  // XMSS scripts work since genesis, but no wallet can make or spend them
  'pearl-2': { symbol: 'PEARL', stage: 'testing', source: tracker('pearl') },
};

const BY_SYMBOL = new Map(Object.values(QUANTUM).map((q) => [q.symbol, q]));

/** coins from the backup provider carry no CoinGecko id: those are matched by ticker */
export function quantumInfo(coin: Coin): QuantumInfo | null {
  if (coin.geckoId) return QUANTUM[coin.geckoId] ?? null;
  return BY_SYMBOL.get(coin.symbol) ?? null;
}

/** the planned quarter while it is not over */
export function quantumEta(q: QuantumInfo, now = Date.now()): string | null {
  if (!q.eta) return null;
  const [quarter, year] = q.eta.slice(1).split(' ').map(Number);
  return now < Date.UTC(year, quarter * 3, 1) ? q.eta : null;
}
