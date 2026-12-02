import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import catalogue from '../public/data/catalogue.json' with {type:'json'};
import {prepareResearchNews,renderNewsSection,renderTaskNews} from '../tools/research-news.mjs';
import {newsDays,modelCredits} from '../tools/news-timeline.mjs';

const items=prepareResearchNews(catalogue.tasks), days=newsDays(items), html=renderNewsSection(items);
const dates=['2026-10-06','2026-11-06','2026-11-24','2026-11-25'];
const tasks=['bin-packing-mirup','planar-l1-gnrs','ryser-conjecture','aaronson-ambainis','omega-2','permanent-vs-determinant','log-rank-conjecture'];

test('only the seven selected reports appear, grouped in publication order without mutating the history',()=>{
 const initial=items.map(i=>i.id);
 assert.deepEqual(days.map(([date])=>date),dates);
 assert.deepEqual(days.map(([,entries])=>entries.length),[3,1,2,1]);
 assert.deepEqual(days.flatMap(([,entries])=>entries.map(i=>i.task)),tasks);
 assert.deepEqual(newsDays(items.toReversed()),days);
 assert.deepEqual(items.map(i=>i.id),initial);
 assert.deepEqual(newsDays([{...items[0],homepage:false},{...items[0],track:'construction'}]),[]);
});
test('a stand-alone heading precedes the date groups; each dated result links to the full report exactly once',()=>{
 assert.match(html,/<h2 id="latest-news-title">Latest News<\/h2><\/div>\s*<fieldset class="news-timeline"/);
 assert.doesNotMatch(html,/<details|<summary|news-unit|solve-bubble|solve-dot|data-added|data-solution-chart|card-fold|data-card-open|card-toggle/);
 assert.deepEqual([...html.matchAll(/class="timeline-link" href="tasks\/([^/]+)\/#news-([^"]+)"/g)].map(m=>m.slice(1)),days.flatMap(([,entries])=>entries.map(i=>[i.task,i.id])));
 const rows=[...html.matchAll(/<li class="timeline-story">([\s\S]*?)<\/li>/g)].map(m=>m[1]);
 days.flatMap(([,entries])=>entries).forEach((i,index)=>{
  assert.ok(rows[index].includes(i.preview.label));assert.ok(rows[index].includes(i.preview.finding));
  assert.doesNotMatch(rows[index],/<img/);
 });
 const briefs=rows.map(r=>r.match(/<p class="timeline-brief">([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g,''));
 assert.equal(briefs[4],'Refuted · ω = 9/4 over every field');assert.equal(briefs[5],'Proved · superpolynomial circuits');assert.equal(briefs[6],'Bound improved · r^(1/2 − ε) bound');
 assert.doesNotMatch(html,/Astra|Opus|0 resolved|Expand|Collapse/);
});
test('each headline has a distinct decorative fold-out; new tasks retain the standard link arrow',()=>{
 const icons=[...html.matchAll(/<svg class="news-glyph" data-glyph="([^"]+)"[^>]*aria-hidden="true"[^>]*>([\s\S]*?)<\/svg>/g)];
 assert.deepEqual(icons.map(m=>m[1]),tasks);
 const arms = icons.map(m=>[...m[2].matchAll(/class="glyph-stroke"[^>]*style="--from:([^;]+);--to:([^"]+)"/g)].map(s=>s.slice(1)));
 assert.ok(arms.every(a=>a.length===6&&a.every(([start,end])=>start!==end)));
 assert.equal(new Set(arms.map(a=>a.map(s=>s[0]).join('|'))).size,1);
 assert.equal(new Set(arms.map(a=>a.map(s=>s[1]).join('|'))).size,tasks.length);
 const future=renderNewsSection([{...items[0],task:'another-task'}]);assert.match(future,/class="link-arrow"/);assert.doesNotMatch(future,/class="news-glyph"/);
});
test('native date controls link to one panel each and only the latest is selected, including a lone partial report',()=>{
 const radios=[...html.matchAll(/<input[^>]+type="radio"[^>]+name="news-report-date"[^>]+>/g)].map(m=>m[0]);
 assert.equal(radios.length,4);
 dates.forEach((date,j)=>{
  assert.ok(radios[j].includes(`id="news-date-${date}"`));assert.ok(radios[j].includes(`aria-controls="news-day-${date}"`));
  assert.ok(html.includes(`for="news-date-${date}"`));assert.ok(html.includes(`id="news-day-${date}"`));
  assert.equal(/\schecked\b/.test(radios[j]),j===dates.length-1);
 });
 assert.match(renderNewsSection([items[0]]),/aria-controls="news-day-2026-11-25" checked/);
 const differentYear={...items[0],id:'other-year',date:'2027-11-25'};const years=renderNewsSection([differentYear,items[0]]);
 assert.match(years,/>Nov 25, 2026</);assert.match(years,/>Nov 25, 2027</);
 assert.doesNotMatch(renderNewsSection([]),/<fieldset|type="radio"/);
});
test('many dates still render separate date and story tracks, a single selected date, and unique links',()=>{
 const sample=Array.from({length:8},(_,i)=>({...items[0],date:`2026-10-0${i+1}`,id:`sample-${i}`}));
 sample.push({...sample[3],task:'omega-2',id:'another-report'});
 const news=renderNewsSection(sample.toReversed());
 const picker=news.match(/class="timeline-picker"[\s\S]*?(?=<div class="timeline-window")/)[0];
 const columns=news.match(/class="timeline-window"[\s\S]*?(?=<div class="timeline-nav")/)[0];
 assert.match(news,/--days:8/); assert.match(picker,/dir="rtl".*?dir="ltr"/);
 assert.equal((picker.match(/class="timeline-tab"/g)||[]).length,8);
 assert.doesNotMatch(picker,/class="timeline-story"/);assert.doesNotMatch(columns,/class="timeline-tab"/);
 assert.equal((columns.match(/class="timeline-day"/g)||[]).length,8);assert.equal((columns.match(/class="timeline-story"/g)||[]).length,9);
 assert.equal((picker.match(/ checked/g)||[]).length,1);assert.match(picker,/aria-controls="news-day-2026-10-08" checked/);
 for(const [date] of newsDays(sample))assert.ok(news.includes(`.news-timeline:has(#news-date-${date}:checked) #news-day-${date}`));
});
test('Anthropic dates use the orange mark on chart points; full attributions stay on task pages',()=>{
 const orange='src="./brand/models/claude.svg"';
 const nov6=html.match(/data-report-date="2026-11-06"[^>]*>[\s\S]*?<\/[al]/g);
 assert.ok(nov6.length>=2 && nov6.every(x=>x.includes(orange)));
 const psiTask=renderTaskNews(items,'aaronson-ambainis'), permTask=renderTaskNews(items,'permanent-vs-determinant');
 assert.match(psiTask,/Anthropic model/);assert.match(permTask,/Anthropic and OpenAI/);
 assert.doesNotMatch(html,/src="[^"\s]*\/anthropic\.svg"/);
});
test('the model marks are local assets with the recorded source hashes',()=>{
 const url=new URL('../public/brand/models/',import.meta.url), sources=JSON.parse(readFileSync(new URL('sources.json',url))).sources;
 for(const {mark} of Object.values(modelCredits))assert.equal(createHash('sha256').update(readFileSync(new URL(mark+'.svg',url))).digest('hex'),sources[mark].sha256);
});
test('task pages retain full reports, original sources, classifications and stable task anchors',()=>{
 assert.deepEqual(items.map(i=>i.date),items.map(i=>i.date).sort().reverse());
 for(const i of items){const task=renderTaskNews(items,i.task);assert.ok(task.includes(`id="news-${i.id}"`));assert.ok(task.includes(i.title));for(const s of i.sources)assert.ok(task.includes(s.url.replaceAll('&','&amp;')));assert.match(task,/>Latest updates /);}
 assert.equal(renderTaskNews(items,'dijkstra-universal'),'');assert.match(renderTaskNews(items,'alon-jaeger-tarsi'),/TCSExam · Verified special case/);assert.doesNotMatch(html,/ajt-dimension-nine/);
});
test('validation rejects ambiguous data and unknown credits; the title and result are escaped',()=>{
 const i=items[0];for(const f of [{task:'nonexistent'},{task:'dijkstra-universal'},{kind:'benchmark-construction'},{kind:'unknown'},{id:'../x'},{date:'2026-02-30'},{date:'yesterday'},{sources:[]},{sources:[{label:'Paper',url:'javascript:void(0)'}]},{sources:[{label:'Paper',url:'https://user@arxiv.org/'}]},{homepage:'true'},{preview:{}},{figureCaption:''},{models:[]},{models:['astra']},{models:['openai','openai']}])assert.throws(()=>prepareResearchNews(catalogue.tasks,[{...i,...f}]));assert.throws(()=>prepareResearchNews(catalogue.tasks,[i,i]));
 const x=prepareResearchNews(catalogue.tasks,[{...i,title:'A < B',preview:{label:'A & B',result:'<em>x</em>'}}]);assert.match(renderTaskNews(x,i.task),/A &lt; B/);assert.match(renderNewsSection(x),/A &amp; B/);assert.match(renderNewsSection(x),/&lt;em&gt;x&lt;\/em&gt;/);
});
