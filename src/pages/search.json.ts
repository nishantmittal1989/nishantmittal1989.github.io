// The full text of every post, for the search on the home page. It is only downloaded once someone starts to search.
import { getCollection } from 'astro:content';
import { isVisible } from '../utils';

export async function GET() {
  const posts = await getCollection('blog', isVisible);
  const plain = (md: string) => md
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // links and images keep their words
    .replace(/[`*_#>]+/g, (m) => (m === '_' ? '_' : ' '))
    .replace(/\s+/g, ' ')
    .trim();
  return Response.json(Object.fromEntries(posts.map((p) => [p.id, plain(p.body ?? '')])));
}
