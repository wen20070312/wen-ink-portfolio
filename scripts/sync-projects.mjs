#!/usr/bin/env node
/**
 * 把 GitHub 上现存的仓库同步进墨间官网 index.html。
 *
 * - 读取 projects.json：手工维护的标题、描述、链接、排序，以及私有仓库条目
 * - 调 GitHub API 拉公开仓库：自动发现新增仓库、移除已删除仓库、刷新更新时间
 * - 重写页面里的作品列表（.cur）、作品数量与最近更新、页脚作品列、SEO 文案
 *
 * 页面里可被改写的区块用注释标记包住：
 *   <!-- PROJECTS:START --> … <!-- PROJECTS:END -->   全部作品列表
 *   <!-- WORKS:START --> … <!-- WORKS:END -->         页脚「作品」列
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
const CN_NUM = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'];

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

function ymd(dateStr) {
  return String(dateStr || '').slice(0, 10);
}

function todayCN() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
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

  return {
    name,
    title,
    kind: override?.kind || repo?.language || 'REPO',
    desc: override?.desc || repo?.description || 'GitHub 上的项目仓库，详情见仓库首页。',
    links: links.map((l) => ({ ...l })),
    private: priv,
    updated,
    href: override?.href || '',
  };
}

/** 每件作品在「全部作品」列表里的一行（.les 卡片） */
function renderLes(entry, index) {
  const L = [];
  const ind = (n) => ' '.repeat(n);
  const primary = entry.links.find((l) => l.style === 'primary') || entry.links[0];
  const to = entry.href || primary?.href || '#';
  const action = entry.private ? '查看源码' : '打开';
  L.push(`${ind(4)}<div class="les" data-les="${index}" data-cursor>`);
  L.push(`${ind(6)}<span class="k">${String(index + 1).padStart(2, '0')}</span>`);
  L.push(`${ind(6)}<h3>${esc(entry.title)}<em class="jp">${esc(entry.kind)}</em></h3>`);
  L.push(`${ind(6)}<p>${esc(entry.desc)}</p>`);
  L.push(`${ind(6)}<span class="t">${action} ↗</span><i class="bar"></i>`);
  L.push(`${ind(6)}<a class="les-hit" href="${esc(to)}" target="_blank" rel="noopener noreferrer" aria-label="${action} ${esc(entry.title)}（新标签页）"></a>`);
  L.push(`${ind(4)}</div>`);
  return L.join('\n');
}

function renderProjects(entries) {
  const rows = entries.map((e, i) => renderLes(e, i)).join('\n');
  return `<!-- PROJECTS:START -->\n${rows}\n    <!-- PROJECTS:END -->`;
}

function renderWorks(entries) {
  const rows = entries.slice(0, 4).map((e) => {
    const primary = e.links.find((l) => l.style === 'primary') || e.links[0];
    const to = e.href || primary?.href || '#';
    return `      <li><a href="${esc(to)}" target="_blank" rel="noopener noreferrer" data-cursor>${esc(e.title)}</a></li>`;
  }).join('\n');
  return `<!-- WORKS:START -->\n${rows}\n      <!-- WORKS:END -->`;
}

function replaceBlock(html, re, replacement, label) {
  if (!re.test(html)) throw new Error(`找不到页面里的${label}区块`);
  return html.replace(re, () => replacement);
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
    if (override?.private) entries.push(normalizeEntry(name, override, repo));
    else if (repo) entries.push(normalizeEntry(name, override, repo));
    // 既不在 GitHub 公开列表、也不是手工私有条目 → 视为已删除，跳过
  }

  const total = entries.length;
  const cn = cnNumber(total);
  const kindCount = new Set(entries.map((e) => e.kind)).size;
  const gridCols = total > 3 && total % 3 === 0 ? '3' : '';
  const latest = entries.map((e) => e.updated).filter(Boolean).sort().pop() || todayCN();
  const updatedMonth = latest.slice(0, 7).replace('-', '.');

  // 1) 全部作品列表 + 网格标记
  html = replaceBlock(
    html,
    /<!-- PROJECTS:START -->[\s\S]*?<!-- PROJECTS:END -->/,
    renderProjects(entries),
    '作品列表',
  );
  html = html.replace(
    /<div class="cur" id="cur"[^>]*>/,
    () => `<div class="cur" id="cur"${gridCols ? ` data-grid="${gridCols}"` : ''}>`,
  );

  // 2) 页脚作品列
  html = replaceBlock(
    html,
    /<!-- WORKS:START -->[\s\S]*?<!-- WORKS:END -->/,
    renderWorks(entries),
    '页脚作品列',
  );

  // 3) 首屏下方的数字与文案
  html = html.replace(/(<b data-count-projects>)[\s\S]*?(<\/b>)/, (_, a, b) => `${a}${String(total).padStart(2, '0')}${b}`);
  html = html.replace(/(<b data-updated>)[\s\S]*?(<\/b>)/, (_, a, b) => `${a}${updatedMonth}${b}`);
  html = html.replace(/(<b data-count-kinds>)[\s\S]*?(<\/b>)/, (_, a, b) => `${a}${String(kindCount).padStart(2, '0')}${b}`);
  html = html.replace(
    /(<span data-works-title>)[\s\S]*?(<\/span>)/,
    (_, a, b) => `${a}${cn}个作品，${cnNumber(kindCount)}种平台，一份好奇心。${b}`,
  );
  html = html.replace(
    /(<p data-foot-lead>)[\s\S]*?(<\/p>)/,
    (_, a, b) => `${a}WEN 的个人作品官网。网页、应用、相册与一点水墨气息，${cn}件正在生长的小东西，都安静地收在这扇门后。${b}`,
  );

  // 4) SEO / 社交分享文案
  const titles = entries.map((e) => e.title).join('、');
  html = html.replace(
    /(<meta name="description" content=")[^"]*(")/,
    (_, a, b) => `${a}WEN 的个人作品官网「墨间」：${esc(titles)}。网页、应用与一点水墨气息，都收在一扇安静的门后。${b}`,
  );
  html = html.replace(
    /(<meta property="og:description" content=")[^"]*(")/,
    (_, a, b) => `${a}把想法，做成可以触摸的造物。WEN 的个人作品官网，${cn}件正在生长的数字作品。${b}`,
  );

  await writeFile(HTML_FILE, html, 'utf8');
  console.log(`[sync] ${total} 个作品（公开 ${entries.filter((e) => !e.private).length} / 私有 ${entries.filter((e) => e.private).length}），最近更新 ${updatedMonth}：${entries.map((e) => e.title).join('、')}`);
}

main().catch((error) => {
  console.error(`[sync] 失败：${error.message}`);
  process.exit(1);
});
