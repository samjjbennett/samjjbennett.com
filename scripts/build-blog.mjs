// Builds the static blog from Markdown.
//
//   posts/<slug>.md  ->  public/blog/<slug>/index.html
//                        public/blog/index.html   (list of posts)
//                        public/blog/feed.xml     (RSS)
//
// Run with `npm run blog`, then commit the generated files in public/blog/.
// Files in posts/ starting with "_" (like _template.md) are ignored, and so
// are posts with `draft: true` in their front matter.

import { readdir, readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const POSTS_DIR = join(ROOT, 'posts');
const OUT_DIR = join(ROOT, 'public', 'blog');
const SITE = 'https://samjjbennett.com';
const AUTHOR = 'Sam Bennett';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

const escape = s => String(s)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

function fail(file, msg) {
  throw new Error(`posts/${file}: ${msg}`);
}

// Minimal front matter: `key: value` lines between two `---` lines.
function parseFrontMatter(file, src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) fail(file, 'missing front matter (start the file with a --- block)');
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i === -1) fail(file, `front matter line has no "key: value": ${line}`);
    let value = line.slice(i + 1).trim();
    if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
    meta[line.slice(0, i).trim()] = value;
  }
  return { meta, body: m[2] };
}

function parseDate(file, value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) fail(file, `date must be YYYY-MM-DD, got "${value ?? ''}"`);
  const [y, mo, d] = m.slice(1).map(Number);
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) fail(file, `"${value}" is not a real date`);
  return { iso: value, y, mo, d, utc: check };
}

const formatDate = ({ y, mo, d }) => `${MONTHS[mo - 1]} ${d}, ${y}`;

function readingTime(markdown) {
  const words = markdown.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}

async function loadPosts() {
  let files = [];
  try {
    files = await readdir(POSTS_DIR);
  } catch {
    return [];
  }
  const posts = [];
  for (const file of files.filter(f => f.endsWith('.md') && !f.startsWith('_')).sort()) {
    const slug = file.slice(0, -3);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      fail(file, 'file name must be lowercase words joined by hyphens, like my-post-title.md');
    }
    const { meta, body } = parseFrontMatter(file, await readFile(join(POSTS_DIR, file), 'utf8'));
    if (meta.draft === 'true') continue;
    if (!meta.title) fail(file, 'front matter needs a title');
    if (!meta.description) fail(file, 'front matter needs a description (one or two sentences)');
    posts.push({
      slug,
      title: meta.title,
      description: meta.description,
      date: parseDate(file, meta.date),
      minutes: readingTime(body),
      html: marked.parse(body),
    });
  }
  return posts.sort((a, b) => b.date.iso.localeCompare(a.date.iso) || a.slug.localeCompare(b.slug));
}

function page({ title, description, path, body, type = 'website' }) {
  const url = `${SITE}${path}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0e0e0e" media="(prefers-color-scheme: dark)">
  <link rel="canonical" href="${url}">
  <link rel="alternate" type="application/rss+xml" title="${AUTHOR} — Blog" href="${SITE}/blog/feed.xml">
  <meta property="og:type" content="${type}">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:image" content="${SITE}/assets/profile.png">
  <meta name="twitter:card" content="summary">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap" rel="stylesheet">
  <link rel="icon" href="/assets/favicon.ico">
  <link rel="stylesheet" href="/styles.css">
</head>
<body class="blog-page">
  <header class="nav" id="nav">
    <nav aria-label="Sections">
      <a href="/#work">Work</a>
      <a href="/#impact">Impact</a>
      <a href="/#stack">Stack</a>
      <a href="/#about">About</a>
      <a href="/blog/" class="nav-blog active">Blog</a>
      <a href="/#contact" class="nav-cta">Contact</a>
    </nav>
  </header>

  <main>
${body}
  </main>

  <footer class="footer band">
    <span>© ${new Date().getFullYear()} ${AUTHOR}</span>
    <a href="/">Home</a>
  </footer>
</body>
</html>
`;
}

function indexPage(posts) {
  const list = posts.length
    ? `<ol class="post-list">
${posts.map(p => `        <li>
          <a href="/blog/${p.slug}/">
            <time datetime="${p.date.iso}">${formatDate(p.date)}</time>
            <span class="post-title">${escape(p.title)}</span>
            <span class="post-desc">${escape(p.description)}</span>
          </a>
        </li>`).join('\n')}
      </ol>`
    : '<p class="post-empty">No posts yet.</p>';

  return page({
    title: `Blog — ${AUTHOR}`,
    description: `Writing by ${AUTHOR} on engineering, search, retrieval, AI and building a career in software.`,
    path: '/blog/',
    body: `    <section class="band blog-index">
      <div class="wrap">
      <h1 class="section-title">Blog</h1>
      <p class="blog-intro">Notes on engineering, search, retrieval, AI and a career in software.</p>
      ${list}
      </div>
    </section>`,
  });
}

function postPage(post) {
  return page({
    title: `${post.title} — ${AUTHOR}`,
    description: post.description,
    path: `/blog/${post.slug}/`,
    type: 'article',
    body: `    <article class="band post">
      <div class="wrap">
      <header class="post-head">
        <a class="post-back" href="/blog/">← All posts</a>
        <p class="post-meta"><time datetime="${post.date.iso}">${formatDate(post.date)}</time> · ${post.minutes} min read</p>
        <h1>${escape(post.title)}</h1>
        <p class="post-lede">${escape(post.description)}</p>
      </header>
      <div class="prose">
${post.html}
      </div>
      <p class="post-foot"><a href="/blog/">← All posts</a></p>
      </div>
    </article>`,
  });
}

function feed(posts) {
  const items = posts.map(p => `    <item>
      <title>${escape(p.title)}</title>
      <link>${SITE}/blog/${p.slug}/</link>
      <guid>${SITE}/blog/${p.slug}/</guid>
      <pubDate>${p.date.utc.toUTCString()}</pubDate>
      <description>${escape(p.description)}</description>
    </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${AUTHOR} — Blog</title>
    <link>${SITE}/blog/</link>
    <description>Writing by ${AUTHOR} on engineering, search, retrieval, AI and building a career in software.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`;
}

let posts;
try {
  posts = await loadPosts();
} catch (err) {
  console.error(`Blog build failed: ${err.message}`);
  process.exit(1);
}
await rm(OUT_DIR, { recursive: true, force: true });
await mkdir(OUT_DIR, { recursive: true });
await writeFile(join(OUT_DIR, 'index.html'), indexPage(posts));
await writeFile(join(OUT_DIR, 'feed.xml'), feed(posts));
for (const post of posts) {
  await mkdir(join(OUT_DIR, post.slug), { recursive: true });
  await writeFile(join(OUT_DIR, post.slug, 'index.html'), postPage(post));
}
console.log(`Built ${posts.length} post${posts.length === 1 ? '' : 's'} into public/blog/`);
