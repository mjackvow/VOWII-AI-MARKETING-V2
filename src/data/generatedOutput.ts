export type CopySection = { type: 'copy'; title: string; text: string };
export type DocumentSection = { type: 'text'; title: string; text: string };
export type TableSection = { type: 'table'; title: string; columns: string[]; rows: string[][] };
export type OutputSection = CopySection | DocumentSection | TableSection;

export type Deliverable = { title: string; sections: OutputSection[] };

export function sectionText(section: OutputSection) {
  if (section.type !== 'table') return section.text;
  return [section.columns, ...section.rows].map(row => row.join('\t')).join('\n');
}

export function deliverableText(deliverable: Deliverable) {
  return [
    deliverable.title,
    ...deliverable.sections.map(section => section.title + '\n' + sectionText(section)),
  ].join('\n\n');
}
