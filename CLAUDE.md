# Nishant Mittal's profile and tech blog

Astro site, deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`. `README.md` explains the parts of the site; this file is how to work on it.

## Adding a new blog post

When the owner gives you a post (pasted text, a file or a link) and asks to update the website, do all of this without asking them to explain it again.

### 1. Work out which kind it is

- **Published here:** create `src/content/blog/<short-slug>.md`. The file name becomes the address, `/blog/<short-slug>/`.
- **Already published on another site** (Medium, Life at Tinder and so on): add an entry to `src/articles.ts`. Don't copy the article into this site.

### 2. Fill in the details

For a post published here:

```markdown
---
title: "The post's title"
description: "One or two sentences on what the reader gets."
pubDate: 2027-01-20
tags: ["AI", "API Design"]
draft: false
---
```

- **Body:** keep the owner's wording. Fix only formatting and clear typos, and tell them what you fixed. Suggest bigger edits instead of making them.
- **No `#` title in the body:** the page already prints the title. Use `##` for sections. The first six `##` headings, leaving out any with "takeaway", become "What it covers" in the preview, so keep them short and meaningful.
- **description:** shows in the hover preview, in search and on LinkedIn. Write it from the post if none is given.
- **pubDate:** today's date unless they give one. A future date does not hold a post back; only `draft: true` does.
- **draft:** `false`, unless they say it isn't ready. Drafts show in `npm run dev` with a "Draft" label and are left out of the built site.
- **Reading time:** worked out from the text. Don't type it in.
- **Images:** put them beside the post in `src/content/blog/` and use `![What it shows](./picture.png)`.

For an article on another site, copy the shape of an existing entry in `src/articles.ts`:

- `pubDate`: the date it was **first** published. Check the article page itself. Republished copies can carry a later date, so look for the original too.
- `minutes`: the reading time that site shows, or its word count divided by 230.
- `description` and `topics` (up to six short points for "What it covers"): in your own words, from reading the article.
- `keywords`: extra words search should find, since the article's full text isn't searched.
- `where` and `href`: the site's name and the link.

### 3. Choose the topics

`tags` are the topics in the filter panel. A new tag appears there by itself.

- List the ones in use first: `grep -n "tags:" src/content/blog/*.md src/articles.ts`
- Reuse an existing topic when it fits, spelled exactly the same. "AI" and "ai" would show up as two topics.
- Add a new topic when the post is really about something the list doesn't cover. Use one to three words in title case, broad enough for future posts: "Observability", not "Tracing with OpenTelemetry".
- Give each post one to three topics, for what it is about and not everything it mentions.
- Tell the owner which topics you chose and which are new.

### 4. Check whether the filters still suit the posts

| Filter | Updates by itself | Change it when |
|---|---|---|
| Topics | Yes, from `tags`, most used first | There are more than about 12: suggest merging similar ones, and ask before retagging old posts |
| Date | Yes, a new year appears with its first post | There are more than about 6 years: group the oldest |
| Reading time | No: under 5, 5 to 10, over 10 minutes | Nearly every post falls in one group |

The reading time groups are in `src/components/PostTimeline.astro`, in two places that must agree: `lengths` (the labels) and `passes()` (the limits). The timeline, search, previews, "Read next" and sitemap all update themselves.

### 5. Check it, then report

1. Run `npm run build`. It must finish without errors.
2. Open the home page through the `blog` server in `.claude/launch.json` (http://localhost:4321). Check that the post is in the right place by date, its preview reads well, its topics are in the filter panel and find it, and search finds a word from its body (from its keywords for an article on another site).
3. Open the post and check headings, code, images and links. Look at the home page and the post at phone size (375 x 812) too.
4. Tell the owner the title, date, topics, any description you wrote, and anything you changed.

Don't commit, push or post anywhere unless they ask. Pushing to `main` makes the change public.

## Design choices to keep

The owner settled these. Don't undo them while doing something else.

- Dark, glowing network background with gold, coral and magenta accents. Signals move as people scroll, and one or two keep moving when nobody does.
- Elegant and uncluttered, in the spirit of Apple or Airbnb. No header or navigation menu.
- The home page is the "My Tech Blogs" timeline on the left, with a search bar and one filter button. Topics live inside the filter panel, not in a row on the page.
- Only the timeline scrolls on the home page, not the whole page.
- The photo at the top right shows "Nishant Mittal, Technology Enthusiast" on hover and opens the full profile on click. It has no pulse ring.
- The profile has the introduction and Experience only. Articles belong in the timeline.

## Good to know

- Text on the site should be plain and in the owner's first person voice. Never invent facts about their work.
- After adding or renaming `src/assets/profile.*`, restart the dev server.
- `[hidden]` is `display: none !important` in `global.css`, and the `animation-timeline` rule there must stay separate from its `animation` rule, or the build merges them into one browsers reject.
- This repository is public once pushed, this file included. Keep private details out of it.
- When you change how something here works, update this file and `README.md` in the same change.
