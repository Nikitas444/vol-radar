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
  /** name and signature scheme, for the page in seo/ */
  name: string;
  scheme: string;
  stage: 'live' | 'testing';
  native?: boolean;
  /** live: on mainnet since, YYYY-MM-DD, or YYYY-MM when the day is not known */
  since?: string;
  /** the team's own target for mainnet; hidden once the quarter is over */
  eta?: `Q${1 | 2 | 3 | 4} ${number}`;
  source: string;
}

export const QUANTUM_CHECKED = '2026-12-25';

const tracker = (slug: string) => `https://pqtracker.xyz/chains/${slug}/`;

/** by CoinGecko id: tickers collide */
export const QUANTUM: Readonly<Record<string, QuantumInfo>> = {
  // XMSS signatures since the launch in 2018
  'quantum-resistant-ledger': { symbol: 'QRL', name: 'QRL', scheme: 'XMSS', since: '2018-06', stage: 'live', native: true, source: 'https://www.theqrl.org/' },
  // Bonsai transparent addresses since NU8, 17 Dec 2026; shielded funds are not covered
  zcash: { symbol: 'ZEC', name: 'Zcash', scheme: 'Bonsai', since: '2026-12-17', stage: 'live', source: 'https://zfnd.org/nu8-is-live-post-quantum-signatures-arrive-on-zcash-mainnet' },
  // SLH-DSA, AIP-137, 21 Dec 2026
  aptos: { symbol: 'APT', name: 'Aptos', scheme: 'SLH-DSA', since: '2026-12-21', stage: 'live', source: tracker('aptos') },
  // ML-DSA-65, July 2026
  near: { symbol: 'NEAR', name: 'NEAR Protocol', scheme: 'ML-DSA-65', since: '2026-07', stage: 'live', source: tracker('near') },
  // Falcon-1024, August 2026
  algorand: { symbol: 'ALGO', name: 'Algorand', scheme: 'Falcon-1024', since: '2026-08-22', stage: 'live', source: tracker('algorand') },
  // ML-DSA-65, December 2026
  sui: { symbol: 'SUI', name: 'Sui', scheme: 'ML-DSA-65', since: '2026-12-09', stage: 'live', source: tracker('sui') },
  // ML-DSA-65 and Falcon
  bittensor: { symbol: 'TAO', name: 'Bittensor', scheme: 'ML-DSA-65, Falcon', since: '2026-11-11', stage: 'live', source: tracker('bittensor') },
  // ML-DSA-65 for new wallets, 19 Dec 2026
  'canton-network': { symbol: 'CC', name: 'Canton', scheme: 'ML-DSA-65', since: '2026-12-19', stage: 'live', source: tracker('canton') },

  ethereum: { symbol: 'ETH', name: 'Ethereum', scheme: 'leanSPHINCS', stage: 'testing', source: tracker('ethereum') },
  binancecoin: { symbol: 'BNB', name: 'BNB', scheme: 'ML-DSA-65, SLH-DSA', stage: 'testing', eta: 'Q1 2027', source: tracker('bnb-chain') },
  ripple: { symbol: 'XRP', name: 'XRP', scheme: 'ML-DSA, Falcon-512, SLH-DSA', stage: 'testing', source: tracker('xrp-ledger') },
  // ML-DSA-44 on Edgenet, a public test cluster
  solana: { symbol: 'SOL', name: 'Solana', scheme: 'ML-DSA-44', stage: 'testing', eta: 'Q1 2027', source: 'https://www.certik.com/post-quantum' },
  hyperliquid: { symbol: 'HYPE', name: 'Hyperliquid', scheme: 'SLH-DSA', stage: 'testing', source: tracker('hyperliquid') },
  tron: { symbol: 'TRX', name: 'TRON', scheme: 'Falcon-512', stage: 'testing', eta: 'Q1 2027', source: tracker('tron') },
  // contracts on mainnet verify ML-DSA, ordinary accounts do not sign with it yet
  stellar: { symbol: 'XLM', name: 'Stellar', scheme: 'ML-DSA', stage: 'testing', eta: 'Q1 2027', source: tracker('stellar') },
  okb: { symbol: 'OKB', name: 'OKB (X Layer)', scheme: 'ML-DSA-65', stage: 'testing', source: tracker('x-layer') },
  tezos: { symbol: 'XTZ', name: 'Tezos', scheme: 'ML-DSA-44', stage: 'testing', eta: 'Q1 2027', source: tracker('tezos') },
  // the devnet verifies ML-DSA for contracts; the public Amoy testnet is next
  'polygon-ecosystem-token': { symbol: 'POL', name: 'Polygon', scheme: 'ML-DSA', stage: 'testing', source: tracker('polygon') },
  // devnet only; Core 25.1 with the new addresses is planned for February
  dash: { symbol: 'DASH', name: 'Dash', scheme: 'ML-DSA-65, SLH-DSA', stage: 'testing', eta: 'Q1 2027', source: tracker('dash') },
  optimism: { symbol: 'OP', name: 'Optimism', scheme: 'leanSPHINCS', stage: 'testing', source: tracker('optimism') },
  // unaudited accounts of one wallet
  starknet: { symbol: 'STRK', name: 'Starknet', scheme: 'Falcon-512, SLH-DSA', stage: 'testing', source: tracker('starknet') },
  // XMSS scripts work since genesis, but no wallet can make or spend them
  'pearl-2': { symbol: 'PEARL', name: 'Pearl', scheme: 'XMSS', stage: 'testing', source: tracker('pearl') },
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
