import { tools } from '../src/data/toolCatalog.js';
import { deliverableText, type Deliverable } from '../src/data/generatedOutput.js';
import { outputInstructions, parseDeliverable } from './output.js';
import { env, field, HttpError, rpc, uuid, type Identity } from './core.js';
import { complete, createImage, freeModel } from './unorouter.js';

export async function generate(body: Record<string, unknown>, identity: Identity) {
  const key = env('UNOROUTER_API_KEY');
  const tool = tools.find(item => item.id === body.tool);
  if (!tool) throw new HttpError(400, 'Select an AI tool.');
  const workspace = uuid(body.workspace, 'workspace');
  const id = uuid(body.id, 'generation request');
  const brief = field(body.brief, 'generation brief', 10000, 8);
  const campaign_id = body.campaign ? uuid(body.campaign, 'campaign') : null;
  const actor = identity.user.id;
  const bucket = identity.client.storage.from('hub-assets');
  const image = tool.kind === 'image';
  const research = tool.kind === 'research';
  const html = tool.kind === 'html';
  const model = freeModel(image ? 'image' : research ? 'research' : 'text');

  let reference: Blob | undefined;
  if (tool.id === 'photo') {
    const path = field(body.reference, 'reference image', 350);
    if (!path.startsWith(`${workspace}/`)) throw new HttpError(400, 'Select a workspace reference image.');
    const { data, error } = await bucket.download(path);
    if (error || !data || !['image/jpeg','image/png','image/webp'].includes(data.type) || data.size > 5_242_880) {
      throw new HttpError(400, 'Upload a JPEG, PNG or WebP product image up to 5 MB.');
    }
    reference = data;
  }

  const held = await rpc('reserve', { workspace, id, tool: tool.id, cost: tool.cost, campaign_id }, actor);
  if (!held.start) {
    if (held.status === 'completed') return { result: held.result };
    throw new HttpError(409, held.status === 'reserved' ? 'This generation is still in progress.' : 'This generation failed. Start a new request.');
  }

  const instructions = outputInstructions(tool.id, tool.kind);
  const prompt = JSON.stringify({
    tool: tool.name,
    expectedDeliverable: tool.output,
    businessName: held.name,
    brandKit: held.brand,
    brief,
  });

  let result: { text: string; kind: string; asset?: string; sources: { url: string; title: string }[]; deliverable?: Deliverable };
  try {
    if (image) {
      const { bytes, ext, contentType } = await createImage(key, model, instructions + '\n\nBrand and brief reference: ' + prompt, reference);
      const asset = `${workspace}/${actor}/${id}.${ext}`;
      const upload = await bucket.upload(asset, bytes, { contentType, upsert: false });
      if (upload.error) throw new Error('The generated image could not be saved');
      result = { text: '', kind: tool.kind, asset, sources: [] };
    } else {
      const output = await complete(key, model, instructions, prompt, research);
      let { text } = output;
      if (html) {
        text = text.replace(/^```html\s*/i, '').replace(/\s*```$/, '');
        if (!/^\s*(?:<!doctype html|<html[\s>])/i.test(text) || !/<\/html>\s*$/i.test(text)) throw new Error('Incomplete HTML');
      }
      const deliverable = html ? null : parseDeliverable(text);
      if (!html && !deliverable && /^(?:\s*\x60{3}(?:json)?\s*)?\s*\{/.test(text)) {
        throw new HttpError(502, 'The provider returned an incomplete draft. Your reserved credits were released.');
      }
      result = deliverable
        ? { text: deliverableText(deliverable), kind: tool.kind, sources: output.sources, deliverable }
        : { text, kind: tool.kind, sources: output.sources };
    }
  } catch (error) {
    console.error('Generation did not complete', tool.id, error instanceof Error ? error.name : 'unknown');
    await rpc('finish', { workspace, id, result: null }, actor);
    if (error instanceof HttpError) throw error;
    throw new HttpError(502, 'Generation failed. The reserved credits were released.');
  }

  await rpc('finish', { workspace, id, result }, actor);
  return { result };
}
