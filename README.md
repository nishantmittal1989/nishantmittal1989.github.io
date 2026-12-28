# Nishant Mittal: AI blog

A small, fast personal site built with [Astro](https://astro.build), hosted free on GitHub Pages.
Pages: Home, Blog, About, plus an RSS feed and sitemap. LinkedIn is linked in the header, footer and on every post.

## Run it on your computer

You need Node.js 22.23 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:4321. Posts marked `draft: true` show here with a yellow Draft label, and are left out of the published site.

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

## Write a new post

1. Add a Markdown file in `src/content/blog/`, for example `my-new-post.md`. The file name becomes the address: `/blog/my-new-post/`.
2. Start it with this header:
   ```markdown
   ---
   title: "Your title"
   description: "One or two sentences. This shows on the blog list and in LinkedIn previews."
   pubDate: 2027-01-20
   tags: ["ai"]
   draft: true
   ---
   ```
3. Write the post below the header in Markdown. About 1,000 to 1,200 words is a five-minute read; the site shows the reading time for you.
4. Preview with `npm run dev`. When it's ready, change `draft: true` to `draft: false`, then commit and push.

The two starter posts still have an outline in an HTML comment at the top. Delete that block before you publish them.

## Change your details

- Name, tagline and LinkedIn link: `src/consts.ts`
- About page: `src/pages/about.astro`
- Colors and fonts: `src/styles/global.css`

## Link it to LinkedIn

- **Contact info:** on your profile, edit Contact info and add the site under Website.
- **Featured:** add the site, or each new post, as a link in your Featured section.
- **Sharing posts:** each post has a "share it on LinkedIn" link at the bottom. Add two or three lines on why the post matters and post the link.

## Use your own domain later (optional)

Add a file `public/CNAME` that holds only your domain, point your domain's DNS at GitHub Pages, set `site` in `astro.config.mjs` to your domain, and keep `base: '/'`.
