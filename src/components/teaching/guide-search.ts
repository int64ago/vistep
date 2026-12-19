export const normalizeText = (text: string) =>
  text.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").trim();

export function guideQuery(raw: string) {
  const text = normalizeText(raw);
  const page = text.match(/^(?:(?:p(?:age)?\.?|第)\s*)?(\d+)\s*页?$/);
  const tokens = text.split(/\s+/);
  return {
    text,
    matches: (entry: string, printedPage: number) =>
      page ? Number(page[1]) === printedPage : tokens.every((word) => entry.includes(word)),
  };
}
