/** 角色图鉴 Worker（cloudflare/wxhl-gallery）：读取 GitHub 图床分组清单 */
export const GALLERY_API = 'https://gallery.657868.xyz';

export interface GalleryImage {
  id: string;
  title: string;
  thumb: string;
  full: string;
  viewer: string;
}

export interface GalleryCharacter {
  name: string;
  images: GalleryImage[];
}

export interface GalleryManifest {
  updated: string;
  characters: GalleryCharacter[];
}

/** 非 2xx 时 throw Error(响应文本)；Worker 502 的响应体就是抓取失败原因 */
export async function fetchGallery(): Promise<GalleryManifest> {
  const res = await fetch(GALLERY_API + '/gallery', { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json() as Promise<GalleryManifest>;
}
