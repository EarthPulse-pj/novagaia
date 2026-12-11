import { createHash } from "node:crypto";

const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
export const PUMP = "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P";
export const PUMPSWAP = "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA";
export function decode58(value: string): Buffer {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) throw new Error("Enter a base58 Solana address (32 decoded bytes).");
  let n = BigInt(0);
  for (const c of value) n = n * BigInt(58) + BigInt(alphabet.indexOf(c));
  const bytes: number[] = [];
  while (n > BigInt(0)) { bytes.unshift(Number(n % BigInt(256))); n /= BigInt(256); }
  for (const c of value) { if (c !== "1") break; bytes.unshift(0); }
  if (bytes.length !== 32) throw new Error("Solana addresses must decode to exactly 32 bytes.");
  return Buffer.from(bytes);
}
export function encode58(bytes: Uint8Array): string {
  let n = BigInt("0x" + Buffer.from(bytes).toString("hex")); let out = "";
  while (n > BigInt(0)) { out = alphabet[Number(n % BigInt(58))] + out; n /= BigInt(58); }
  for (const b of bytes) { if (b !== 0) break; out = "1" + out; }
  return out;
}
const p = BigInt(2) ** BigInt(255) - BigInt(19);
const mod = (x: bigint) => ((x % p) + p) % p;
function pow(x: bigint, n: bigint): bigint {
  let out = BigInt(1);
  while (n > BigInt(0)) { if (n % BigInt(2)) out = mod(out * x); x = mod(x * x); n /= BigInt(2); }
  return out;
}
function onCurve(bytes: Buffer): boolean {
  const copy = Buffer.from(bytes); copy[31] &= 127;
  const y = BigInt("0x" + Buffer.from(copy).reverse().toString("hex"));
  if (y >= p) return false;
  const d = mod(-BigInt(121665) * pow(BigInt(121666), p - BigInt(2)));
  const square = mod((y * y - BigInt(1)) * pow(mod(d * y * y + BigInt(1)), p - BigInt(2)));
  return square === BigInt(0) || pow(square, (p - BigInt(1)) / BigInt(2)) === BigInt(1);
}
export function curveAddress(mint: string): string {
  for (let bump = 255; bump >= 0; bump--) {
    const key = createHash("sha256").update(Buffer.concat([
      Buffer.from("bonding-curve"), decode58(mint), Buffer.from([bump]), decode58(PUMP), Buffer.from("ProgramDerivedAddress"),
    ])).digest();
    if (!onCurve(key)) return encode58(key);
  }
  throw new Error("Unable to derive curve address");
}
export function rawAccount(value: unknown): { owner: string; bytes: Buffer } | null {
  if (!value || typeof value !== "object") return null;
  const a = value as Record<string, unknown>;
  if (typeof a.owner !== "string" || !Array.isArray(a.data) || a.data[1] !== "base64" || typeof a.data[0] !== "string") return null;
  return { owner: a.owner, bytes: Buffer.from(a.data[0], "base64") };
}
export function readCurve(account: unknown) {
  const a = rawAccount(account);
  if (!a || a.owner !== PUMP || a.bytes.length < 81 || !a.bytes.subarray(0, 8).equals(Buffer.from([23,183,248,55,96,216,172,96]))) return null;
  if (a.bytes[48] > 1) return null;
  if (a.bytes.readBigUInt64LE(40) === BigInt(0) || a.bytes.readBigUInt64LE(24) > a.bytes.readBigUInt64LE(40)) return null;
  return { complete: a.bytes[48] === 1, creator: encode58(a.bytes.subarray(49,81)),
    realTokenReserves: a.bytes.readBigUInt64LE(24).toString(), realQuoteReserves: a.bytes.readBigUInt64LE(32).toString(),
    totalSupply: a.bytes.readBigUInt64LE(40).toString(),
    // Current official 206-byte layout only. Legacy/padded/future layouts remain unknown.
    createdSlot: a.bytes.length === 206 && a.bytes.readBigUInt64LE(166) > BigInt(0) ? Number(a.bytes.readBigUInt64LE(166)) : null,
    launchCreator: a.bytes.length === 206 && a.bytes.subarray(174,206).some(b=>b !== 0) ? encode58(a.bytes.subarray(174,206)) : null,
    // Only stable base fields are interpreted. Appended fee/quote fields need layout-specific review.
    extended: a.bytes.length > 81 };
}
export function readPool(account: unknown, mint: string) {
  const a = rawAccount(account);
  if (!a || a.owner !== PUMPSWAP || a.bytes.length < 243 || !a.bytes.subarray(0,8).equals(Buffer.from([241,154,109,4,17,177,109,188]))) return null;
  const base = encode58(a.bytes.subarray(43,75)); const quote = encode58(a.bytes.subarray(75,107));
  if (base !== mint && quote !== mint) return null;
  return { base, quote, creator: encode58(a.bytes.subarray(211,243)),
    baseVault: encode58(a.bytes.subarray(139,171)), quoteVault: encode58(a.bytes.subarray(171,203)) };
}
