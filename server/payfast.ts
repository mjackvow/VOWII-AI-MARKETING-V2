import { createHash } from 'node:crypto';
import { resolve4 } from 'node:dns/promises';
import { VOWII_SERVICES } from '../src/data/servicesData.js';
import { billing } from '../src/data/toolCatalog.js';
import { env, equal, field, HttpError, rpc, uuid, type Identity } from './core.js';

function settings() {
  const mode = env('PAYFAST_MODE');
  if (mode !== 'sandbox' && mode !== 'live') throw new HttpError(503, 'PayFast mode is invalid.');
  const host = mode === 'sandbox' ? 'sandbox.payfast.co.za' : 'www.payfast.co.za';
  const prefix = mode === 'sandbox' ? 'PAYFAST_SANDBOX_' : 'PAYFAST_';
  return { host, mode, id: env(prefix + 'MERCHANT_ID'), key: env(prefix + 'MERCHANT_KEY'), passphrase: env(prefix + 'PASSPHRASE') };
}

export function paymentHealth() {
  try { return { payments: true, paymentMode: settings().mode }; }
  catch { return { payments: false, paymentMode: null }; }
}

function encode(value: string) {
  return encodeURIComponent(value).replace(/[!'()*~]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`).replace(/%20/g, '+');
}
function serialise(fields: [string, string][]) {
  return fields.map(([key, value]) => `${key}=${encode(value)}`).join('&');
}
function sign(params: string, passphrase: string) {
  return createHash('md5').update(`${params}&passphrase=${encode(passphrase.trim())}`).digest('hex');
}

export async function checkout(body: Record<string, unknown>, identity: Identity) {
  const config = settings();
  const origin = new URL(env('APP_URL')).origin;
  const workspace = uuid(body.workspace, 'workspace');
  const kind = field(body.kind, 'purchase type', 10);
  const service = VOWII_SERVICES.find(item => item.id === body.service_id);
  if (kind !== 'premium' && kind !== 'topup' && (kind !== 'service' || !service)) {
    throw new HttpError(400, 'Choose a valid product.');
  }
  const product = kind === 'service'
    ? { amountCents: Math.round(service.priceZAR * 100), name: service.title, credits: 0 }
    : billing[kind];
  const label = config.mode === 'sandbox' ? '[Sandbox] ' + product.name : product.name;
  const brief = kind === 'service' ? {
    contact: field(body.contact, 'contact name', 100),
    email: identity.user.email,
    phone: field(body.phone, 'phone', 40, 0),
    description: field(body.description, 'project brief', 6000, 15),
  } : undefined;
  const selected = body.assets ?? [];
  if (!Array.isArray(selected) || selected.length > 12) throw new HttpError(400, 'Attach up to 12 workspace files.');
  const assets = selected.map(asset => field(asset, 'workspace file', 350));
  const job = body.job ? uuid(body.job, 'result') : '';
  const { id } = await rpc('checkout', {
    workspace, kind, mode: config.mode, label, cents: product.amountCents, credits: product.credits,
    service_id: service?.id, brief, job, assets,
  }, identity.user.id);

  const fields: Record<string, string> = {
    merchant_id: config.id, merchant_key: config.key,
    return_url: `${origin}/dashboard?payment=submitted`,
    cancel_url: `${origin}/dashboard?payment=cancelled`,
    notify_url: `${origin}/api/payfast-itn`,
    email_address: identity.user.email ?? '',
    m_payment_id: id,
    amount: (product.amountCents / 100).toFixed(2),
    item_name: label,
  };
  if (kind === 'premium') {
    fields.subscription_type = '1';
    fields.recurring_amount = fields.amount;
    fields.frequency = '3';
    fields.cycles = '0';
  }
  fields.signature = sign(serialise(Object.entries(fields).filter(([, value]) => value !== '')), config.passphrase);
  return { action: `https://${config.host}/eng/process`, fields };
}

export async function sandboxTopup(body: Record<string, unknown>, identity: Identity) {
  if (process.env.PAYFAST_MODE !== 'sandbox') throw new HttpError(403, 'Simulated top-ups are available in Sandbox mode.');
  return rpc('sandbox_topup', {
    workspace: uuid(body.workspace, 'workspace'),
    request_id: uuid(body.request_id, 'checkout request'),
    kind: 'topup', mode: 'sandbox', label: '[Sandbox] ' + billing.topup.name + ' (simulated)',
    cents: billing.topup.amountCents, credits: billing.topup.credits,
  }, identity.user.id);
}

async function assertSource(request: Request, config: ReturnType<typeof settings>) {
  const hosts = config.mode === 'sandbox' ? [config.host] : [config.host, 'w1w.payfast.co.za', 'w2w.payfast.co.za'];
  const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim().replace(/^::ffff:/, '');
  const dns = await Promise.allSettled(hosts.map(host => resolve4(host)));
  const allowed = dns.flatMap(item => item.status === 'fulfilled' ? item.value : []);
  if (!allowed.length) throw new HttpError(503, 'PayFast validation is temporarily unavailable.');
  if (!ip || !allowed.includes(ip)) throw new HttpError(403, 'Invalid PayFast notification source.');
}

export async function notification(request: Request) {
  const config = settings();
  const raw = await request.text();
  if (raw.length > 12000) throw new HttpError(413, 'Invalid PayFast notification.');
  const entries = [...new URLSearchParams(raw).entries()];
  const data = Object.fromEntries(entries);
  if (Object.keys(data).length !== entries.length) throw new HttpError(400, 'Duplicate notification fields.');
  const params = serialise(entries.filter(([key]) => key !== 'signature'));
  if (data.merchant_id !== config.id || !equal(sign(params, config.passphrase), data.signature ?? '')) {
    throw new HttpError(403, 'Invalid PayFast notification signature.');
  }
  await assertSource(request, config);
  const response = await fetch(`https://${config.host}/eng/query/validate`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params,
    signal: AbortSignal.timeout(10000), redirect: 'error',
  });
  if (!response.ok || (await response.text()).trim() !== 'VALID') {
    throw new HttpError(502, 'PayFast server validation failed.');
  }
  if (data.payment_status !== 'COMPLETE') return;
  if (!/^\d{1,8}\.\d{2}$/.test(data.amount_gross ?? '')) throw new HttpError(400, 'Invalid PayFast amount.');
  await rpc('payment', {
    id: uuid(data.m_payment_id, 'PayFast reference'),
    mode: config.mode,
    cents: Math.round(Number(data.amount_gross) * 100),
    external_id: field(data.pf_payment_id, 'PayFast transaction', 100),
    token: data.token ?? '',
  });
}
