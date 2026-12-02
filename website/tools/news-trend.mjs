const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const stamp = new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'});
const round = n => Number(n.toFixed(5));

export function resolutionTrend(days) {
  const resolved = new Set();
  return days.map(([date, items]) => {
    for (const item of items) {
      if (item.kind === 'proof' || item.kind === 'refutation') resolved.add(item.task);
    }
    return {date, items, total:resolved.size,
      partialOnly:items.length>0 && items.every(i => i.kind === 'partial'),
      models:[...new Set(items.flatMap(i => i.models))]};
  });
}

export function trendGeometry(series) {
  if (!series.length) return null;
  const peak = series.reduce((max, p) => Math.max(max, p.total), 1);
  const rough = Math.max(1, peak/3), magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1,2,5,10].find(n => n*magnitude >= rough) * magnitude;
  const ceiling = Math.ceil(peak/step)*step, y = n => round(100*(1-n/ceiling));
  const ticks = Array.from({length:ceiling/step+1}, (_,i) => ({value:i*step, y:y(i*step)}));
  const points = series.map((p,i) => ({...p, x:100*i+50, y:y(p.total)}));
  const path = points.map(({x,y},i) => {
    if (!i) return points.length>1 && y<100 ? `M${x} 100 V${y}` : `M${x} ${y}`;
    return `H${x}${points[i-1].y===y?'':`V${y}`}`;
  }).join(' ');
  return {ticks, points, width:points.length*100, path};
}

export const trendHeading = '<p id="news-trend-title">Open Conjectures with a reported proof or refutation to date</p>';

function marker(p, width, credits, mobile) {
  const date = stamp.format(Date.parse(`${p.date}T00:00:00Z`));
  const note = p.partialOnly ? (p.items.length===1?'Partial result':'Partial results') : '';
  const description = `${date}: ${p.total} resolved to date. ${note ? note+'. ' : ''}${p.items.map(i=>i.preview.label).join('; ')}.`;
  const marks = [...new Set(p.models.map(k=>credits[k].mark))];
  const logos = marks.slice(0,2).map(mark=>`<img src="./brand/models/${mark}.svg" width="15" height="15" alt=""/>`).join('');
  const attrs = `class="trend-point" data-report-date="${p.date}" data-count="${p.total}"${note?' data-partial-only':''} style="--x:${round(100*p.x/width)}%;--y:${p.y}%" title="${escape(description)}"`;
  const badge = `<span class="trend-badge" aria-hidden="true"><strong>${p.total}</strong>${logos}</span><span class="trend-node" aria-hidden="true"></span>${note?`<span class="trend-note" aria-hidden="true">${note}</span>`:''}`;
  if (mobile) return `<label ${attrs} for="news-date-${p.date}" aria-hidden="true">${badge}</label>`;
  return `<a ${attrs} href="#news-day-${p.date}" aria-controls="news-day-${p.date}" aria-label="${escape(description+' View updates. ' + p.models.map(k=>credits[k].label).join('; '))}">${badge}</a>`;
}

export function renderTrendPlot({ticks, points, width, path}, credits, mobile=false) {
  const guides = ticks.map(t=>`<span class="trend-tick" style="--y:${t.y}%"><span>${t.value}</span></span>`).join('');
  const line = points.length>1 ? `<svg class="trend-drawing" viewBox="0 0 ${width} 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="trend-line" d="${path}" vector-effect="non-scaling-stroke"/></svg>` : '';
  const summary = mobile ? ` role="img" aria-label="${escape('Cumulative resolutions. '+points.map(p=>`${stamp.format(Date.parse(`${p.date}T00:00:00Z`))}: ${p.total}${p.partialOnly?', partial result':''}`).join('; '))}"` : '';
  return `<div class="trend-plot" role="group" aria-labelledby="news-trend-title"><div class="trend-area"${summary}><div class="trend-guides" aria-hidden="true">${guides}</div>${line}${points.map(p=>marker(p,width,credits,mobile)).join('')}</div></div>`;
}
