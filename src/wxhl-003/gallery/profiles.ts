import profiles from './profiles.json';
import type { GalleryCharacter, GalleryImage } from './api';

type Profile = (typeof profiles)[number];
export type Entry = GalleryCharacter & { key: string; profile?: Profile; sources: string[] };
export { profiles };

const normalize = (name: string) =>
  name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[·•・\s_]/gu, '');
const aliases = new Map<string, Profile>();
for (const p of profiles) {
  for (const name of [p.name, p.name.split('·')[0], ...p.aliases]) {
    const k = normalize(name);
    if (aliases.has(k) && aliases.get(k) !== p) throw Error('图鉴重名：' + name);
    aliases.set(k, p);
  }
}

// 只查明确别名，禁止用前缀猜测，避免伊芙和伊芙琳串图。
export function profileOf(name: string) {
  const stem = name.replace(/\.(jpe?g|webp|png|gif)$/i, '').replace(/(?:[-－_ ]*\d+|[（(]\d+[）)])$/u, '');
  return aliases.get(normalize(stem));
}
export function buildEntries(groups: GalleryCharacter[], links: Record<string, number> = {}): Entry[] {
  const entries = new Map<string, Entry>();
  for (const p of profiles)
    entries.set(String(p.id), { name: p.name.split('·')[0], key: String(p.id), profile: p, images: [], sources: [] });
  const ids = new Map<string, Set<string>>();
  for (const group of groups) {
    const profile = profileOf(group.name) ?? profiles.find(p => p.id === links[group.name]);
    const key = profile ? String(profile.id) : 'album:' + group.name;
    const entry: Entry = entries.get(key) ?? { key, name: group.name, images: [], sources: [] };
    entry.sources.push(group.name);
    const seen = ids.get(key) ?? new Set<string>();
    for (const img of group.images) {
      if (!img.full || seen.has(img.id || img.full)) continue;
      seen.add(img.id || img.full);
      entry.images.push(img);
    }
    ids.set(key, seen);
    entries.set(key, entry);
  }
  const numberOf = (img: GalleryImage) => Number(/[-－_](\d+)$/.exec(img.title)?.[1] ?? Infinity);
  for (const e of entries.values()) if (e.sources.length > 1) e.images.sort((a, b) => numberOf(a) - numberOf(b));
  return [...entries.values()].sort(
    (a, b) => Number(!!b.images.length) - Number(!!a.images.length) || a.name.localeCompare(b.name, 'zh-CN'),
  );
}
