import { SECTION_TITLES } from './defaults.js';

// Everything saved from the admin page passes through here.
const text = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Only web links, mail links and our own uploads: blocks "javascript:" URLs.
export const url = (v) => {
  const s = text(v, 500);
  return /^(https?:\/\/|mailto:)/i.test(s) || /^\/uploads\/[\w.-]+$/.test(s) ? s : '';
};

const list = (v, max, map) => (Array.isArray(v) ? v.slice(0, max).map((x) => map(x ?? {})) : []);

export const isEmail = (v) => typeof v === 'string' && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(v);

const slugify = (v) => text(v, 100).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80);

export const POST_TYPES = ['Write-up', 'Case study', 'Blog'];

function cleanPosts(input) {
  const used = new Set();
  return list(input, 100, (x) => {
    const base = slugify(x.slug) || slugify(x.title) || 'post';
    let slug = base;
    for (let n = 2; used.has(slug); n += 1) slug = `${base}-${n}`;
    used.add(slug);
    return {
      title: text(x.title, 140),
      slug,
      type: POST_TYPES.includes(x.type) ? x.type : POST_TYPES[0],
      date: /^\d{4}-\d{2}-\d{2}$/.test(x.date) ? x.date : '',
      summary: text(x.summary, 400),
      cover: url(x.cover),
      body: text(x.body, 30000),
      published: x.published === true,
    };
  });
}

export function cleanContent(input = {}) {
  const p = input.profile ?? {};
  const sections = {};
  for (const key of Object.keys(SECTION_TITLES)) {
    const s = input.sections?.[key] ?? {};
    sections[key] = { title: text(s.title, 80) || SECTION_TITLES[key], show: s.show !== false };
  }
  // Keep the saved order, drop unknown names and add any that are missing.
  const known = Object.keys(SECTION_TITLES);
  const order = [...new Set([...(Array.isArray(input.order) ? input.order : []).filter((k) => known.includes(k)), ...known])];
  const accent = text(input.appearance?.accent, 7);
  const site = input.site ?? {};
  return {
    profile: {
      name: text(p.name, 80),
      role: text(p.role, 120),
      tagline: text(p.tagline, 300),
      status: text(p.status, 80),
      location: text(p.location, 80),
      photo: url(p.photo),
      resume: url(p.resume),
      about: text(p.about, 4000),
      email: isEmail(p.email) ? p.email : '',
      links: list(p.links, 10, (l) => ({ label: text(l.label, 40), url: url(l.url) })),
    },
    site: {
      title: text(site.title, 120),
      contactButton: text(site.contactButton, 40),
      resumeButton: text(site.resumeButton, 40),
      footer: text(site.footer, 200),
    },
    appearance: {
      accent: /^#[0-9a-f]{6}$/i.test(accent) ? accent : '#22c55e',
      animations: input.appearance?.animations !== false,
      terminal: input.appearance?.terminal !== false,
    },
    sections,
    order,
    skills: list(input.skills, 20, (s) => ({ group: text(s.group, 60), items: text(s.items, 600) })),
    tools: list(input.tools, 20, (s) => ({ group: text(s.group, 60), items: text(s.items, 600) })),
    learning: list(input.learning, 20, (x) => ({ title: text(x.title, 120), details: text(x.details, 500), link: url(x.link) })),
    projects: list(input.projects, 60, (x) => ({
      title: text(x.title, 100),
      description: text(x.description, 800),
      problem: text(x.problem, 1000),
      solution: text(x.solution, 1000),
      learned: text(x.learned, 1000),
      tags: text(x.tags, 200),
      image: url(x.image),
      code: url(x.code),
      live: url(x.live),
    })),
    posts: cleanPosts(input.posts),
    journey: list(input.journey, 30, (j) => ({
      title: text(j.title, 120),
      place: text(j.place, 120),
      period: text(j.period, 60),
      details: text(j.details, 800),
    })),
    certificates: list(input.certificates, 40, (c) => ({
      title: text(c.title, 120),
      issuer: text(c.issuer, 120),
      year: text(c.year, 20),
      link: url(c.link),
    })),
    achievements: list(input.achievements, 40, (a) => ({
      title: text(a.title, 140), year: text(a.year, 20), details: text(a.details, 600), link: url(a.link),
    })),
    recommendations: list(input.recommendations, 20, (r) => ({
      name: text(r.name, 80), role: text(r.role, 120), quote: text(r.quote, 800),
    })),
    custom: list(input.custom, 10, (c) => ({ title: text(c.title, 80), body: text(c.body, 4000) })),
  };
}

// What visitors may see: no drafts, and post bodies are loaded one page at a time.
export const publicContent = (content) => ({
  ...content,
  posts: content.posts.filter((x) => x.published).map(({ body, ...summary }) => summary),
});

// Trust the file's first bytes, not its name. SVG is refused because it can carry scripts.
export function detectType(buf) {
  const hex = buf.subarray(0, 4).toString('hex');
  if (hex === '89504e47') return 'png';
  if (hex.startsWith('ffd8ff')) return 'jpg';
  if (hex === '47494638') return 'gif';
  if (hex === '52494646' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (hex === '25504446') return 'pdf';
  return null;
}
