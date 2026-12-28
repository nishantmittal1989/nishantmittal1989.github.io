// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 1. Replace YOUR-GITHUB-USERNAME with your GitHub username.
// 2. If your repo is named YOUR-GITHUB-USERNAME.github.io, keep base as '/'.
//    If it has any other name (for example "ai-blog"), set base to '/ai-blog'.
// 3. If you later use your own domain, set site to it and keep base as '/'.
export default defineConfig({
  site: 'https://nishantmittal1989.github.io',
  base: '/',
  integrations: [sitemap()],
});
