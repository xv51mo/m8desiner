import {modes,normalizeVisual,loadFonts as previousFonts,render as classic,pickLayout} from './watad-render-v3.js';
import {palette} from './watad-render-v2.js';
import {captionAt,subjectOf} from './watad-editorial-v2.js';
import {shotFor,directLayout,drawShot} from './watad-director-v5.js';
export {modes,normalizeVisual};
export function pickDirectedLayout(scene,i,seed,preferred='auto'){return directLayout(scene,i,preferred,seed);}
export {pickDirectedLayout as pickLayout};
export const layouts=[['auto','إخراج إبداعي متنوع'],['kinetic','Kinetic · تايبوغرافي متحرك'],['collage','Documentary · كولاج فوتوغرافي'],['editorial','Editorial · مجلة صحفية'],['split','Contrast · مقارنة بصرية'],['dashboard','Data Story · مخطط مفاهيمي'],['poster','Impact · ملصق إعلاني'],['minimal','Studio · سينمائي هادئ'],['classic','Watad · الكلاسيكي']];
const iconNames={oil:'factory',energy:'zap',security:'shield-check',code:'code-xml',research:'book-open',media:'clapperboard',data:'chart-no-axes-combined',chat:'message-circle',chip:'cpu',device:'smartphone',editorial:'globe'};
const iconCache=new Map();let libsPromise=null,gsap=null,d3=null;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>1-(1-clamp(x))**3;
function easing(name,x){return gsap?gsap.parseEase(name)(clamp(x)):smooth(x);}
async function getIcon(name){
 if(iconCache.has(name))return;
 const url='https://cdn.jsdelivr.net/npm/lucide-static@0.468.0/icons/'+name+'.svg';
 const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Lucide '+name+' '+r.status);
 const source=await r.text();if(!source.includes('<svg'))throw Error('Invalid SVG');
 for(const color of ['#00C2A8','#F4A261','#F5F7FA','#0F1419']){
  const svg=source.replace(/currentColor/g,color).replace(/width="24"/,'width="256"').replace(/height="24"/,'height="256"');
  const blob=new Blob([svg],{type:'image/svg+xml'}),u=URL.createObjectURL(blob);
  try{const image=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=u;});iconCache.set(name+color,image);}finally{URL.revokeObjectURL(u);}
 }iconCache.set(name,true);
}
export function libraryStatus(){return {gsap:!!gsap,d3:!!d3,lucide:[...Object.values(iconNames)].filter(n=>iconCache.get(n)).length,total:Object.keys(iconNames).length};}
export async function loadFonts(){
 await previousFonts();
 if(!libsPromise)libsPromise=(async()=>{
  await Promise.allSettled([
   import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/+esm').then(m=>{gsap=m.gsap||m.default; if(!gsap?.parseEase)gsap=null;}),
   import('https://cdn.jsdelivr.net/npm/d3-shape@3.2.0/+esm').then(m=>{if(m.line&&m.curveBasis)d3=m;}),
   ...Object.values(iconNames).map(getIcon)
  ]);return libraryStatus();
 })();
 return await libsPromise;
}
const fontSets={kinetic:'Cairo',collage:'Changa',editorial:'IBM Plex Sans Arabic',split:'Tajawal',dashboard:'Noto Kufi Arabic',poster:'Almarai',minimal:'Tajawal'};
export function render(ctx,canvas,scene,index,count,t,duration,opts={}){
 let layout=opts.exactLayout?pickLayout(scene,index,opts.seed,opts.layout):directLayout(scene,index,opts.layout,opts.seed);
 if(!opts.exactLayout&&layout==='dashboard'&&(!opts.visual?.items||opts.visual.items.length<2))layout='kinetic';
 if(!opts.exactLayout&&layout==='split'&&!/مقارن|الفرق|مقابل|قبل|بعد|versus|compare/i.test((scene.h||'')+' '+(scene.n||'')))layout='minimal';
 if(layout==='classic')return classic(ctx,canvas,scene,index,count,t,duration,opts);
 const v=opts.visual||normalizeVisual(scene,index,count,opts.category),P={...palette},fmt=opts.format||'reel',C=fmt==='carousel'?900:1280;
 const still=!!opts.still,u=still?1:clamp(t/Math.max(.01,duration)),e=still?1:easing('power3.out',t*2.8*(opts.tempo||1)),pop=still?1:easing('back.out(1.2)',t*2.5),f=fontSets[layout]||'Cairo';
 const top=fmt==='reel'?180:fmt==='carousel'?38:70,bottom=fmt==='reel'?1080:fmt==='carousel'?860:1205,H=bottom-top,Y=x=>top+H*x;
 const A='#00C2A8',B='#F4A261',W='#F5F7FA',G='#0F1419',cream='#F1EDE5',ink='#172028';
 const shot=shotFor(scene,index);const title=scene.h||'وتد تك',subject=v.subject||subjectOf(scene),iconName=iconNames[subject]||'globe',items=v.items?.length?v.items:[v.k||title],active=Math.min(items.length-1,Math.floor(u*items.length));
 const light=layout==='editorial',fg=light?ink:W,muted=light?'#475569':'#A7B4BE';
 ctx.save();ctx.setTransform(canvas.width/720,0,0,canvas.height/C,0,0);
 function rect(x,y,w,h,c){if(w<=0||h<=0)return;ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
 function round(x,y,w,h,r,c,stroke){if(w<=0||h<=0)return;ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(c){ctx.fillStyle=c;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}}
 function line(x,y,x2,y2,c,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
 function txt(s,x,y,size,c=fg,font=f,weight=700,align='right',dir='rtl',max=600){ctx.font=weight+' '+size+'px "'+font+'","Noto Sans Arabic",sans-serif';ctx.textAlign=align;ctx.direction=dir;ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(String(s||''),x,y,max);}
 function para(s,x,y,w,size,min,n,c=fg,font=f,align='right',weight=700,dir='rtl'){
  let rows=[],z=size;const tokens=String(s||'').trim().split(/\s+/).filter(Boolean);
  for(;z>=min;z-=2){rows=[];let r='';ctx.font=weight+' '+z+'px "'+font+'","Noto Sans Arabic",sans-serif';for(const word of tokens){const next=(r+' '+word).trim();if(r&&ctx.measureText(next).width>w){rows.push(r);r=word;}else r=next;}if(r)rows.push(r);if(rows.length<=n)break;}
  z=Math.max(z,min);if(rows.length>n){rows=rows.slice(0,n);rows[n-1]+='…';}
  rows.forEach((r,i)=>txt(r,x,y+(i-(rows.length-1)/2)*z*1.18,z,c,font,weight,align,dir,w));
 }
 function poly(points,c){ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=c;ctx.fill();}
 function icon(x,y,size,c=A){const im=iconCache.get(iconName+c);if(im){ctx.drawImage(im,x-size/2,y-size/2,size,size);return;} // visibly labelled fallback, not a fake Lucide asset
 ctx.beginPath();ctx.arc(x,y,size*.36,0,Math.PI*2);ctx.strokeStyle=c;ctx.lineWidth=3;ctx.stroke();txt(subject.toUpperCase(),x,y,Math.min(20,size*.18),c,'Inter',700,'center','ltr',size*.67);}
 function img(x,y,w,h,alpha=1){if(!opts.image?.width||!opts.image?.height)return false;const im=opts.image,scale=Math.max(w/im.width,h/im.height)*(1+.08*u);ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(im,x+w/2-im.width*scale/2,y+h/2-im.height*scale/2,im.width*scale,im.height*scale);ctx.restore();return true;}
 function shape(x,y,w,h,c=A){ctx.save();ctx.translate(x,y);const points=Array.from({length:7},(_,i)=>[w*i/6,h*(.5+.19*Math.sin(i*.9+u*3))]);ctx.beginPath();if(d3)d3.line().curve(d3.curveBasis).context(ctx)(points);else points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=c;ctx.lineWidth=4;ctx.stroke();ctx.restore();}
 function brand(){poly([[46,Y(.015)],[31,Y(.043)],[46,Y(.052)]],A);poly([[46,Y(.015)],[61,Y(.043)],[46,Y(.052)]],B);txt('@watad.tech',73,Y(.035),20,fg,'Inter',700,'left','ltr',210);}
 function focal(x,y,size,c=A){ctx.save();ctx.translate(x,y);ctx.rotate(still?0:.06*Math.sin(u*6.28));const g=ctx.createRadialGradient(0,0,0,0,0,size*.65);g.addColorStop(0,c===B?'#634326':'#20524D');g.addColorStop(1,G);ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,size*.65,0,Math.PI*2);ctx.fill();icon(0,0,size*.72*(.92+.08*pop),c);ctx.restore();}
 const simplify=x=>String(x||'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const titleKey=simplify(title),key=simplify(v.takeaway),narr=simplify(scene.n);
 const overlap=(a,b)=>{const x=new Set(a.split(' ').filter(Boolean)),y=new Set(b.split(' ').filter(Boolean));return x.size&&y.size?[...x].filter(w=>y.has(w)).length/Math.min(x.size,y.size):0;};
 const useful=!!key&&key!==titleKey&&overlap(key,titleKey)<.85&&(!narr||!narr.includes(key));
 function takeaway(x,y,w,c=fg){if(useful)para(v.takeaway,x,y,w,30,21,2,c,'IBM Plex Sans Arabic','right',600);}
 rect(0,0,720,C,light?cream:G);
 if(layout==='minimal'||layout==='kinetic'||layout==='collage'){const g=ctx.createLinearGradient(0,0,720,C);g.addColorStop(0,'#14262E');g.addColorStop(.55,G);g.addColorStop(1,'#2C211B');rect(0,0,720,C,g);}
 brand();
 if(layout==='kinetic'){
  // Typography is the dominant image; no repeating boxed layout.
  const parts=title.split(/\s+/),lead=parts.slice(0,2).join(' '),rest=parts.slice(2).join(' ');
  
  ctx.save();ctx.translate(0,34*(1-e));para(lead,675,Y(.26),630,97,40,2,A,f,'right',800);if(rest)para(rest,675,Y(.40),630,68,30,2,W,f,'right',800);ctx.restore();
  if(opts.image){img(33,Y(.47),654,H*(useful?.27:.32));}else if(shot.kind!=='abstract'){drawShot(ctx,33,Y(.47),654,H*(useful?.27:.32),shot,u);}else{const phrase=captionAt(scene.n,t,duration,42);if(phrase&&simplify(phrase)!==titleKey)para(phrase,675,Y(.61),620,42,24,3,W,f);}
  takeaway(675,Y(.76),630);
 }else if(layout==='collage'){
  const py=Y(.12),ph=H*.48;ctx.save();ctx.translate(360,py+ph/2);ctx.rotate(-.025+.035*(1-e));rect(-318,-ph/2+16,636,ph,B);ctx.restore();
  if(!img(42,py,636,ph)){if(shot.kind!=='abstract')drawShot(ctx,42,py,636,ph,shot,u);else{rect(42,py,636,ph,'#20343A');para(title,360,py+ph*.46,560,66,30,3,W,f,'center',800);}}
  if(opts.image||shot.kind!=='abstract'){rect(44,Y(.51),632,H*.17,G);rect(44,Y(.51),5,H*.17,A);para(title,659,Y(.595),584,54,26,3,W,f);}
  takeaway(670,Y(.74),610);
 }else if(layout==='editorial'){
  
  para(title,676,Y(.23),630,64,32,3,ink,f);line(31,Y(.33),689,Y(.33),ink,2);
  if(!img(31,Y(.35),658,H*(useful?.30:.42))){if(shot.kind!=='abstract')drawShot(ctx,31,Y(.35),658,H*(useful?.30:.42),shot,u);else para(captionAt(scene.n,t,duration,55),670,Y(.54),630,42,24,4,ink,f);}
  takeaway(672,Y(.76),626,ink);
 }else if(layout==='split'){
  const x=360+(still?0:22*Math.sin(u*6.28));
  rect(31,Y(.11),658,H*.59,'#152D31');rect(x,Y(.11),689-x,H*.59,'#352C27');
  if(items.length>1){para(items[0],x-23,Y(.44),x-75,46,24,4,A,f);para(items[1],671,Y(.44),649-x,46,24,4,B,f);}
  else{para(title,x-23,Y(.42),x-75,48,23,4,A,f);if(!img(x+12,Y(.26),664-x,H*.28))drawShot(ctx,x+12,Y(.26),664-x,H*.28,shot,u);}
  rect(31,Y(.11),658,H*.13,G);para(title,673,Y(.175),620,37,23,2,W,f);
  line(x,Y(.24),x,Y(.70),W,2);takeaway(673,Y(.75),630);
 }else if(layout==='dashboard'){
  para(title,677,Y(.20),630,60,30,3,W,f);
  // D3 curves connect named concepts, never invent quantitative statistics.
  const nodes=items.map((word,i)=>({word,x:items.length===1?360:110+500*i/(items.length-1),y:Y(.56)}));
  if(!img(225,Y(.31),270,H*.15)&&shot.kind!=='abstract')drawShot(ctx,225,Y(.31),270,H*.15,shot,u);
  for(let i=0;i<nodes.length;i++){const n=nodes[i],pts=[[360,Y(.45)],[(360+n.x)/2,Y(.48)], [n.x,Y(.51)]];ctx.beginPath();if(d3)d3.line().curve(d3.curveBasis).context(ctx)(pts);else pts.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=i===active?4:2;ctx.strokeStyle=i===active?B:A;ctx.stroke();round(n.x-93,n.y-32,186,66,9,'#24343C',i===active?B:A);para(n.word,n.x,n.y,164,26,16,2,W,'IBM Plex Sans Arabic','center');}
  takeaway(674,Y(.745),630);
 }else if(layout==='poster'){
  poly([[0,Y(.11)],[720,Y(.11)],[720,Y(.50)],[0,Y(.63)]],A);
  poly([[0,Y(.55)],[720,Y(.43)],[720,Y(.52)],[0,Y(.66)]],B);
  ctx.save();ctx.translate(0,24*(1-e));para(title,360,Y(.30),650,85,36,4,G,f,'center',800);ctx.restore();
  if(opts.image)img(465,Y(.51),215,H*.18);else drawShot(ctx,465,Y(.51),215,H*.18,shot,u);
  if(simplify(items[active])!==titleKey)para(items[active],450,Y(.68),402,34,20,2,W,f);takeaway(675,Y(.75),630);
 }else{
  // Cinematic crop / large negative space and a restrained headline.
  if(!img(0,Y(.11),720,H*.54)&&shot.kind!=='abstract')drawShot(ctx,0,Y(.11),720,H*.54,shot,u);
  const g=ctx.createLinearGradient(0,Y(.35),0,Y(.72));g.addColorStop(0,'rgba(15,20,25,0)');g.addColorStop(1,G);rect(0,Y(.35),720,H*.37,g);
  para(title,675,Y(opts.image||shot.kind!=='abstract'?.57:.42),640,70,34,3,W,f);takeaway(675,Y(.75),630);
 }
 // Readable lower-thirds, visually distinct from the main composition.
 const ar=still?String(scene.n||''):captionAt(scene.n,t,duration,53),en=still?String(v.en||''):captionAt(v.en,t,duration,85);
 const strip=light?'#DADFDA':'#10191F';if(ar||en){round(30,Y(.81),660,H*.15,12,strip);}
 para(ar,675,Y(en?.845:.88),625,32,20,en?2:3,fg,'Noto Sans Arabic','right',700);
 if(en)para(en,48,Y(.92),615,23,15,2,muted,'Inter','left',500,'ltr');
 if(opts.source)para(opts.source,687,Y(.98),640,16,12,2,muted,'Noto Sans Arabic');
 if(!still&&index>0&&t<.20){const q=easing('power3.out',t/.2);rect(0,top,720*(1-q),H,A);}
 ctx.restore();
}
