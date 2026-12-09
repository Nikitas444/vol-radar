/**
 * Donation addresses on the /support/ page. Money sent to a mistyped address is gone:
 * tests/unit/support.test.ts checks every checksum, so an edit here must keep them valid.
 */
export interface Wallet {
  token: 'USDT' | 'USDC' | 'ETH' | 'BTC';
  /** short name on the network switch */
  label: string;
  /** every network this one address accepts the token on */
  networks: string[];
  address: string;
  /** dot colour on the switch */
  color: string;
}

/** the first one is shown when the page opens: TRON is the usual network for USDT and cheap to send on */
export const WALLETS: Wallet[] = [
  { token: 'USDT', label: 'TRON', networks: ['TRON'], address: 'TR4sGCxAGPDoBVpv79MjuexiRJGH4Aokjm', color: '#ff060a' },
  {
    token: 'USDT',
    label: 'EVM',
    networks: ['Ethereum', 'BNB Chain', 'Arbitrum'],
    address: '0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5',
    color: '#8a92b2',
  },
  { token: 'USDT', label: 'Solana', networks: ['Solana'], address: 'EqPFH1D5nLoVSZg8LL95HBgrfAen4ENHt81Asb3kjmgb', color: '#9945ff' },
  { token: 'USDT', label: 'TON', networks: ['TON'], address: 'UQALc6MozDxPAPxgGIVVxasj0JQlDMiVsThpnduSFFyQ_ZQY', color: '#0098ea' },
  {
    token: 'USDT',
    label: 'Aptos',
    networks: ['Aptos'],
    address: '0x18efcd0be19b10560223d28f41e91094307336f9581b4c5bb3b0f8e29986f9d3',
    color: '#06f7f7',
  },
  // USDC is taken on Ethereum only: the same address, but say so on a card of its own
  { token: 'USDC', label: 'Ethereum', networks: ['Ethereum'], address: '0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5', color: '#2775ca' },
  { token: 'ETH', label: 'Ethereum', networks: ['Ethereum'], address: '0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5', color: '#627eea' },
  { token: 'BTC', label: 'Bitcoin', networks: ['Bitcoin'], address: 'bc1q4ezj3s4dgdcdtc6g34cqg2xfper37cq30ayx8v', color: '#f7931a' },
];
