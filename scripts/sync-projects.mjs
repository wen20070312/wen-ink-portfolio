#!/usr/bin/env node
/**
 * 把 GitHub 上现存的仓库同步进水墨官网 index.html 的项目列表。
 *
 * - 读取 projects.json：手工维护的卡片文案、链接、排序，以及私有仓库条目
 * - 调 GitHub API 拉公开仓库：自动发现新增仓库、移除已删除仓库、刷新更新时间
 * - 重写 index.html 里的卡片列表、项目数量、标题、页脚小记与核对日期
 *
 * 用法：node scripts/sync-projects.mjs
 * 环境变量：GITHUB_TOKEN（可选，提高 API 配额）
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const CONFIG_FILE = path.join(ROOT, 'projects.json');
const HTML_FILE = path.join(ROOT, 'index.html');
const TOKEN = process.env.GITHUB_TOKEN || '';
const NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾', '拾壹', '拾贰', '拾叁', '拾肆', '拾伍', '拾陆', '拾柒', '拾捌', '拾玖', '拾贰拾'];
const CN_NUM = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'];

const ARROW_SVG = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10"></path><path d="M7 17 17 7"></path></svg>';
const LOCK_SVG = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="16" r="1"></circle><rect x="3" y="10" width="18" height="12" rx="2"></rect><path d="M7 10V7a5 5 0 0 1 10 0v3"></path></svg>';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function cnNumber(n) {
  if (n <= 10) return CN_NUM[n] ?? String(n);
  if (n < 20) return '十' + (n % 10 === 0 ? '' : CN_NUM[n % 10]);
  if (n < 100) return CN_NUM[Math.floor(n / 10)] + '十' + (n % 10 === 0 ? '' : CN_NUM[n % 10]);
  return String(n);
}

function numeral(i) {
  return NUMERALS[i] ?? String(i + 1);
}

function ymd(dateStr) {
  return String(dateStr || '').slice(0, 10);
}

function fmtUpdated(dateStr) {
  const d = ymd(dateStr) || ymd(new Date().toISOString());
  return { iso: d, text: d.slice(0, 7).replace('-', '.') };
}

function todayCN() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, '.');
}

async function fetchPublicRepos(user) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'wen-ink-portfolio-sync',
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

function normalizeEntry(name, override, repo) {
  if (!override && !repo) return null;
  const hasPages = Boolean(repo?.has_pages);
  const pagesUrl = hasPages ? `https://${repo.owner?.login || ''}.github.io/${repo.name}/` : '';
  const repoUrl = repo?.html_url || `https://github.com/${repo?.owner?.login || ''}/${name}`;
  const title = override?.title || repo?.name || name;
  const updated = ymd(override?.updated || repo?.pushed_at);
  const priv = Boolean(override?.private);

  let links = override?.links;
  if (!links) {
    const auto = [];
    if (hasPages && pagesUrl) auto.push({ label: '在线查看', href: pagesUrl, style: 'primary', icon: 'arrow' });
    else if (repo?.homepage && /^https?:\/\//.test(repo.homepage)) auto.push({ label: '在线查看', href: repo.homepage, style: 'primary', icon: 'arrow' });
    auto.push({ label: 'GitHub 源码', href: repoUrl, style: hasPages ? 'quiet' : 'primary', icon: hasPages ? undefined : 'arrow' });
    links = auto;
  }

  const topics = Array.isArray(repo?.topics) ? repo.topics : [];
  const autoTags = [repo?.language, ...topics].filter(Boolean).slice(0, 3);
  const tags = override?.tags?.length ? override.tags : autoTags.length ? autoTags : ['GitHub 仓库'];

  return {
    name,
    id: override?.id || name.toLowerCase(),
    title,
    kind: override?.kind || repo?.language || 'REPO',
    desc: override?.desc || repo?.description || 'GitHub 上的项目仓库，详情见仓库首页。',
    tags,
    links: links.map((l) => ({ icon: l.icon || (l.style === 'quiet' ? undefined : 'arrow'), ...l })),
    note: override?.note || '',
    private: priv,
    updated,
    href: override?.href || '',
  };
}

function renderCard(entry, index) {
  const L = [];
  const ind = (n) => ' '.repeat(n);
  const liClass = entry.private ? 'project project--private' : 'project';
  L.push(`${ind(14)}<li class="${liClass}" id="project-${esc(entry.id)}" data-reveal style="--i: ${index}">`);
  L.push(`${ind(16)}<span class="project__index" aria-hidden="true">${numeral(index)}</span>`);
  L.push(`${ind(16)}<div class="project__body">`);
  L.push(`${ind(18)}<p class="project__meta">`);
  L.push(`${ind(20)}<span>${esc(entry.kind)}</span>`);
  if (entry.private) {
    L.push(`${ind(20)}<span class="status">`);
    L.push(`${ind(22)}${LOCK_SVG}`);
    L.push(`${ind(22)}私有仓库`);
    L.push(`${ind(20)}</span>`);
  }
  const { iso, text } = fmtUpdated(entry.updated);
  L.push(`${ind(20)}<span>更新 <time datetime="${iso}">${text}</time></span>`);
  L.push(`${ind(18)}</p>`);

  const primary = entry.links.find((l) => l.style === 'primary') || entry.links[0];
  const titleHref = entry.href || primary?.href || '#';
  L.push(`${ind(18)}<h3 class="project__title">`);
  L.push(`${ind(20)}<a href="${esc(titleHref)}" target="_blank" rel="noopener noreferrer" aria-label="打开 ${esc(entry.title)}（新标签页）">${esc(entry.title)}</a>`);
  L.push(`${ind(18)}</h3>`);
  L.push(`${ind(18)}<p class="project__desc">${esc(entry.desc)}</p>`);
  L.push(`${ind(18)}<ul class="project__tags" aria-label="项目标签">`);
  for (const t of entry.tags) L.push(`${ind(20)}<li>${esc(t)}</li>`);
  L.push(`${ind(18)}</ul>`);
  L.push(`${ind(16)}</div>`);

  L.push(`${ind(16)}<div class="project__actions">`);
  for (const l of entry.links) {
    const cls = l.style === 'quiet' ? 'project__link project__link--quiet' : 'project__link';
    const icon = l.icon === 'arrow' ? ARROW_SVG : l.icon === 'lock' ? LOCK_SVG : '';
    const aria = `aria-label="${esc(l.label)} · ${esc(entry.title)}（新标签页）"`;
    if (icon) {
      L.push(`${ind(18)}<a class="${cls}" href="${esc(l.href)}" target="_blank" rel="noopener noreferrer" ${aria}>`);
      L.push(`${ind(20)}${esc(l.label)}`);
      L.push(`${ind(20)}${icon}`);
      L.push(`${ind(18)}</a>`);
    } else {
      L.push(`${ind(18)}<a class="${cls}" href="${esc(l.href)}" target="_blank" rel="noopener noreferrer" ${aria}>${esc(l.label)}</a>`);
    }
  }
  if (entry.note) L.push(`${ind(18)}<p class="project__note">${esc(entry.note)}</p>`);
  L.push(`${ind(16)}</div>`);
  L.push(`${ind(14)}</li>`);
  return L.join('\n');
}

function renderList(entries) {
  const cards = entries.map((e, i) => renderCard(e, i)).join('\n\n');
  return `            <ol class="project-list">\n${cards}\n            </ol>`;
}

async function main() {
  const config = JSON.parse(await readFile(CONFIG_FILE, 'utf8'));
  let html = await readFile(HTML_FILE, 'utf8');

  let repos = [];
  try {
    repos = await fetchPublicRepos(config.username);
  } catch (error) {
    console.warn(`[sync] 拉取 GitHub 仓库失败，保留现有页面不动：${error.message}`);
    process.exit(0);
  }
  const repoMap = new Map(repos.map((r) => [r.name, r]));

  const order = [...(config.order || [])];
  // 自动发现：不在 order 里的新公开仓库，按最近推送时间排到最前
  const fresh = repos
    .filter((r) => !order.includes(r.name))
    .sort((a, b) => String(b.pushed_at).localeCompare(String(a.pushed_at)));
  for (const r of fresh) order.unshift(r.name);

  const entries = [];
  for (const name of order) {
    const override = config.repos?.[name];
    const repo = repoMap.get(name);
    if (override?.private) {
      entries.push(normalizeEntry(name, override, repo));
    } else if (repo) {
      entries.push(normalizeEntry(name, override, repo));
    }
    // 既不在 GitHub 公开列表、也不是手工私有条目 → 视为已删除，跳过
  }

  const total = entries.length;
  const privateCount = entries.filter((e) => e.private).length;
  const publicCount = total - privateCount;
  const cn = cnNumber(total);

  // 1) 卡片列表
  const listRe = /            <ol class="project-list">[\s\S]*?            <\/ol>/;
  if (!listRe.test(html)) throw new Error('找不到 <ol class="project-list"> 区块');
  html = html.replace(listRe, renderList(entries));

  // 2) 首屏数量与文案
  html = html.replace(
    /<p class="hero__meta">[\s\S]*?<\/p>/,
    `<p class="hero__meta">${total} 个项目 <span aria-hidden="true">/</span> ${publicCount} 个公开 <span aria-hidden="true">/</span> ${privateCount} 个私有</p>`,
  );
  html = html.replace(
    /<p class="hero__lead">[\s\S]*?<\/p>/,
    `<p class="hero__lead">这里收录我做出的${cn}件小东西：全部来自 GitHub 上现存的仓库，点击卡片就能打开或查看源码。</p>`,
  );
  html = html.replace(/(<h2 id="projects-title">)[\s\S]*?(<\/h2>)/, `$1${cn}件正在生长的小事$2`);

  // 3) SEO / 社交分享描述
  const titles = entries.map((e) => e.title).join('、');
  html = html.replace(
    /(<meta name="description" content=")[^"]*(")/,
    `$1WEN 的个人作品官网：${esc(titles)}。水墨背景，无音乐，有飘叶与流雾。$2`,
  );
  html = html.replace(
    /(<meta property="og:description" content=")[^"]*(")/,
    `$1把想法，安放在山水之间。${cn}件正在生长的数字作品。$2`,
  );

  // 4) 卷尾小记与核对日期
  const privateTitles = entries.filter((e) => e.private).map((e) => e.title.replace(/ · .*$/, ''));
  const privateSentence = privateTitles.length
    ? `，其中${privateTitles.join('、')}为私有仓库，需要登录并有权限后访问`
    : '';
  html = html.replace(
    /(<p class="colophon__copy">)[\s\S]*?(<\/p>)/,
    `$1背景选了这张古建筑水墨画；页面不播放音乐，只有飘叶、流雾和一点点视差。${cn}件项目都来自 GitHub 上现存的仓库${privateSentence}。$2`,
  );
  html = html.replace(/(<dt>核对日期<\/dt>\s*<dd>)[\s\S]*?(<\/dd>)/, `$1${todayCN()}$2`);

  await writeFile(HTML_FILE, html, 'utf8');
  console.log(`[sync] ${total} 个项目（公开 ${publicCount} / 私有 ${privateCount}）：${entries.map((e) => e.name).join(', ')}`);
}

main().catch((error) => {
  console.error(`[sync] 失败：${error.message}`);
  process.exit(1);
});
