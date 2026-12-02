import entries from '../content/research-news.json' with {type: 'json'};
import {linkArrow} from '../src/link-arrow.js';
import {modelCredits, renderNewsTimeline} from './news-timeline.mjs';

const tracks = {construction: 'Construction', open: 'Open Conjectures'};
const kinds = {
  proof: ['open', 'External · Proof reported'], refutation: ['open', 'External · Refutation reported'],
  partial: ['open', 'External · Partial result'],
  'published-construction': ['construction', 'External · Published construction'],
  'published-bound': ['construction', 'External · Published bound'],
  'benchmark-special-case': ['open', 'TCSExam · Verified special case'],
  'benchmark-construction': ['construction', 'TCSExam · Verified construction'],
  'benchmark-bound': ['construction', 'TCSExam · Verified bound'],
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const fmt = new Intl.DateTimeFormat('en', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
const text = s => typeof s === 'string' && s.trim().length > 0;
const slug = s => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);

export function prepareResearchNews(tasks, items = entries) {
  const byTask = new Map(tasks.map(t => [t.id,t]));
  const seen = new Set();
  return items.map(item => {
    const {id,date,task,kind,title,summary,sources} = item;
    const t = byTask.get(task);
    const fail = why => { throw new Error(`News item ${id}: ${why}`); };
    if (!slug(id) || seen.has(id)) fail('duplicate or invalid ID');
    seen.add(id);
    if (!slug(task) || !t || !Object.hasOwn(tracks,t.track)) fail('unknown or ineligible task');
    if (!Object.hasOwn(kinds,kind) || kinds[kind][0] !== t.track) fail('classification does not match the task track');
    if (item.homepage !== undefined && typeof item.homepage !== 'boolean') fail('homepage must be a boolean');
    if (item.homepage && kind.startsWith('benchmark-')) fail('homepage news is reserved for external results');
    const time = Date.parse(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== date) fail('expected a real publication date (YYYY-MM-DD)');
    if (!text(title) || !text(summary) || !Array.isArray(sources) || !sources.length) fail('supply a headline, summary and primary source');
    for (const src of sources) {
      if (!text(src.label) || !text(src.url) || !URL.canParse(src.url)) fail('invalid source');
      const u = new URL(src.url);
      if (u.protocol !== 'https:' || u.username || u.password) fail('source must be an HTTPS URL without credentials');
    }
    if (item.figureCaption !== undefined && !text(item.figureCaption)) fail('expected a nonempty figure caption');
    if (item.homepage && (!text(item.preview?.label) || !text(item.preview?.result))) fail('supply a timeline title and short result');
    if (item.preview?.finding !== undefined && !text(item.preview.finding)) fail('supply a nonempty brief finding');
    if (item.homepage && (!Array.isArray(item.models) || !item.models.length || new Set(item.models).size!==item.models.length || !item.models.every(k=>Object.hasOwn(modelCredits,k)))) fail('supply distinct known model credits');
    return {...item, track:t.track};
  }).sort((a,b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

const stamp = date => fmt.format(new Date(`${date}T00:00:00Z`));

function taskRow({id,date,kind,title,summary,sources,track}) {
  const sourceLinks = sources.map(s => `<a href="${esc(s.url)}" rel="noopener noreferrer">${esc(s.label)} ${linkArrow}</a>`).join('');
  return `<li class="news-item" data-news-track="${esc(track)}" id="news-${esc(id)}">
    <div class="news-when"><time datetime="${date}">${stamp(date)}</time><span class="news-track" data-track="${track}">${tracks[track]}</span></div>
    <article><p class="news-kind">${kinds[kind][1]}</p><h3>${esc(title)}</h3><p class="news-summary">${esc(summary)}</p><div class="news-links">${sourceLinks}</div></article>
  </li>`;
}

export function renderNewsSection(history) {
  return `<section id="latest-news" class="section wrap news-section" aria-labelledby="latest-news-title">
    <div class="section-head news-head"><h2 id="latest-news-title">Latest News</h2></div>
    ${renderNewsTimeline(history)}
  </section>`;
}

export function renderTaskNews(items, taskId) {
  const matching = items.filter(item => item.task === taskId);
  if (!matching.length) return '';
  return `<section class="task-news" id="research-updates" aria-labelledby="task-news-title"><h2 id="task-news-title">Research updates</h2><ul class="news-list">${matching.map(taskRow).join('')}</ul><a class="news-index-link" href="./#latest-news">Latest updates ${linkArrow}</a></section>`;
}
