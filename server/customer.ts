import { createHash, createHmac, randomBytes } from 'node:crypto';
import { env, field, HttpError, rpc, uuid, type Identity } from './core.js';

function email(value: unknown) {
  const address = field(value, 'email address', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new HttpError(400, 'Enter a valid email address.');
  return address;
}

export function contact(request: Request, body: Record<string, unknown>) {
  const priority = field(body.priority, 'priority', 15);
  if (!['Normal','Urgent','High'].includes(priority)) throw new HttpError(400, 'Select a priority.');
  const address = email(body.email);
  const origin = request.headers.get('x-vercel-forwarded-for') ?? address;
  const fingerprint = createHmac('sha256', env('HUB_SERVER_KEY')).update(origin).digest('hex');
  return rpc('contact', {
    fingerprint, priority, email: address,
    fullName: field(body.fullName, 'name', 120),
    phone: field(body.phone, 'phone number', 40),
    companyName: field(body.companyName, 'business name', 120),
    category: field(body.category, 'category', 100),
    orderNumber: field(body.orderNumber, 'order reference', 60, 0),
    message: field(body.message, 'support message', 6000, 10),
  });
}

export async function customer(body: Record<string, unknown>, identity: Identity) {
  const actor = identity.user.id;
  const op = body.op;
  if (op === 'list') return rpc(op, {}, actor);
  if (op === 'workspace_create') return rpc(op, { name: field(body.name, 'business name', 100) }, actor);
  if (op === 'invite_accept') {
    const token = field(body.token, 'invitation code', 64);
    return rpc(op, { hash: createHash('sha256').update(token).digest('hex') }, actor);
  }

  const workspace = uuid(body.workspace, 'workspace');
  switch (op) {
    case 'snapshot':
      return rpc(op, { workspace }, actor);
    case 'brand': {
      const brand = Object.fromEntries(['industry','audience','offer','tone','colours','website','location'].map(key =>
        [key, field(body[key], key, 800, 0)]));
      return rpc(op, { workspace, name: field(body.name, 'business name', 100), brand }, actor);
    }
    case 'campaign': {
      const due_date = field(body.due_date, 'due date', 10, 0);
      if (due_date && (!/^\d{4}-\d{2}-\d{2}$/.test(due_date) || Number.isNaN(Date.parse(due_date)))) throw new HttpError(400, 'Enter a valid due date.');
      return rpc(op, { workspace, due_date, title: field(body.title, 'campaign title', 120), brief: field(body.brief, 'brief', 5000, 8) }, actor);
    }
    case 'lead':
      return rpc(op, { workspace, name: field(body.name, 'lead name', 100), email: email(body.email), enquiry: field(body.enquiry, 'enquiry', 5000, 4) }, actor);
    case 'lead_stage': {
      const stage = field(body.stage, 'lead stage', 20);
      if (!['New','Contacted','Won','Closed'].includes(stage)) throw new HttpError(400, 'Select a valid lead stage.');
      return rpc(op, { workspace, id: uuid(body.id, 'lead'), stage }, actor);
    }
    case 'asset': {
      const path = field(body.path, 'file path', 350);
      if (!path.startsWith(`${workspace}/${actor}/`)) throw new HttpError(400, 'Choose a file you uploaded to this workspace.');
      const { data, error } = await identity.client.storage.from('hub-assets').info(path);
      if (!data || error) throw new HttpError(400, 'Upload the file before adding it to the library.');
      return rpc(op, { workspace, path, label: field(body.label, 'file name', 160) }, actor);
    }
    case 'order_review':
      return rpc(op, { workspace, id: uuid(body.id, 'order'), approve: body.approve === true, feedback: field(body.feedback, 'feedback', 2000, body.approve === true ? 0 : 4) }, actor);
    case 'invite': {
      const cap = body.cap === '' || body.cap == null ? null : Number(body.cap);
      if (cap !== null && (!Number.isInteger(cap) || cap < 0 || cap > 10000)) throw new HttpError(400, 'Enter a valid monthly spending cap.');
      const token = randomBytes(24).toString('hex');
      await rpc(op, { workspace, email: email(body.email), cap, hash: createHash('sha256').update(token).digest('hex') }, actor);
      return { url: `${new URL(env('APP_URL')).origin}/dashboard?invite=${token}` };
    }
    case 'member_remove':
      return rpc(op, { workspace, id: uuid(body.id, 'team member') }, actor);
    default:
      throw new HttpError(400, 'Choose a workspace operation.');
  }
}
