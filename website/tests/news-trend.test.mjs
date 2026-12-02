import test from 'node:test';
import assert from 'node:assert/strict';
import catalogue from '../public/data/catalogue.json' with {type:'json'};
import {prepareResearchNews, renderNewsSection} from '../tools/research-news.mjs';
import {newsDays} from '../tools/news-timeline.mjs';
import {resolutionTrend, trendGeometry} from '../tools/news-trend.mjs';

const history = prepareResearchNews(catalogue.tasks), trend = records => resolutionTrend(newsDays(records));
const series = trend(history), cumulative = trendGeometry(series);

test('the cumulative curve counts six distinct conjectures; log-rank stays visible as a partial result', () => {
  assert.deepEqual(series.map(p=>p.total), [3,4,6,6]);
  assert.deepEqual(series.map(p=>p.partialOnly), [false,false,false,true]);
  assert.deepEqual(series.map(p=>p.models), [['openai'],['psiAnthropic'],['openai','researchClaude'],['gemini4']]);
});
test('same-day and later reports on an already resolved problem never increase the count', () => {
  const proto=history.find(i=>i.kind==='proof');
  const r=(day,id,kind,task)=>({...proto,date:`2026-10-0${day}`,id,task,kind});
  const data=[r(1,'a','partial','first'),r(2,'b','refutation','first'),r(2,'c','proof','first'),r(2,'d','partial','other'),r(3,'e','proof','first'),r(4,'f','proof','other'),{...r(4,'g','proof','internal'),homepage:false}];
  assert.deepEqual(trend(data.toReversed()).map(p=>[p.total,p.partialOnly]),[[0,true],[1,false],[1,false],[2,false]]);
});
test('the cumulative curve steps up only on new resolutions, in report-date order', () => {
  assert.deepEqual(cumulative.points.map(p=>p.x),[50,150,250,350]);
  assert.deepEqual(cumulative.ticks.map(t=>t.value),[0,2,4,6]);
  const tokens = path => path.match(/[MLHV]|-?\d+(?:\.\d+)?/g);
  assert.deepEqual(tokens(cumulative.path), tokens('M50 100 V50 H150 V33.33333 H250 V0 H350'));
  assert.ok(cumulative.points.every((p,i,points)=>p.y>=0&&p.y<=100&&(!i||p.y<=points[i-1].y)));
});
test('empty, one-date and all-partial histories do not invent data or divide by zero', () => {
  assert.equal(trendGeometry([]),null);
  const entry=history.find(r=>r.kind==='partial');
  const g=trendGeometry(trend([entry]));assert.equal(g.path,'M50 100');assert.deepEqual(g.ticks.map(t=>t.value),[0,1]);
  const partial=trendGeometry(trend([entry,{...entry,date:'2026-11-26',id:'more-progress'}]));
  assert.equal(partial.path,'M50 100 H150');
  assert.doesNotMatch(renderNewsSection([entry]),/<path class="trend-line"/);
  assert.doesNotMatch(renderNewsSection([]),/trend-plot/);
});
test('desktop and mobile render a cumulative line with aligned dates and compact static news links', () => {
  const html=renderNewsSection(history);
  assert.match(html,/<p id="news-trend-title">Open Conjectures with a reported proof or refutation to date<\/p>/);
  assert.doesNotMatch(html,/trend-switch|news-trend-metric|data-metric=|By date|Counting method|newly resolved|card-fold|data-card-open|card-toggle/);
  assert.equal((html.match(/class="trend-drawing"/g)||[]).length,2);
  assert.deepEqual([...html.matchAll(/class="trend-line" d="([^"]+)"/g)].map(m=>m[1]),[cumulative.path,cumulative.path]);
  assert.equal((html.match(/class="timeline-story"/g)||[]).length,7);
  for(const p of series){
    assert.ok(html.includes(`href="#news-day-${p.date}" aria-controls="news-day-${p.date}"`));
    assert.ok(html.includes(`for="news-date-${p.date}" aria-hidden="true"`));
    const dotDay=`.news-timeline:has(.timeline-window .trend-point[data-report-date="${p.date}"]:is(:hover,:focus-visible)) #news-day-${p.date}`;
    assert.ok(html.includes(`${dotDay} .news-glyph`));assert.ok(html.includes(`${dotDay} .glyph-stroke`));
    assert.ok(html.includes(`.news-timeline:has(#news-date-${p.date}:checked) #news-day-${p.date} .news-glyph`));
  }
  assert.equal((html.match(/data-report-date="2026-11-25" data-count="6" data-partial-only/g)||[]).length,2);
  assert.doesNotMatch(html,/data-report-date="2026-11-25" data-count="0"|src="[^"\s]*\/anthropic\.svg"/);
});
