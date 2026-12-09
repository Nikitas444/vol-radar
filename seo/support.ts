/**
 * Donation addresses on the /support/ page. Money sent to a mistyped address is gone:
 * tests/unit/support.test.ts checks every checksum, so an edit here must keep them valid.
 */
export interface Wallet {
  token: 'USDT';
  network: string;
  address: string;
  /** dot colour of the network */
  color: string;
}

const EVM = '0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5';

export const WALLETS: Wallet[] = [
  { token: 'USDT', network: 'TRON', address: 'TR4sGCxAGPDoBVpv79MjuexiRJGH4Aokjm', color: '#ff060a' },
  { token: 'USDT', network: 'Ethereum', address: EVM, color: '#8a92b2' },
  { token: 'USDT', network: 'BNB Chain', address: EVM, color: '#f0b90b' },
  { token: 'USDT', network: 'Arbitrum', address: EVM, color: '#28a0f0' },
  { token: 'USDT', network: 'Solana', address: 'EqPFH1D5nLoVSZg8LL95HBgrfAen4ENHt81Asb3kjmgb', color: '#9945ff' },
  { token: 'USDT', network: 'TON', address: 'UQALc6MozDxPAPxgGIVVxasj0JQlDMiVsThpnduSFFyQ_ZQY', color: '#0098ea' },
  { token: 'USDT', network: 'Aptos', address: '0x18efcd0be19b10560223d28f41e91094307336f9581b4c5bb3b0f8e29986f9d3', color: '#06f7f7' },
];
