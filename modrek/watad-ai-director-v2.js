// Watad: AI-generated declarative scene graphs, never executable model code.
const kinds=new Set(['rect','circle','ellipse','line','arrow','pipe','polygon','label','gear','wheel','tank','person','building','tree','cloud','drop','sun']);
const motions=new Set(['none','appear','slide','spin','pulse','flow','rise','fall']);
const colors={yellow:'#F4B548',teal:'#159B90',blue:'#69B3C4',red:'#BE6654',gray:'#718B97',dark:'#354B54',cream:'#FFF5DD',green:'#7DA27A',brown:'#A97C5E',white:'#FFFDF2'};
const backgrounds={workshop:['#b8d0d2','#e8d8b7','#a9a99b'],outdoor:['#b6dfe2','#f6ebcc','#d3b488'],cutaway:['#e5d4b8','#edc89b','#ac7f5b'],lab:['#bddbe1','#e4f0e7','#a4bdbe'],space:['#25374d','#465e75','#52647d'],studio:['#b9d8da','#f2e8d3','#b4b9a9']};
const num=(v,d,min,max)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):d;
const esc=(v,n)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n);
export function parseSceneJSON(raw){
 if(typeof raw==='object'&&raw!==null)return raw;
 const text=String(raw).trim();
 try{return JSON.parse(text);}catch{}
 // Extract a complete object while respecting quoted strings, escaped quotes and nested braces.
 for(let start=0;start<text.length;start++){if(text[start]!=='{')continue;let level=0,quoted=false,escaped=false;
  for(let j=start;j<text.length;j++){const ch=text[j];if(quoted){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')quoted=false;continue;}if(ch==='"'){quoted=true;continue;}if(ch==='{')level++;else if(ch==='}'&&--level===0){try{return JSON.parse(text.slice(start,j+1));}catch{break;}}}
 }
 throw Error('النموذج لم ينتج JSON مكتملًا.');
}
function parse(raw){return parseSceneJSON(raw);}
export function normalizeStory(raw){const a=parse(raw).scenes;if(!Array.isArray(a)||a.length<2||a.length>5)throw Error('السيناريو يحتاج 2–5 مشاهد.');return a.map((s,i)=>{const title=esc(s.title,55),text=esc(s.text,250),visual=esc(s.visual,180);if(!title||!text||!visual)throw Error('بيانات المشهد '+(i+1)+' ناقصة.');return {title,text,visual,mode:i};});}
export function normalizeGraph(raw){const d=parse(raw);if(!Array.isArray(d.objects)||d.objects.length<3||d.objects.length>18)throw Error('المشهد يحتاج 3–18 عنصرًا.');const objects=d.objects.map((o,i)=>{if(!kinds.has(o.kind))throw Error('نوع عنصر غير معروف: '+String(o.kind));const points=Array.isArray(o.points)?o.points.slice(0,10).filter(p=>Array.isArray(p)&&p.length===2).map(p=>[num(p[0],50,0,100),num(p[1],50,0,100)]):[];if(['line','arrow','pipe','polygon'].includes(o.kind)&&points.length<(o.kind==='polygon'?3:2))throw Error('المسار '+(i+1)+' ناقص.');return {kind:o.kind,x:num(o.x,50,0,100),y:num(o.y,50,0,100),w:num(o.w,20,1,100),h:num(o.h,20,1,100),points,color:Object.hasOwn(colors,o.color)?colors[o.color]:colors.teal,text:esc(o.text,45),motion:motions.has(o.motion)?o.motion:'none',dx:num(o.dx,0,-50,50),dy:num(o.dy,0,-50,50),start:num(o.start,0,0,.85)};});if(objects.filter(o=>o.kind!=='label').length<3||!objects.some(o=>o.kind!=='label'&&o.motion!=='none'))throw Error('المشهد يحتاج عناصر مرئية متحركة، لا نصوص فقط.');return {background:Object.hasOwn(backgrounds,d.background)?d.background:'studio',objects};}
const storySystem='You are an animation director. Write a factual short educational video in Iraqi Arabic. Return valid JSON only: {"scenes":[{"title":"Arabic short title","text":"Iraqi Arabic narration, 15-25 words","visual":"English specific objects and physical action to animate"}]}. Exactly 3 scenes, distinct steps, avoid invented facts. No markdown.';
const graphSystem='Design ONE illustrated 2D animation shot as JSON only. Canvas normalized 0..100; x,y are centers, w,h sizes. Return {"background":"workshop","objects":[{"kind":"rect","x":50,"y":60,"w":40,"h":20,"color":"yellow","motion":"appear","start":0}]}. Draw the actual subject using overlapping shapes, not a list or infographic. Kinds: rect,circle,ellipse,gear,wheel,tank,person,building,tree,cloud,drop,sun,label,line,arrow,pipe,polygon. For line,arrow,pipe,polygon give "points":[[x,y],[x,y],...]. Label uses text. Colors yellow,teal,blue,red,gray,dark,cream,green,brown,white. Motion none,appear,slide,spin,pulse,flow,rise,fall; slide uses dx,dy; start is fraction 0..0.8. Background workshop,outdoor,cutaway,lab,space,studio. Use 4-6 objects, at least 2 visibly moving parts. Keep the JSON compact. No markdown.';
async function fromModel(ai,prompt,system,maxTokens,progress,validator){let last;for(let n=0;n<3;n++){try{return validator(await ai(prompt+(n?'\nPrevious output was invalid: '+String(last?.message||'').slice(0,100)+'. Return one complete JSON object only. Use fewer objects and shorter strings. No markdown.':''),{system,json:true,maxTokens,progress,history:[],kind:'general'}));}catch(e){last=e;if(n<2)progress('إعادة توليد بيانات المشهد بصيغة أبسط…');}}throw last;}
export async function directIdea(idea,{ai,progress=()=>{}}){const topic=esc(idea,500);if(!topic)throw Error('اكتب فكرة الفيديو.');progress('كتابة السيناريو…');const scenes=await fromModel(ai,topic,storySystem,650,progress,normalizeStory);for(let i=0;i<scenes.length;i++){progress('تصميم المشهد '+(i+1)+' / '+scenes.length);scenes[i].graph=await fromModel(ai,'Topic: '+topic+'\nShot: '+scenes[i].visual+'\nNarration: '+scenes[i].text,graphSystem,1150,progress,normalizeGraph);}return scenes;}
const lerp=(a,b,t)=>a+(b-a)*t,clamp=v=>Math.max(0,Math.min(1,v)),ease=p=>{p=clamp(p);return p*p*(3-2*p)};
function path(c,pts,close=false){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(close)c.closePath();}
function fill(c,color){c.fillStyle=color;c.fill();c.strokeStyle='#263843';c.lineWidth=4;c.stroke();}
function rect(c,x,y,w,h,color){c.beginPath();if(c.roundRect)c.roundRect(x-w/2,y-h/2,w,h,Math.min(14,w/5,h/5));else c.rect(x-w/2,y-h/2,w,h);fill(c,color);}
function ellipse(c,x,y,w,h,color){c.beginPath();c.ellipse(x,y,w/2,h/2,0,0,Math.PI*2);fill(c,color);}
function line(c,pts,color,width){path(c,pts);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}
function particles(c,pts,t,color){const n=pts.length-1;for(let j=0;j<8;j++){const v=((t*.5+j/8)%1+1)%1*n,i=Math.min(n-1,Math.floor(v)),p=v-i;ellipse(c,lerp(pts[i][0],pts[i+1][0],p),lerp(pts[i][1],pts[i+1][1],p),9,9,color);}}
function drawObject(c,o,p,t){const X=x=>40+x*6.4,Y=y=>175+y*8.8;const f=ease((p-o.start)/.25);if(p<o.start)return;const x=X(o.x),y=Y(o.y),w=o.w*6.4,h=o.h*8.8;
 c.save();c.globalAlpha=o.motion==='appear'?f:1;
 const dx=o.motion==='slide'?(1-f)*o.dx*6.4:0,dy=o.motion==='slide'?(1-f)*o.dy*8.8:o.motion==='rise'?(1-f)*90:o.motion==='fall'?-(1-f)*90:0;
 if(['line','arrow','pipe','polygon'].includes(o.kind)){const pts=o.points.map(q=>[X(q[0])+dx,Y(q[1])+dy]);if(o.kind==='polygon'){path(c,pts,true);fill(c,o.color);}else{line(c,pts,'#263843',o.kind==='pipe'?22:10);line(c,pts,o.color,o.kind==='pipe'?14:5);if(o.kind==='arrow'){const a=pts.at(-2),b=pts.at(-1),ang=Math.atan2(b[1]-a[1],b[0]-a[0]);path(c,[b,[b[0]-22*Math.cos(ang-.5),b[1]-22*Math.sin(ang-.5)],[b[0]-22*Math.cos(ang+.5),b[1]-22*Math.sin(ang+.5)]],true);fill(c,o.color);}if(o.motion==='flow')particles(c,pts,t,'#fffdf2');}c.restore();return;}
 c.translate(x+dx,y+dy);if(o.motion==='spin')c.rotate(t*1.5);if(o.motion==='pulse'){let v=1+.06*Math.sin(t*4);c.scale(v,v);}
 switch(o.kind){
 case 'rect':rect(c,0,0,w,h,o.color);rect(c,0,-h*.23,w*.83,Math.min(8,h*.1),'#fff5dd');break;
 case 'circle':case 'ellipse':case 'sun':ellipse(c,0,0,w,o.kind==='ellipse'?h:w,o.color);break;
 case 'wheel':case 'gear':{const r=Math.min(w,h)/2;ellipse(c,0,0,2*r,2*r,o.color);if(o.kind==='gear'){for(let i=0;i<12;i++){c.save();c.rotate(i*Math.PI/6);rect(c,0,-r,r*.34,r*.36,o.color);c.restore();}}ellipse(c,0,0,r*.7,r*.7,'#dce2dc');for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);line(c,[[0,-r*.4],[0,-r*.8]],'#263843',4);c.restore();}break;}
 case 'tank':rect(c,0,0,w,h*.75,o.color);ellipse(c,0,-h*.375,w,h*.25,'#d6e7e3');ellipse(c,0,h*.375,w,h*.25,o.color);break;
 case 'building':rect(c,0,0,w,h,o.color);for(let i=0;i<2;i++)for(let j=0;j<3;j++)rect(c,(i-.5)*w*.46,(j-1)*h*.27,w*.24,h*.14,'#b6dfe2');break;
 case 'tree':rect(c,0,h*.27,w*.16,h*.47,'#a97c5e');ellipse(c,0,-h*.18,w,h*.63,o.color);break;
 case 'cloud':ellipse(c,-w*.24,0,w*.55,h*.75,o.color);ellipse(c,0,-h*.12,w*.65,h,o.color);ellipse(c,w*.25,0,w*.55,h*.75,o.color);break;
 case 'drop':path(c,[[0,-h/2],[-w/2,h*.17],[0,h/2],[w/2,h*.17]],true);fill(c,o.color);break;
 case 'person':ellipse(c,0,-h*.33,w*.38,h*.28,'#d9a77f');rect(c,0,-h*.06,w*.48,h*.32,o.color);line(c,[[-w*.15,h*.1],[-w*.18,h*.45]],'#263843',12);line(c,[[w*.15,h*.1],[w*.18,h*.45]],'#263843',12);line(c,[[-w*.2,-h*.13],[-w*.45,h*.01]],'#263843',10);line(c,[[w*.2,-h*.13],[w*.43,-h*.22]],'#263843',10);rect(c,0,-h*.47,w*.47,h*.06,'#f4b548');break;
 case 'label':c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.font='700 22px Arial';rect(c,0,0,Math.min(280,Math.max(70,c.measureText(o.text).width+26)),39,'#fffdf2');c.fillStyle='#263843';c.fillText(o.text,0,0,255);break;
 }c.restore();}
export function drawGraph(c,graph,p,t){const bg=backgrounds[graph.background]||backgrounds.studio,g=c.createLinearGradient(0,0,0,1050);g.addColorStop(0,bg[0]);g.addColorStop(1,bg[1]);c.fillStyle=g;c.fillRect(0,0,720,1280);c.fillStyle=bg[2];c.fillRect(0,910,720,370);if(graph.background==='cutaway'){for(let i=0;i<3;i++){c.fillStyle=['#d1a477','#ab805f','#8e6b58'][i];c.fillRect(0,600+i*150,720,150);}}else{line(c,[[0,910],[720,910]],'#263843',4);for(let i=0;i<9;i++)line(c,[[i*95-30,1010],[i*95+18,1010]],'#9a9b8c',2);}for(const o of graph.objects)drawObject(c,o,p,t);}
