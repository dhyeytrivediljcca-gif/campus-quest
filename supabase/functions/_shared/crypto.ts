const FALLBACK_PEPPER = 'campus-quest-ljcca-2026-default-pepper-change-in-prod';

export function getPepper(): string {
  return Deno.env.get('CODE_HASH_PEPPER') || FALLBACK_PEPPER;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(hashBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashSecretCode(rawCode: string): Promise<string> {
  const normalized = normalizeCode(rawCode);
  return sha256Hex(`${getPepper()}:clue:${normalized}`);
}

export async function hashSessionToken(token: string): Promise<string> {
  return sha256Hex(`${getPepper()}:session:${token}`);
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeCode(value: string): string {
  return value.trim().replace(/\s+/g, '').toUpperCase();
}

export function maskSecretCode(rawCode: string): string {
  const clean = normalizeCode(rawCode);
  if (clean.length <= 2) return '**';
  if (clean.length <= 4) return `${clean[0]}${'*'.repeat(clean.length - 2)}${clean[clean.length - 1]}`;
  return `${clean.slice(0, 2)}${'*'.repeat(clean.length - 4)}${clean.slice(-2)}`;
}
