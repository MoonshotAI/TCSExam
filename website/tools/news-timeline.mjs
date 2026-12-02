import {newsGlyph} from './news-glyph.mjs';
import {resolutionTrend, trendGeometry, renderTrendPlot, trendHeading} from './news-trend.mjs';

export const modelCredits = {
  openai: {mark: 'openai', label: 'OpenAI internal model'},
  researchClaude: {mark: 'claude', label: 'Anthropic research Claude'},
  psiAnthropic: {mark: 'claude', label: 'PSI · unreleased Anthropic model'},
  gemini4: {mark: 'gemini', label: 'Gemini 4 · Google Cogentic'},
};
const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const dateFormat = year => new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', ...(year && {year: 'numeric'}), timeZone: 'UTC'});

export function newsDays(history) {
  const eligible = history.filter(i => i.homepage && i.track === 'open' && ['proof','refutation','partial'].includes(i.kind));
  const groups = new Map();
  for (const item of eligible.sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))) {
    if (!groups.has(item.date)) groups.set(item.date, []);
    groups.get(item.date).push(item);
  }
  return [...groups];
}

const statusLabel = {proof:'Proved', refutation:'Refuted', partial:'Bound improved'};

function story({id, task, kind, preview}) {
  const href = `tasks/${escape(task)}/#news-${escape(id)}`;
  return `<li class="timeline-story"><h4><a class="timeline-link" href="${href}"><span>${escape(preview.label)}</span>${newsGlyph(task)}</a></h4>
    <p class="timeline-brief"><span class="story-status" data-kind="${kind}">${statusLabel[kind]}</span> · ${escape(preview.finding ?? preview.result)}</p></li>`;
}

export function renderNewsTimeline(history) {
  const days = newsDays(history);
  if (!days.length) return '<p>No updates yet.</p>';
  const chart = trendGeometry(resolutionTrend(days));
  const format = dateFormat(days[0][0].slice(0,4) !== days.at(-1)[0].slice(0,4));
  const choices = [], panels = [], selected = [], highlighted = [], dotReveal = [], dotStrokes = [], tabReveal = [], tabStrokes = [];
  for (const [date, items] of days) {
    const label = format.format(Date.parse(`${date}T00:00:00Z`));
    const time = `<time datetime="${date}">${label}</time>`;
    const input = `news-date-${date}`, panel = `news-day-${date}`, point = `.trend-point[data-report-date="${date}"]`;
    const dotDay = `.news-timeline:has(.timeline-window ${point}:is(:hover,:focus-visible)) #${panel}`;
    const tabDay = `.news-timeline:has(#${input}:checked) #${panel}`;
    choices.push(`<label class="timeline-tab" for="${input}"><input class="timeline-input sr-only" type="radio" name="news-report-date" id="${input}" aria-label="${label}" aria-controls="${panel}"${date === days.at(-1)[0] ? ' checked' : ''}/>${time}</label>`);
    panels.push(`<div class="timeline-day" id="${panel}" data-date="${date}"><h3 class="timeline-date">${time}</h3><ul class="timeline-stories">${items.map(story).join('')}</ul></div>`);
    selected.push(`.news-timeline:has(#${input}:checked) #${panel}`);
    highlighted.push(`.news-timeline:has(#${input}:checked) .timeline-picker ${point}`, `.news-timeline:has(#${panel} .timeline-story:hover) .timeline-window ${point}`);
    dotReveal.push(`${dotDay} .news-glyph`); dotStrokes.push(`${dotDay} .glyph-stroke`);
    tabReveal.push(`${tabDay} .news-glyph`); tabStrokes.push(`${tabDay} .glyph-stroke`);
  }
  const button = (step,label) => `<button type="button" data-step="${step}" aria-controls="news-columns" aria-label="${label}" title="${label}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false"><path d="${step<0?'M10 3 5 8l5 5':'m6 3 5 5-5 5'}"/></svg></button>`;
  return `<fieldset class="news-timeline" style="--days:${days.length}"><legend class="sr-only">Research updates by date</legend>
    ${trendHeading}
    <div class="timeline-picker" dir="rtl"><div class="timeline-choices" dir="ltr">${renderTrendPlot(chart,modelCredits,true)}${choices.join('')}</div></div>
    <div class="timeline-window" id="news-columns" dir="rtl" role="region" aria-label="Dated research updates"><div class="timeline-columns" dir="ltr">${renderTrendPlot(chart,modelCredits)}${panels.join('')}</div></div>
    <div class="timeline-nav" hidden>${button(-1,'Earlier dates')}${button(1,'Later dates')}</div>
    <style>${selected.join(',')}{--selected-news-day:block}${highlighted.join(',')}{--trend-halo:0 0 0 4px var(--trend-tint)}${dotReveal.join(',')}{--reveal:1;opacity:1}${dotStrokes.join(',')}{transform:var(--to)}@container news (width < 780px){${tabReveal.join(',')}{--reveal:1;opacity:1}${tabStrokes.join(',')}{transform:var(--to)}}</style>
  </fieldset>`;
}
