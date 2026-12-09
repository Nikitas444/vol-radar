/**
 * Donation addresses on the /support/ page. Money sent to a mistyped address is gone:
 * tests/unit/support.test.ts checks every checksum, so an edit here must keep them valid.
 */
export type Token = 'USDT' | 'USDC' | 'BTC' | 'ETH' | 'SOL' | 'BNB' | 'GRAM';

export interface Wallet {
  token: Token;
  network: string;
  address: string;
  /** dot colour of the network */
  color: string;
}

const EVM = '0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5';
const EVM_USDC = '0xa8AB0dA532B7EEb4B3641Ba7b245eCF161868A74';
const SOLANA = 'EqPFH1D5nLoVSZg8LL95HBgrfAen4ENHt81Asb3kjmgb';

/**
 * The page asks for the coin first, then for the network where a coin has several. Order matters:
 * the first coin and its first network open with the page (USDT on TRON: the usual and cheap way to send it).
 */
export const WALLETS: Wallet[] = [
  // USDT networks by how often they are used for it; the page lays them out three + four
  { token: 'USDT', network: 'TRON', address: 'TR4sGCxAGPDoBVpv79MjuexiRJGH4Aokjm', color: '#ff060a' },
  { token: 'USDT', network: 'BNB Chain', address: EVM, color: '#f0b90b' },
  { token: 'USDT', network: 'Ethereum', address: EVM, color: '#8a92b2' },
  { token: 'USDT', network: 'Solana', address: SOLANA, color: '#9945ff' },
  { token: 'USDT', network: 'TON', address: 'UQALc6MozDxPAPxgGIVVxasj0JQlDMiVsThpnduSFFyQ_ZQY', color: '#0098ea' },
  { token: 'USDT', network: 'Arbitrum', address: EVM, color: '#28a0f0' },
  { token: 'USDT', network: 'Aptos', address: '0x18efcd0be19b10560223d28f41e91094307336f9581b4c5bb3b0f8e29986f9d3', color: '#06f7f7' },
  // USDC on Solana goes to a wallet of its own, not to the one SOL and USDT use
  { token: 'USDC', network: 'Solana', address: 'ALoFdCLwRcPoeK4gu7B5P6uHqSb5S9vLfcQgk8QnVmoq', color: '#9945ff' },
  // …and on Base, Arbitrum and BNB Chain to a second EVM address: not the one above
  { token: 'USDC', network: 'Base', address: EVM_USDC, color: '#0052ff' },
  { token: 'USDC', network: 'Arbitrum', address: EVM_USDC, color: '#28a0f0' },
  { token: 'USDC', network: 'BNB Chain', address: EVM_USDC, color: '#f0b90b' },
  { token: 'USDC', network: 'Ethereum', address: EVM, color: '#8a92b2' },
  { token: 'BTC', network: 'Bitcoin', address: 'bc1q4ezj3s4dgdcdtc6g34cqg2xfper37cq30ayx8v', color: '#f7931a' },
  { token: 'ETH', network: 'Ethereum', address: EVM, color: '#8a92b2' },
  { token: 'SOL', network: 'Solana', address: SOLANA, color: '#9945ff' },
  { token: 'BNB', network: 'BNB Chain', address: EVM, color: '#f0b90b' },
  // Gram is the coin of TON (Toncoin until its renaming); a wallet of its own, not the one USDT on TON uses
  { token: 'GRAM', network: 'TON', address: 'UQAR_5Y4Z4lgfoodD1EHxnQ4tZms-Fqmo0E9Gd0j0QDRg02v', color: '#0098ea' },
];

export const TOKEN_COLOR: Record<Token, string> = { USDT: '#26a17b', USDC: '#2775ca', ETH: '#627eea', BTC: '#f7931a', SOL: '#9945ff', BNB: '#f0b90b', GRAM: '#0098ea' };

/** coins in page order, each with its wallets */
export function walletsByToken(): { token: Token; wallets: Wallet[] }[] {
  const out: { token: Token; wallets: Wallet[] }[] = [];
  for (const w of WALLETS) {
    const g = out.find((x) => x.token === w.token);
    if (g) g.wallets.push(w);
    else out.push({ token: w.token, wallets: [w] });
  }
  return out;
}
