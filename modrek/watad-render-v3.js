import {palette,modes,normalizeVisual,loadFonts as baseFonts,render as classic} from './watad-render-v2.js';
import {drawEditorial,captionAt,subjectOf} from './watad-editorial-v2.js';
export {modes,normalizeVisual};
export const layouts=[['auto','تلقائي متنوع'],['kinetic','Kinetic Type · حروف حركية'],['collage','Mixed Media · كولاج'],['editorial','Editorial · مجلة'],['split','Split Screen · انقسام'],['dashboard','Dashboard · واجهة بيانات'],['poster','Poster · ملصق'],['minimal','Minimal · إخراج هادئ'],['classic','Watad · القالب السابق']];
const styles=['kinetic','collage','editorial','split','dashboard','poster','minimal'];
const typography={kinetic:['Cairo','Noto Sans Arabic'],collage:['Changa','Noto Sans Arabic'],editorial:['IBM Plex Sans Arabic','Noto Sans Arabic'],split:['Tajawal','Tajawal'],dashboard:['Noto Kufi Arabic','IBM Plex Sans Arabic'],poster:['Almarai','Noto Sans Arabic'],minimal:['Tajawal','Noto Sans Arabic']};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;
function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
export function pickLayout(scene,i,seed,preferred='auto'){if(layouts.some(([x])=>x===preferred)&&preferred!=='auto')return preferred;const t=String(seed||'watad');const a=hash(t)%styles.length;return styles[(a+i*3)%styles.length];}
export async function loadFonts(){await baseFonts();const names=['Cairo','Changa','IBM Plex Sans Arabic','Tajawal','Almarai'];await Promise.allSettled(names.map(f=>document.fonts.load('700 32px "'+f+'"','تقنية المستقبل')));}
export function render(ctx,canvas,scene,index,count,t,duration,opts={}){
 const lay=pickLayout(scene,index,opts.seed,opts.layout);if(lay==='classic')return classic(ctx,canvas,scene,index,count,t,duration,opts);
 const v=opts.visual||normalizeVisual(scene,index,count,opts.category),P=palette,C=opts.format==='carousel'?900:1280,isStill=!!opts.still,kind=opts.format||'reel';
 const top=kind==='reel'?180:kind==='carousel'?36:65,bottom=kind==='reel'?1090:kind==='carousel'?862:1210,H=bottom-top,Y=f=>top+H*f;
 const u=isStill?1:clamp(t/Math.max(.01,duration)),e=isStill?1:ease(t*3.7*(opts.tempo||1)),pulse=isStill?0:Math.sin(u*Math.PI*2);
 const [head,body]=typography[lay],F=P.ink,A=P.teal,B=P.amber,G=P.bg,D=P.card,L=P.line;
 const light=lay==='editorial'||lay==='minimal',ink=light?G:F,bg=light?'#F5F7FA':G,muted=light?'#475569':'#A7B4BE',accent=light?'#007F70':A;
 const words=v.items?.length?v.items:[v.k||scene.h||'وتد تك'],active=Math.min(words.length-1,Math.floor(u*words.length)),title=scene.h||'وتد تك';
 ctx.save();ctx.setTransform(canvas.width/720,0,0,canvas.height/C,0,0);
 function rect(x,y,w,h,c){if(w<=0||h<=0)return;ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
 function rr(x,y,w,h,r,c,stroke){if(w<=0||h<=0)return;ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(c){ctx.fillStyle=c;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}}
 function line(x,y,a,b,c,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
 function txt(s,x,y,size,col=ink,font=body,weight=700,align='right',dir='rtl',max=600){ctx.font=weight+' '+size+'px "'+font+'","Noto Sans Arabic",sans-serif';ctx.textAlign=align;ctx.direction=dir;ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(String(s||''),x,y,max);}
 function para(s,x,y,w,size,min,lines,col=ink,font=head,align='right',weight=700,dir='rtl'){let rows=[],z=size;const tokens=String(s||'').trim().split(/\s+/).filter(Boolean);for(;z>=min;z-=2){rows=[];let r='';ctx.font=weight+' '+z+'px "'+font+'","Noto Sans Arabic",sans-serif';for(const word of tokens){const q=(r+' '+word).trim();if(r&&ctx.measureText(q).width>w){rows.push(r);r=word;}else r=q;}if(r)rows.push(r);if(rows.length<=lines)break;}z=Math.max(min,z);if(rows.length>lines){rows=rows.slice(0,lines);rows[lines-1]+='…';}rows.forEach((r,i)=>txt(r,x,y+(i-(rows.length-1)/2)*z*1.27,z,col,font,weight,align,dir,w));}
 function polygon(points,color){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
 function brand(x,y){polygon([[x,y-16],[x-14,y+12],[x,y+19]],A);polygon([[x,y-16],[x+14,y+12],[x,y+19]],B);txt('WATAD TECH',x+23,y,16,ink,'Inter',700,'left','ltr',180);}
 function motionArt(x,y,w,h){ctx.save();ctx.translate(x,y);ctx.scale(w/620,h/300);drawEditorial(ctx,{x:0,y:0,w:620,h:300,subject:v.subject||subjectOf(scene),phase:u,still:isStill,words,image:opts.image,palette:P});ctx.restore();}
 function photo(x,y,w,h){if(!opts.image)return false;const im=opts.image,k=Math.max(w/im.width,h/im.height)*(1+.05*u);ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,10);ctx.clip();ctx.drawImage(im,x+w/2-im.width*k/2,y+h/2-im.height*k/2,im.width*k,im.height*k);ctx.restore();return true;}
 rect(0,0,720,C,bg);
 if(!light){const g=ctx.createLinearGradient(0,0,720,C);g.addColorStop(0,'#172A30');g.addColorStop(.55,G);g.addColorStop(1,'#251E1A');rect(0,0,720,C,g);}
 if(lay==='dashboard'||lay==='collage'){ctx.globalAlpha=.14;for(let x=0;x<720;x+=40)line(x,0,x,C,P.muted);for(let y=0;y<C;y+=40)line(0,y,720,y,P.muted);ctx.globalAlpha=1;}
 brand(53,Y(.025));txt(opts.category||'تقنية',670,Y(.025),17,accent,body);line(38,Y(.062),682,Y(.062),light?'#CBD5E1':L);rect(38,Y(.062),644*(index+u)/Math.max(1,count),4,A);
 // Seven layouts with different hierarchy and motion, not just different colors.
 if(lay==='kinetic'){
  const parts=title.split(/\s+/),first=parts.slice(0,Math.min(3,parts.length)).join(' '),rest=parts.slice(3).join(' ');
  ctx.save();ctx.translate(0,(1-e)*-40);para(first,360,Y(.185),630,82,39,2,A,head,'center',800);para(rest||v.k,360,Y(.31),626,55,26,2,F,head,'center',800);ctx.restore();
  if(opts.image)photo(90,Y(.39),540,H*.28);else motionArt(75,Y(.39),570,H*.28);
  rect(90,Y(.70),540*e,4,B);para(v.takeaway,360,Y(.75),615,27,18,2,F,body,'center');
 }else if(lay==='collage'){
  ctx.save();ctx.translate(345,Y(.36));ctx.rotate(-.045+(1-e)*.12);rr(-307,-H*.22,614,H*.44,9,B);ctx.rotate(.095);rr(-295,-H*.20,590,H*.40,9,F);ctx.restore();
  if(!photo(69,Y(.19),582,H*.34))motionArt(69,Y(.19),582,H*.34);
  rr(43,Y(.48),634,H*.20,7,G,A);para(title,650,Y(.56),585,58,29,3,F,head);
  para(v.takeaway,360,Y(.74),610,29,17,2,A,body,'center');txt('0'+(index+1),64,Y(.145),30,B,'Inter',800,'left','ltr');
 }else if(lay==='editorial'){
  txt(String(index+1).padStart(2,'0'),43,Y(.16),52,accent,'Inter',800,'left','ltr');line(140,Y(.105),140,Y(.25),'#CBD5E1');
  para(title,674,Y(.19),510,48,27,3,G,head);
  if(!photo(43,Y(.30),634,H*.31))motionArt(43,Y(.30),634,H*.31);
  rect(43,Y(.64),7,H*.12,accent);para(v.takeaway,666,Y(.70),590,30,18,3,G,body);
 }else if(lay==='split'){
  const split=360+24*pulse;rect(39,Y(.10),642,H*.58,'#1C3337');rect(split,Y(.10),681-split,H*.58,'#302A26');
  para(title,split-18,Y(.245),split-65,47,26,4,F,head);
  if(!photo(split+14,Y(.145),665-split,H*.29))motionArt(split+8,Y(.145),665-split,H*.29);
  para(words[active],665,Y(.52),665-split-16,28,17,3,B,body);line(split,Y(.10),split,Y(.68),A,3);
  para(v.takeaway,360,Y(.735),620,26,17,2,F,body,'center');
 }else if(lay==='dashboard'){
  rr(40,Y(.105),640,H*.16,14,D,L);txt('0'+(index+1),64,Y(.185),44,A,'Inter',800,'left','ltr');para(title,655,Y(.185),492,44,24,3,F,head);
  motionArt(40,Y(.29),640,H*.25);
  const n=words.length,w=(640-(n-1)*8)/n;for(let i=0;i<n;i++){const x=40+i*(w+8);rr(x,Y(.565),w,H*.125,10,i===active?'#20413F':D,i===active?A:L);para(words[i],x+w/2,Y(.625),w-20,23,15,3,F,body,'center');}
  para(v.takeaway,360,Y(.742),630,24,17,2,A,body,'center');
 }else if(lay==='poster'){
  polygon([[38,Y(.10)],[682,Y(.10)],[682,Y(.45)],[38,Y(.59)]],A);
  polygon([[38,Y(.54)],[682,Y(.43)],[682,Y(.50)],[38,Y(.61)]],B);
  ctx.save();ctx.translate(0,20*(1-e));para(title,360,Y(.27),620,70,31,4,G,head,'center',800);ctx.restore();
  if(!photo(75,Y(.47),570,H*.22))motionArt(75,Y(.47),570,H*.22);
  para(v.takeaway,360,Y(.75),630,26,17,2,F,body,'center');
 }else{
  line(53,Y(.15),53,Y(.47),accent,5);para(title,659,Y(.27),570,66,32,4,G,head);
  if(!photo(115,Y(.42),490,H*.23))motionArt(115,Y(.42),490,H*.23);
  para(v.takeaway,360,Y(.74),600,30,18,2,G,body,'center');
 }
 const ar=isStill?String(scene.n||''):captionAt(scene.n,t,duration,55),en=isStill?String(v.en||''):captionAt(v.en,t,duration,88);
 rr(40,Y(.80),640,H*.145,lay==='poster'?3:12,light?'#E2E8F0':'#121C23',light?'#CBD5E1':L);
 para(ar,660,Y(en?.84:.87),596,26,15,en?2:3,ink,body,'right',700);
 if(en){line(57,Y(.874),663,Y(.874),light?'#CBD5E1':L);para(en,59,Y(.912),600,19,12,2,muted,'Inter','left',500,'ltr');}
 txt('@watad.tech',40,Y(.98),17,accent,'Inter',700,'left','ltr',205);para(opts.source?'المصدر: '+opts.source:'المصدر غير مرفق',678,Y(.98),410,16,12,2,muted,body);
 // Brief animated branded wipe on scene changes. Never hides captions for long.
 if(!isStill&&index>0&&t<.24){const p=ease(t/.24);rect(0,top,720*(1-p),H,A);rect(0,top,Math.max(0,720*(1-p)-16),H,G);}
 ctx.restore();
}
