import type { Drawing } from './types';
import { studyFrame, type Instrument } from './StudyPlayer';

type Group = { drawings: Record<string, Drawing>; instruments: Record<string, Instrument> };
const art = import.meta.glob<{ drawings: Record<string, Drawing> }>('./*/drawings.tsx', {
  eager: true,
});
const settings = import.meta.glob<{ default: Record<string, Instrument> }>('./*/instruments.json', {
  eager: true,
});
const groups = Object.fromEntries(
  Object.entries(art).flatMap(([path, module]) => {
    const instruments = settings[path.replace('drawings.tsx', 'instruments.json')].default;
    const group: Group = { drawings: module.drawings, instruments };
    return Object.keys(instruments).map((slug) => [slug, group]);
  }),
) as Record<string, Group>;

/** The same numerical construction supplies the catalog, collection and social-card art. */
export function StudyCover({ slug }: { slug: string }) {
  const group = groups[slug];
  if (!group) return null;
  const model = group.instruments[slug];
  const frame = studyFrame(model, Math.floor(model.stops.length / 2), 0.68, true, false);
  return (
    <svg
      width="400"
      height="230"
      viewBox="-14 0 628 360"
      preserveAspectRatio="xMidYMid slice"
      fill="#283d41"
      aria-hidden="true"
    >
      <rect x="-14" width="628" height="360" fill="#f7f6ef" />
      {group.drawings[slug]({ ...frame, cover: true })}
    </svg>
  );
}
export const hasStudyCover = (slug: string) => Object.hasOwn(groups, slug);
