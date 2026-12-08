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
const aliases={rectangle:'rect',box:'rect',square:'rect',cylinder:'tank',container:'tank',tube:'pipe',hose:'pipe',waterdrop:'drop',droplet:'drop',human:'person',worker:'person',engineer:'person',house:'building',cog:'gear',cogwheel:'gear',text:'label',oval:'ellipse',triangle:'polygon',ball:'circle'};
function kindOf(v){const k=String(v??'').toLowerCase().trim().replace(/[\s_-]/g,'');return aliases[k]||k;}
function asList(d){
 if(Array.isArray(d))return d;
 if(!d||typeof d!=='object')return [];
 for(const k of ['objects','elements','shapes','items','layers','components']){if(Array.isArray(d[k]))return d[k];if(d[k]&&typeof d[k]==='object')return Object.values(d[k]);}
 if(d.scene)return asList(d.scene);
 if(d.kind||d.type||d.shape)return [d];
 return [];
}
function parseRows(raw){const objects=[];let background='studio';for(const row of String(raw).split(/\r?\n/)){const t=row.trim().replace(/^(?:[-*]|\d+[.)])\s*/,'').replace(/^["']|["']$/g,'').split(/[\s,|;]+/);if(t[0]?.toLowerCase()==='background'){if(Object.hasOwn(backgrounds,t[1]))background=t[1];continue;}const kind=kindOf(t[0]);if(!kinds.has(kind)||t.length<7)continue;const [x,y,w,h]=t.slice(1,5).map(Number);if(![x,y,w,h].every(Number.isFinite))continue;objects.push({kind,x,y,w,h,color:t[5],motion:t[6],dx:Number(t[7]||0),dy:Number(t[8]||0),start:0});}return {background,objects};}
export function normalizeGraph(raw){
 let d;try{d=parse(raw);}catch{d=parseRows(raw);}
 let list=asList(d);if(!list.length&&typeof raw==='string'){const rows=parseRows(raw);if(rows.objects.length){d=rows;list=rows.objects;}}
 const objects=[];for(const input of list.slice(0,24)){if(!input||typeof input!=='object')continue;const o=Array.isArray(input)?{kind:input[0],x:input[1],y:input[2],w:input[3],h:input[4],color:input[5],motion:input[6]}:input;const kind=kindOf(o.kind??o.type??o.shape);if(!kinds.has(kind))continue;
 const x=num(o.x??o.cx??o.position?.x,50,0,100),y=num(o.y??o.cy??o.position?.y,50,0,100),w=num(o.w??o.width??o.size,20,1,100),h=num(o.h??o.height??o.size,20,1,100);
 let points=Array.isArray(o.points)?o.points.slice(0,10).map(p=>Array.isArray(p)?p:[p?.x,p?.y]).filter(p=>p.length===2&&p.every(v=>v!==undefined&&Number.isFinite(Number(v)))).map(p=>[num(p[0],50,0,100),num(p[1],50,0,100)]):[];
 if(['line','arrow','pipe'].includes(kind)&&points.length<2)points=[[num(x-w/2,0,0,100),num(y-h/2,0,0,100)],[num(x+w/2,0,0,100),num(y+h/2,0,0,100)]];
 if(kind==='polygon'&&points.length<3)points=[[x,y-h/2],[x-w/2,y+h/2],[x+w/2,y+h/2]].map(p=>p.map(v=>num(v,50,0,100)));
 const color=String(o.color??o.fill??'teal').toLowerCase(),motion=String(o.motion??o.animation??'none').toLowerCase();
 objects.push({kind,x,y,w,h,points,color:Object.hasOwn(colors,color)?colors[color]:/^#[0-9a-f]{6}$/i.test(color)?color:colors.teal,text:esc(o.text??o.label,45),motion:motions.has(motion)?motion:'none',dx:num(o.dx,0,-50,50),dy:num(o.dy,0,-50,50),start:num(o.start,0,0,.85)});
 }
 const visual=objects.filter(o=>o.kind!=='label');if(!visual.length)throw Error('لم يرجع النموذج عناصر رسم مفهومة.');
 if(!visual.some(o=>o.motion!=='none'))visual[0].motion=['gear','wheel'].includes(visual[0].kind)?'spin':['line','arrow','pipe'].includes(visual[0].kind)?'flow':'pulse';
 return {background:Object.hasOwn(backgrounds,d?.background)?d.background:'studio',objects:objects.slice(0,18),limited:visual.length<3};
}
const storySystem='You are an animation director. Write a factual short educational video in Iraqi Arabic. Return valid JSON only: {"scenes":[{"title":"Arabic short title","text":"Iraqi Arabic narration, 15-25 words","visual":"English specific objects and physical action to animate"}]}. Exactly 3 scenes, distinct steps, avoid invented facts. No markdown.';
const graphSystem='You draw ONE 2D animation scene using short text rows. No JSON, no explanations. First row: background outdoor (or workshop, cutaway, lab, space, studio). Each following row is: kind x y width height color motion. Coordinates 0-100, center position. Allowed kinds rect circle ellipse gear wheel tank person building tree cloud drop sun line arrow pipe polygon. Colors yellow teal blue red gray dark cream green brown white. Motions none appear slide spin pulse flow rise fall. Example of format ONLY: background workshop\ngear 35 40 20 20 gray spin\nwheel 60 40 20 20 yellow spin\nrect 50 70 60 12 blue none\nDraw the requested subject with 4-7 meaningful objects, not the example unless relevant. Return rows only.';
async function fromModel(ai,prompt,system,maxTokens,progress,validator,json=true){let last;for(let n=0;n<3;n++){try{const answer=await ai(prompt+(n?'\nReturn the required format only. Keep it short.':''),{system,json,maxTokens,progress,history:[],kind:'general'});return validator(answer);}catch(e){last=e;if(n<2)progress('إعادة المحاولة بصيغة أبسط…');}}throw last;}
const catalog=[
 ['cloud',/cloud|سحاب|غيوم|غيم/i,'white','pulse',50,20,38,17],
 ['sun',/sun\b|شمس/i,'yellow','pulse',78,13,15,15],
 ['drop',/rain|droplet|water drop|مطر|قطرات/i,'blue','fall',50,48,9,16],
 ['tree',/tree|forest|شجر|غاب/i,'green','pulse',23,66,24,35],
 ['gear',/gear|cog|ترس|تروس|مسنن/i,'gray','spin',40,45,23,23],
 ['wheel',/wheel|tyre|tire|عجلة|عجلات|إطار/i,'dark','spin',67,70,23,23],
 ['tank',/tank|reservoir|vessel|خزان|صهريج/i,'blue','pulse',35,51,30,43],
 ['pipe',/pipe|tube|hose|أنبوب|انبوب|انابيب|أنابيب/i,'teal','flow',60,48,38,18],
 ['building',/building|house|factory|مبنى|منزل|مصنع/i,'gray','appear',53,62,38,44],
 ['person',/person|worker|engineer|إنسان|انسان|عامل|مهندس/i,'yellow','appear',20,64,18,30],
 ['rect',/panel|battery|piston|لوح|بطارية|مكبس/i,'blue','slide',56,50,33,24]
];
// The model is a writer, not a reliable illustrator. Recover relevant visual objects
// from ALL scene fields, then try public-domain imagery, otherwise mark the shot missing.
export function semanticFallback(visual){const found=catalog.filter(x=>x[1].test(visual));if(!found.length)return null;const objects=found.map(([kind,re,color,motion,x,y,w,h])=>({kind,x,y,w,h,color,motion,dx:12}));return {...normalizeGraph({background:/cloud|rain|sun|tree|مطر|شمس|سحاب/i.test(visual)?'outdoor':'workshop',objects}),limited:true,semanticFallback:true};}
export function photoQueries(topic,scene){const clean=s=>String(s||'').replace(/[^\p{L}\p{N}\s-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,100);return [...new Set([clean(scene.visual),clean(scene.title),clean(topic)].filter(s=>s.length>2))];}
const trusted=(raw,host)=>{try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname===host?u.href:'';}catch{return '';}};
export async function findScenePhoto(topic,scene,{fetcher=fetch,decode=decodePhoto,used=new Set()}={}){
 for(const query of photoQueries(topic,scene)){try{
 const params=new URLSearchParams({action:'query',generator:'search',gsrsearch:query+' filetype:bitmap',gsrnamespace:'6',gsrlimit:'8',prop:'imageinfo',iiprop:'url|mime|extmetadata',iiurlwidth:'900',format:'json',origin:'*'});
 const res=await fetcher('https://commons.wikimedia.org/w/api.php?'+params,{signal:AbortSignal.timeout(6500)});if(!res.ok)continue;const data=await res.json();
 const pages=Object.values(data.query?.pages||{}).sort((a,b)=>(a.index||99)-(b.index||99));
 for(const p of pages.slice(0,6)){const m=p.imageinfo?.[0],license=m?.extmetadata?.LicenseShortName?.value||'',url=trusted(m?.thumburl,'upload.wikimedia.org'),source=trusted(m?.descriptionurl,'commons.wikimedia.org');
 if(!url||!source||used.has(source)||!/^(public domain|cc0|cc0 1\.0)$/i.test(license)||!/^image\/(jpeg|png|webp)$/.test(m?.mime||''))continue;
 try{const response=await fetcher(url,{mode:'cors',signal:AbortSignal.timeout(5000)});if(!response.ok)continue;const blob=await response.blob();if(blob.size>8*1024*1024||!/^image\/(jpeg|png|webp)$/.test(blob.type))continue;const image=await decode(blob);if(!image?.width||!image?.height)continue;used.add(source);return {background:'studio',objects:[],limited:true,photo:true,image,source,license,photoTitle:String(p.title||'').replace(/^File:/,'').slice(0,180)};}catch{}
 }
 }catch{}
 }return null;
}
async function decodePhoto(blob){const url=URL.createObjectURL(blob);try{const image=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Image decode failed'));im.src=url;});const c=document.createElement('canvas'),scale=Math.min(1,900/Math.max(image.naturalWidth,image.naturalHeight));c.width=Math.max(1,Math.round(image.naturalWidth*scale));c.height=Math.max(1,Math.round(image.naturalHeight*scale));c.getContext('2d').drawImage(image,0,0,c.width,c.height);return c;}finally{URL.revokeObjectURL(url);}}
export async function directIdea(idea,{ai,progress=()=>{},draft=null,onDraft=()=>{},photoFinder=findScenePhoto,illustrate=null}){
 const topic=esc(idea,500);if(!topic)throw Error('اكتب فكرة الفيديو.');let scenes;
 if(draft?.topic===topic&&Array.isArray(draft.scenes)&&draft.scenes.length>=2){scenes=draft.scenes;}
 else{progress('كتابة السيناريو…');scenes=await fromModel(ai,topic,storySystem,800,progress,normalizeStory);onDraft({topic,scenes});}
 const used=new Set(scenes.map(s=>s.graph?.source).filter(Boolean));
 for(let i=0;i<scenes.length;i++){
 const scene=scenes[i];if(scene.graph&&!scene.graph.missing&&(!illustrate||!scene.graph.limited||scene.graph.generated))continue;
 progress('تصميم المشهد '+(i+1)+' / '+scenes.length);
 const prompt='Topic: '+topic+'\nShot: '+scene.visual+'\nNarration: '+scene.text;let best=null;
 try{const raw=await ai(prompt,{system:graphSystem,json:false,maxTokens:420,progress,history:[],kind:'general'});best=normalizeGraph(raw);}catch{}
 if(best&&!best.limited){scene.graph=best;}
 else{
 if(illustrate){progress('FLUX · توليد رسم أصلي للمشهد '+(i+1)+'…');try{scene.graph=await illustrate(topic,scene);onDraft({topic,scenes});continue;}catch(e){scene.visualError=String(e.message||e).slice(0,220);}}
 const semantic=semanticFallback([scene.visual,scene.title,scene.text,topic].join(' '));
 if(semantic&&semantic.objects.length>=3){scene.graph=semantic;}
 else{progress('البحث عن مرجع مرئي مرخّص للمشهد '+(i+1)+'…');let photo=null;try{photo=await photoFinder(topic,scene,{used});}catch{}
 scene.graph=photo||best||semantic||{background:'studio',objects:[],limited:true,missing:true};}
 }
 onDraft({topic,scenes});
 }return scenes;
}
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
export function drawGraph(c,graph,p,t){if(graph.photo&&graph.image){c.fillStyle='#263843';c.fillRect(0,0,720,1280);const im=graph.image,scale=Math.min(640/im.width,780/im.height)*(1+.04*p),w=im.width*scale,h=im.height*scale;c.drawImage(im,(720-w)/2,175+(820-h)/2,w,h);c.fillStyle='#fffdf2';c.font='600 20px Arial';c.textAlign='center';c.fillText(graph.generated?'رسم مولّد بالذكاء الاصطناعي':graph.source?'Wikimedia Commons · '+graph.license:graph.license,360,1040,660);return;}if(graph.missing){c.fillStyle='#263843';c.fillRect(0,0,720,1280);c.font='700 28px Arial';c.textAlign='center';c.direction='rtl';c.fillStyle='#fffdf2';c.fillText('لم يتوفر رسم لهذا المشهد',360,590,640);return;}const bg=backgrounds[graph.background]||backgrounds.studio,g=c.createLinearGradient(0,0,0,1050);g.addColorStop(0,bg[0]);g.addColorStop(1,bg[1]);c.fillStyle=g;c.fillRect(0,0,720,1280);c.fillStyle=bg[2];c.fillRect(0,910,720,370);if(graph.background==='cutaway'){for(let i=0;i<3;i++){c.fillStyle=['#d1a477','#ab805f','#8e6b58'][i];c.fillRect(0,600+i*150,720,150);}}else{line(c,[[0,910],[720,910]],'#263843',4);for(let i=0;i<9;i++)line(c,[[i*95-30,1010],[i*95+18,1010]],'#9a9b8c',2);}for(const o of graph.objects)drawObject(c,o,p,t);}

const strictMotionSystem='You are a professional 2D motion designer. Draw a complete, layered, topic-specific scene, not isolated icons. Output compact rows only: background outdoor (or workshop, cutaway, lab, space, studio). Each next row: kind x y width height color motion dx dy. All x y w h in 0-100, centers. 6-14 meaningful shapes composing the subject, separate moving mechanical or visual parts. Kinds rect circle ellipse gear wheel tank person building tree cloud drop sun line arrow pipe polygon. Colors yellow teal blue red gray dark cream green brown white or hex. Motion none appear slide spin pulse flow rise fall. For slide provide dx/dy -50..50; for flow use pipe/arrow/line; for spin use gear/wheel. At least TWO different visibly moving objects, foreground and background. Do not use generic unrelated graphics. No still images, no explanations.';
export function validateMotionGraph(raw){
 const g=normalizeGraph(raw),visible=g.objects.filter(o=>o.kind!=='label');
 const moving=visible.filter(o=>o.motion==='spin'?['gear','wheel','rect','person'].includes(o.kind):o.motion==='flow'?['line','arrow','pipe'].includes(o.kind):o.motion==='slide'?Math.abs(o.dx)+Math.abs(o.dy)>3:['appear','rise','fall','pulse'].includes(o.motion));
 if(visible.length<5||moving.length<2)throw Error('المشهد يحتاج خمسة عناصر على الأقل وحركتين مستقلتين مرئيتين.');
 return {...g,limited:false,movingCount:moving.length};
}
export async function directMotionIdea(idea,{ai,progress=()=>{},draft=null,onDraft=()=>{}}){
 const topic=esc(idea,500);if(!topic)throw Error('اكتب فكرة الفيديو.');
 const scenes=draft?.topic===topic&&Array.isArray(draft.scenes)&&draft.scenes.length>=2?draft.scenes:await fromModel(ai,topic,storySystem,800,progress,normalizeStory);
 onDraft({topic,scenes});
 for(let i=0;i<scenes.length;i++){
  const s=scenes[i];if(s.graph?.movingCount>=2&&!s.graph.photo&&!s.graph.missing)continue;
  progress('مصمم التحريك: بناء طبقات المشهد '+(i+1)+' / '+scenes.length);
  const prompt='Topic: '+topic+'\nShot: '+s.visual+'\nNarration: '+s.text;
  try{s.graph=await fromModel(ai,prompt,strictMotionSystem,850,progress,validateMotionGraph,false);}
  catch(e){s.graph={background:'studio',objects:[],missing:true,limited:true};s.visualError=String(e.message||e);onDraft({topic,scenes});throw Error('تعذر بناء حركة المشهد '+(i+1)+': '+s.visualError);}
  onDraft({topic,scenes});
 }
 return scenes;
}
