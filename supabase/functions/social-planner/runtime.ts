import { createClient } from 'npm:@supabase/supabase-js@2.96.0';

const read = (name: string) => Deno.env.get(name) ?? '';
const supabaseUrl = read('SUPABASE_URL');
const db = createClient(supabaseUrl, read('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const appUrl = read('SOCIAL_APP_URL') || 'https://vowii-ai-growth-hub.vercel.app';
const tokenKey = read('SOCIAL_TOKEN_KEY');
const encoder = new TextEncoder();
const legacyKeyConfigured = /^[0-9a-f]{64}$/i.test(tokenKey);
const mediaPrefix = new URL('/functions/v1/social-planner/media/', supabaseUrl).href;
function callbackFor(provider: 'meta' | 'tiktok' | 'youtube') {
  return new URL('/functions/v1/social-planner/' + (provider === 'meta' ? '' : provider + '/') + 'callback', supabaseUrl).href;
}

class PlannerError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function uuid(value: unknown) {
  if (typeof value === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value)) return value;
  throw new PlannerError(400, 'Invalid planner reference.');
}
function text(value: unknown, max: number, required = false) {
  if (typeof value !== 'string' || [...value].length > max || (required && !value.trim())) {
    throw new PlannerError(400, 'Check the post title, caption and attachment.');
  }
  return value.trim();
}
function instant(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) {
    throw new PlannerError(400, 'Choose a valid date and time.');
  }
  return value;
}
async function rpc(action: string, data: Record<string, unknown>, actor: string | null = null) {
  const response = await db.rpc('vowii_social', { p_action: action, p_actor: actor, p_data: data });
  if (response.error?.code === 'P0001') throw new PlannerError(409, response.error.message);
  if (response.error) {
    console.error('Planner database operation failed', action, response.error.code);
    throw new PlannerError(503, 'The planner database could not complete the request.');
  }
  return response.data;
}

async function aesKey(hex: string) {
  const bytes = Uint8Array.from(hex.match(/.{2}/g) ?? [], value => Number.parseInt(value, 16));
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
let cachedVaultKey: Promise<CryptoKey> | undefined;

function vaultKey() {
  cachedVaultKey ??= (async () => {
    const { data, error } = await db.rpc('vowii_social_encryption_key');
    if (error || typeof data !== 'string' || !/^[0-9a-f]{64}$/i.test(data)) {
      throw new PlannerError(503, 'Social account encryption is temporarily unavailable.');
    }
    return await aesKey(data);
  })().catch(error => {
    cachedVaultKey = undefined;
    throw error;
  });
  return cachedVaultKey;
}
async function encryptionReady() {
  return legacyKeyConfigured || await vaultKey().then(() => true, () => false);
}
async function requireEncryption() {
  if (!await encryptionReady()) throw new PlannerError(503, 'Social account encryption is temporarily unavailable.');
}
async function encrypt(value: string) {
  const legacy = legacyKeyConfigured;
  const key = legacy ? await aesKey(tokenKey) : await vaultKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(value)));
  return (legacy ? '' : 'v1.') + btoa(String.fromCharCode(...iv, ...bytes));
}
async function decrypt(value: string) {
  const isVault = value.startsWith('v1.');
  if (!isVault && !legacyKeyConfigured) throw new PlannerError(503, 'This connection requires its original encryption key.');
  const bytes = Uint8Array.from(atob(isVault ? value.slice(3) : value), char => char.charCodeAt(0));
  const key = isVault ? await vaultKey() : await aesKey(tokenKey);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12)));
}

export { read, db, appUrl, encoder, encryptionReady, requireEncryption, mediaPrefix, callbackFor, PlannerError, uuid, text, instant, rpc, encrypt, decrypt };
