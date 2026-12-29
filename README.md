# Nishant Mittal: profile site

A single-page profile built with [Astro](https://astro.build), hosted free on GitHub Pages: smoked glass panels over a glowing network whose signals travel from node to node as you scroll.

## Change things

- Text: `src/pages/index.astro`. Each `<section class="glass">` is one panel; copy one to add a section.
- Your picture: save it as `src/assets/profile.jpg` (or `.png`, `.webp`, `.avif`). A square photo with your face centred works best. Restart `npm run dev` after adding or renaming it. With no picture, the icon shows your initials.
- The profile icon and its hover introduction: `src/components/ProfileIcon.astro`
- Name, description and LinkedIn link: `src/consts.ts`
- Text colours, spacing and glass: `src/styles/global.css`
- The network: `src/scripts/network.ts`, built with [three.js](https://threejs.org). `UNITS_PER_PX` sets how far signals travel as you scroll, `IDLE_SPEED` how fast they drift on the home page, `RAMP` holds the colours, and the `buildNet(...)` lines set how many nodes there are.

The network is drawn in code, so there are no image files. Signals drift gently on the home page. While someone reads, two keep passing by (`ALWAYS_ON`) and the rest move only with the scroll. If a reader's device is set to reduce motion they stay still, and without WebGL the page shows a plain dark backdrop.

The home page lists every post from `src/content/blog/`, plus the articles published on other sites from `src/articles.ts`, on a timeline, newest first (`src/components/PostTimeline.astro`). When the list is taller than the window it scrolls on its own, and that scrolling moves the signals. Hovering, or a first tap on a phone, opens a preview made from the post's `description` and its `##` headings. The filter panel (topics, reading time, date) is built from the posts' own `tags`, lengths and dates, so a new tag shows up by itself. The search bar looks through title, summary, tags, date and full text; new posts are included automatically (`src/pages/search.json.ts`). Articles on other sites are searched by everything except their full text.

## Run it on your computer

You need Node.js 22.23 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:4321.

## Write a new post

With Claude Code, open this folder, share your post and say "add this blog to the website". `CLAUDE.md` tells it the rest: topics, filters, preview, search and checks. To do it by hand:

1. Add a Markdown file in `src/content/blog/`, for example `my-new-post.md`. The file name becomes the address: `/blog/my-new-post/`.
2. Start it with this header:
   ```markdown
   ---
   title: "Your title"
   description: "One or two sentences. This shows on the blog list and in LinkedIn previews."
   pubDate: 2027-01-20
   tags: ["AI", "API Design"]
   draft: true
   ---
   ```
   `tags` are the topics in the filter panel. Reuse the existing ones where they fit, spelled the same; a new one is added to the filters by itself.
3. Write the post below the header in Markdown. About 1,000 to 1,200 words is a five-minute read; the site shows the reading time for you.
4. Preview with `npm run dev`. When it's ready, change `draft: true` to `draft: false`, then commit and push.

For an article published on another site, add an entry to `src/articles.ts` instead.

## Publish on GitHub Pages (free)

1. Create a new **public** repository on GitHub. For the cleanest address, name it `YOUR-GITHUB-USERNAME.github.io`, and the site will live at `https://YOUR-GITHUB-USERNAME.github.io`.
2. In `astro.config.mjs`, replace `YOUR-GITHUB-USERNAME` with your username. If you named the repo anything else, such as `ai-blog`, also set `base: '/ai-blog'`.
3. Push this folder to the repo's `main` branch:
   ```bash
   git init
   git add .
   git commit -m "First version of my site"
   git branch -M main
   git remote add origin https://github.com/YOUR-GITHUB-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```
4. On GitHub, open the repo's **Settings → Pages** and set **Source** to **GitHub Actions**.
5. The workflow in `.github/workflows/deploy.yml` builds and publishes the site on every push to `main`. Watch it under the **Actions** tab; the first run takes a couple of minutes.

Keep `package-lock.json` in the repo, because the deploy action uses it.

## Use your own domain later (optional)

Add a file `public/CNAME` that holds only your domain, point your domain's DNS at GitHub Pages, set `site` in `astro.config.mjs` to your domain, and keep `base: '/'`.
