import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DICTS, LANGS } from '../../src/i18n';
import { buildSeoFiles, qrSvg, renderSitemap, renderSupport } from '../../seo/pages';
import { WALLETS, walletsByToken } from '../../seo/support';

// --- checksum helpers: a mistyped donation address must fail here, not in a donor's wallet

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function base58(s: string): Buffer {
  let n = 0n;
  for (const c of s) {
    const i = B58.indexOf(c);
    if (i < 0) throw new Error(`not base58: ${c}`);
    n = n * 58n + BigInt(i);
  }
  let hex = n.toString(16);
  if (hex.length % 2) hex = `0${hex}`;
  const zeros = s.match(/^1*/)![0].length;
  return Buffer.concat([Buffer.alloc(zeros), Buffer.from(hex, 'hex')]);
}
const sha256 = (b: Buffer) => createHash('sha256').update(b).digest();

const RC = [
  0x1n, 0x8082n, 0x800000000000808an, 0x8000000080008000n, 0x808bn, 0x80000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x8an, 0x88n, 0x80008009n, 0x8000000an, 0x8000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x800an, 0x800000008000000an, 0x8000000080008081n, 0x8000000000008080n,
  0x80000001n, 0x8000000080008008n,
];
const ROT = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14];
const M64 = (1n << 64n) - 1n;
const rotl = (x: bigint, n: number) => (n === 0 ? x : ((x << BigInt(n)) | (x >> BigInt(64 - n))) & M64);
/** Keccak-256 as Ethereum uses it (not NIST SHA3-256, which node:crypto offers) */
function keccak256(msg: Buffer): Buffer {
  const rate = 136;
  const p = Buffer.alloc(Math.ceil((msg.length + 1) / rate) * rate);
  msg.copy(p);
  p[msg.length] ^= 0x01;
  p[p.length - 1] ^= 0x80;
  const s: bigint[] = new Array(25).fill(0n);
  for (let off = 0; off < p.length; off += rate) {
    for (let i = 0; i < rate / 8; i++) s[i] ^= p.readBigUInt64LE(off + i * 8);
    for (let r = 0; r < 24; r++) {
      const c = [0, 1, 2, 3, 4].map((x) => s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20]);
      for (let x = 0; x < 5; x++) {
        const d = c[(x + 4) % 5] ^ rotl(c[(x + 1) % 5], 1);
        for (let y = 0; y < 25; y += 5) s[y + x] ^= d;
      }
      const b: bigint[] = new Array(25);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) b[y + 5 * ((2 * x + 3 * y) % 5)] = rotl(s[x + 5 * y], ROT[x + 5 * y]);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) s[x + 5 * y] = b[x + 5 * y] ^ (~b[((x + 1) % 5) + 5 * y] & M64 & b[((x + 2) % 5) + 5 * y]);
      s[0] ^= RC[r];
    }
  }
  const out = Buffer.alloc(32);
  for (let i = 0; i < 4; i++) out.writeBigUInt64LE(s[i], i * 8);
  return out;
}

const valid: Record<string, (a: string) => boolean> = {
  // EIP-55: the mixed case is a checksum of the lower-case hex
  evm: (a) => {
    if (!/^0x[0-9a-fA-F]{40}$/.test(a)) return false;
    const lower = a.slice(2).toLowerCase();
    const h = keccak256(Buffer.from(lower)).toString('hex');
    return a === `0x${[...lower].map((ch, i) => (parseInt(h[i], 16) >= 8 ? ch.toUpperCase() : ch)).join('')}`;
  },
  // base58check with the 0x41 mainnet prefix
  tron: (a) => {
    const b = base58(a);
    return b.length === 25 && b[0] === 0x41 && sha256(sha256(b.subarray(0, 21))).subarray(0, 4).equals(b.subarray(21));
  },
  // a 32-byte ed25519 public key
  solana: (a) => base58(a).length === 32,
  // user-friendly form: 36 bytes, CRC16-XMODEM over the first 34
  ton: (a) => {
    const b = Buffer.from(a.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    if (b.length !== 36) return false;
    let crc = 0;
    for (const byte of b.subarray(0, 34)) {
      crc ^= byte << 8;
      for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc === b.readUInt16BE(34);
  },
  aptos: (a) => /^0x[0-9a-f]{64}$/.test(a),
  // bech32 (BIP-173): native SegWit v0, a 20-byte key hash
  bitcoin: (a) => {
    const CH = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
    if (a !== a.toLowerCase() || !a.startsWith('bc1')) return false;
    const data = [...a.slice(3)].map((ch) => CH.indexOf(ch));
    if (data.includes(-1)) return false;
    const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
    let chk = 1;
    for (const v of [3, 3, 0, 2, 3, ...data]) {
      const top = chk >>> 25;
      chk = ((chk & 0x1ffffff) << 5) ^ v;
      for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= GEN[i];
    }
    return chk === 1 && data[0] === 0 && data.length === 1 + 32 + 6;
  },
};
const KIND: Record<string, keyof typeof valid> = {
  Ethereum: 'evm',
  'BNB Chain': 'evm',
  Arbitrum: 'evm',
  Base: 'evm',
  TRON: 'tron',
  Solana: 'solana',
  TON: 'ton',
  Aptos: 'aptos',
  Bitcoin: 'bitcoin',
};

describe('donation addresses', () => {
  it('the checksum helpers recognise a corrupted address', () => {
    expect(keccak256(Buffer.alloc(0)).toString('hex')).toBe('c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
    expect(valid.evm('0xa781c237aFA49Dc14EC60FB10baF9b41AdB280D5')).toBe(false);
    expect(valid.tron('TR4sGCxAGPDoBVpv79MjuexiRJGH4Aokjn')).toBe(false);
    expect(valid.ton('UQALc6MozDxPAPxgGIVVxasj0JQlDMiVsThpnduSFFyQ_ZQZ')).toBe(false);
    // the example address of BIP-173, then the same with one character changed
    expect(valid.bitcoin('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4')).toBe(true);
    expect(valid.bitcoin('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5')).toBe(false);
  });

  it('USDT on seven networks, USDC on five, ETH, Bitcoin, SOL, BNB and Gram: every address passes the checksum of its network', () => {
    const nets = (token: string) => WALLETS.filter((w) => w.token === token).map((w) => w.network);
    expect(nets('USDT')).toEqual(['TRON', 'BNB Chain', 'Ethereum', 'Solana', 'TON', 'Arbitrum', 'Aptos']);
    expect(nets('USDC')).toEqual(['Solana', 'Base', 'Arbitrum', 'BNB Chain', 'Ethereum']);
    expect(nets('ETH')).toEqual(['Ethereum']);
    expect(nets('BTC')).toEqual(['Bitcoin']);
    expect(nets('SOL')).toEqual(['Solana']);
    expect(nets('BNB')).toEqual(['BNB Chain']);
    expect(nets('GRAM')).toEqual(['TON']);
    expect(WALLETS).toHaveLength(17);
    for (const w of WALLETS) expect(valid[KIND[w.network]](w.address), `${w.token} ${w.network}: ${w.address}`).toBe(true);
    // the page opens on USDT, TRON
    expect(walletsByToken().map((g) => g.token)).toEqual(['USDT', 'USDC', 'BTC', 'ETH', 'SOL', 'BNB', 'GRAM']);
  });

  it('the exact addresses the owner gave', () => {
    const evm = '0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5';
    expect(Object.fromEntries(WALLETS.map((w) => [`${w.token} ${w.network}`, w.address]))).toEqual({
      'USDT TRON': 'TR4sGCxAGPDoBVpv79MjuexiRJGH4Aokjm',
      'USDT Ethereum': evm,
      'USDT BNB Chain': evm,
      'USDT Arbitrum': evm,
      'USDT Solana': 'EqPFH1D5nLoVSZg8LL95HBgrfAen4ENHt81Asb3kjmgb',
      'USDT TON': 'UQALc6MozDxPAPxgGIVVxasj0JQlDMiVsThpnduSFFyQ_ZQY',
      'USDT Aptos': '0x18efcd0be19b10560223d28f41e91094307336f9581b4c5bb3b0f8e29986f9d3',
      'USDC Solana': 'ALoFdCLwRcPoeK4gu7B5P6uHqSb5S9vLfcQgk8QnVmoq',
      'USDC Base': '0xa8AB0dA532B7EEb4B3641Ba7b245eCF161868A74',
      'USDC Arbitrum': '0xa8AB0dA532B7EEb4B3641Ba7b245eCF161868A74',
      'USDC BNB Chain': '0xa8AB0dA532B7EEb4B3641Ba7b245eCF161868A74',
      'USDC Ethereum': evm,
      'ETH Ethereum': evm,
      'BTC Bitcoin': 'bc1q4ezj3s4dgdcdtc6g34cqg2xfper37cq30ayx8v',
      'SOL Solana': 'EqPFH1D5nLoVSZg8LL95HBgrfAen4ENHt81Asb3kjmgb',
      'BNB BNB Chain': '0xA781c237aFA49Dc14EC60FB10baF9b41AdB280D5',
      'GRAM TON': 'UQAR_5Y4Z4lgfoodD1EHxnQ4tZms-Fqmo0E9Gd0j0QDRg02v',
    });
  });
});

describe('support page', () => {
  it('coin first, then network: a card per address with the network, a copy button and a QR code; kept out of the index', () => {
    for (const l of LANGS) {
      const html = renderSupport(l);
      expect(html).toContain(`<h1>${DICTS[l]['support.title']}</h1>`);
      for (const k of ['support.joke', 'support.why', 'support.note', 'support.thanks', 'support.showQr'] as const) {
        expect(html, `${l} ${k}`).toContain(DICTS[l][k].replace(/&/g, '&amp;'));
      }
      expect(html.match(/<section class="card /g)).toHaveLength(WALLETS.length);
      expect(html.match(/<svg class="qr"/g)).toHaveLength(WALLETS.length);
      // seven coins; USDT has seven networks to choose from, USDC five, the rest one
      expect(html.match(/<input type="radio" name="tok"/g)).toHaveLength(7);
      expect(html.match(/<input type="radio" name="net0"/g)).toHaveLength(7);
      expect(html.match(/<input type="radio" name="net1"/g)).toHaveLength(5);
      expect(html.match(/<input type="radio" name="net/g)).toHaveLength(12);
      expect(html).toContain('<input type="radio" name="tok" id="tok0" checked />');
      expect(html).toContain('<input type="radio" name="net0" id="net0_0" checked />');
      expect(html.match(/ checked \/>/g)).toHaveLength(3);
      for (const w of WALLETS) {
        expect(html).toContain(`<code>${w.address}</code>`);
        expect(html).toContain(`<div class="net">${w.token} <span>${w.network}</span></div>`);
      }
      expect(html).not.toContain('EVM');
      expect(html).toContain('<meta name="robots" content="noindex, follow" />');
      // a pasted link shows the picture and the joke
      expect(html).toContain('<meta property="og:image" content="https://vol-radar.vercel.app/og.png" />');
      expect(html).toContain(`<meta property="og:description" content="${DICTS[l]['support.joke']}" />`);
    }
    expect(renderSupport('ar')).toContain('<html lang="ar" dir="rtl">');
    expect(renderSitemap('2026-12-09')).not.toContain('/support/');
  });

  it('QR codes are dark on white and differ per address', () => {
    const a = qrSvg(WALLETS[0].address, 'a');
    expect(a).toContain('fill="#fff"');
    expect(a).not.toBe(qrSvg(WALLETS[3].address, 'a'));
  });

  it('the build emits a support page per language', () => {
    const files = buildSeoFiles('<html lang="en"><head><!-- seo:head --><!-- /seo:head --></head><body><!-- seo:shell --><!-- /seo:shell --></body></html>', '2026-12-09');
    for (const l of LANGS) expect(files[l === 'en' ? 'support/index.html' : `${l}/support/index.html`], l).toBeDefined();
  });
});
