// Builds a link that works whether or not the site lives under a base path.
export function url(path = '/'): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}` || '/';
}

// Rough reading time at 230 words per minute.
export function readingTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 230))} min read`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

// Drafts show while you run `npm run dev`, and are left out of the published site.
export function isVisible(post: { data: { draft?: boolean } }): boolean {
  return import.meta.env.DEV || !post.data.draft;
}
