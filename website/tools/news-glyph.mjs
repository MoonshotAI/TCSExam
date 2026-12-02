import {linkArrow} from '../src/link-arrow.js';

const arrow = [ [[2,19],[5.5,15.5],[9,12],[12.5,8.5]], [[3.5,8.5],[12.5,8.5],[12.5,13],[12.5,17.5]] ];
const layer = (delay, art, x=0, y=0) => `<g class="glyph-detail" style="--lag:${delay}ms;--dx:${x}px;--dy:${y}px">${art}</g>`;
const path = (d,c) => `<path class="${c}" d="${d}"/>`;
const disc = (x,y,r=1.8,c='glyph-node') => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const block = (x,y,w,h,c) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="0.65"/>`;
const cells = (x,y,step=5,keep=()=>true) => Array.from({length:9},(_,i)=>[Math.floor(i/3),i%3]).filter(([r,c])=>keep(r,c)).map(([r,c])=>`M${x+c*step} ${y+r*step}h3.2v3.2h-3.2z`).join('');

const drawings = {
  'omega-2': () => ({
    arms: [[[5,3],[2,3],[2,23],[5,23]], [[49,3],[52,3],[52,23],[49,23]]],
    details: [
      layer(65,path('M18 3H21V23H18M35 3H32V23H35M24 10l5 5m0-5-5 5','glyph-wire')+path(cells(5,6)+cells(35,6),'glyph-paper')),
      layer(155,path(cells(5,6,5,r=>r===1),'glyph-ink')),
      layer(270,path(cells(35,6,5,(r,c)=>c===1),'glyph-ink')),
    ],
  }),
  'bin-packing-mirup': () => ({
    arms: [[[3,4],[3,22],[21,22],[21,4]], [[29,4],[29,22],[47,22],[47,4]]],
    details: [layer(95,block(5,15,14,5,'glyph-paper')+block(31,12,14,8,'glyph-paper'),0,-4),layer(190,block(5,7,14,6,'glyph-ink')+block(31,6,14,4,'glyph-ink'),0,-6)],
  }),
  'planar-l1-gnrs': () => ({
    arms: [[[3,20],[10,4],[23,17],[3,20]], [[32,20],[32,13],[46,13],[46,5]]],
    details: [layer(70,path('M30 5H53M30 13H53M30 20H53M32 3V23M39 3V23M46 3V23','glyph-grid')+path('M10 4L12 14L23 17M3 20L12 14','glyph-wire')),layer(165,[[3,20],[10,4],[23,17],[12,14],[32,20],[46,5]].map(([x,y])=>disc(x,y)).join(''))],
  }),
  'ryser-conjecture': () => ({
    arms: [[[4,5],[15,12],[26,19],[48,5]], [[4,5],[15,5],[26,5],[48,19]]],
    details: [layer(80,path('M4 19L26 5L48 5','glyph-wire')),layer(125,[4,26,48].flatMap(x=>[5,19].map(y=>disc(x,y,1.8,'glyph-neutral'))).join('')),layer(240,disc(4,5,3.1)+disc(26,5,3.1))],
  }),
  'aaronson-ambainis': () => ({
    arms: [[[4,22],[4,9],[23,9],[23,22]], [[13,16],[13,3],[32,3],[32,16]]],
    details: [layer(70,path('M4 22H23M13 16H32M4 9L13 3M23 9L32 3M23 22L32 16M4 22L13 16','glyph-wire')),layer(140,path('M4 22H23','glyph-edge')+disc(4,22,2,'glyph-neutral')),layer(230,disc(23,22,2.8),-19)],
  }),
  'permanent-vs-determinant': () => ({
    arms: [[[7,3],[3,3],[3,23],[7,23]], [[23,3],[27,3],[27,23],[23,23]]],
    details: [layer(75,path(cells(8,5,6),'glyph-paper')+path('M34 9h9m-4.5-4.5v9M34 19h9','glyph-wire')), ...[1,2,0].map((column,row)=>layer(125+75*row,path(cells(8,5,6,(r,c)=>r===row&&c===column),'glyph-ink')))],
  }),
  'log-rank-conjecture': () => ({
    arms: [[[3,13],[3,4],[23,4],[43,4]], [[43,4],[43,22],[3,22],[3,13]]],
    details: [layer(65,path('M13 4V22M23 4V22M33 4V22M3 10H43M3 16H43','glyph-grid')),layer(160,block(4,5,18,10,'glyph-tint')+path('M23 4V22M3 16H23M23 10H43','glyph-edge'))],
  }),
};

const round = n => Number(n.toFixed(3));
function segment(a,b) {
  const dx=b[0]-a[0], dy=b[1]-a[1];
  return {x:a[0],y:a[1],angle:Math.atan2(dy,dx)*180/Math.PI,scale:Math.hypot(dx,dy)/10};
}
const pose = ({x,y,angle,scale}) => `translate(${x}px,${y}px) rotate(${round(angle)}deg) scaleX(${round(scale)})`;
function arm(from,to) {
  return to.slice(1).map((next,i)=>{
    const start=segment(from[i],from[i+1]), end=segment(to[i],next);
    end.angle=start.angle+((end.angle-start.angle+540)%360)-180;
    return `<path class="glyph-stroke" d="M0 0h10" vector-effect="non-scaling-stroke" style="--from:${pose(start)};--to:${pose(end)}"/>`;
  }).join('');
}

export function newsGlyph(task) {
  if (!Object.hasOwn(drawings,task)) return linkArrow;
  const {arms,details}=drawings[task]();
  return `<svg class="news-glyph" data-glyph="${task}" viewBox="0 0 55 26" width="51" height="24" aria-hidden="true" focusable="false">${details.join('')}<g class="glyph-arms">${arms.map((points,i)=>arm(arrow[i],points)).join('')}</g></svg>`;
}
