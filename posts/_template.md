---
title: The post title, in sentence case
date: 2027-01-15
description: One or two sentences that sum the post up. Shown under the title, on the blog list, and in link previews.
draft: true
---

Copy this file to `posts/your-post-slug.md`, where the file name (lowercase words
joined by hyphens) becomes the URL: `/blog/your-post-slug/`. Files starting with
`_` are never published, and neither is any post with `draft: true`, so delete
that line when the post is ready.

Then run `npm run blog` and commit both the Markdown file and the generated files
in `public/blog/`.

## Headings start at level two

The title above is the page's only top-level heading, so sections use `##` and `###`.

> Interview questions can go in a blockquote like this, so they stand apart
> from the answers.

The answer then follows as normal paragraphs, with **bold**, *italics*,
[links](https://samjjbennett.com), `inline code`, lists and code blocks:

```ts
const results = await search({ query: 'jordan rookie', mode: 'hybrid' });
```
