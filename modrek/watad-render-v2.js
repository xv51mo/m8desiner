import {subjectOf,drawEditorial,captionAt} from "./watad-editorial-v2.js";
// WATAD STUDIO / Editorial motion system. Single locked identity.
export const palette=Object.freeze({bg:'#0F1419',ink:'#F5F7FA',teal:'#00C2A8',amber:'#F4A261',muted:'#64748B',card:'#172028',line:'#2A3843'});
export const modes=['editorial','hook','steps','compare','network','device','focus','outro','countdown','roles','lightdark','prism','numbers','stack'];
export const fonts=['Noto Kufi Arabic','Noto Sans Arabic','Inter'];
export async function loadFonts(){
 if(!document.fonts)throw Error('متصفحك لا يدعم تحميل الخطوط');
 const req=[['800','Noto Kufi Arabic','وَتَد تِك عنوان تقني'],['700','Noto Kufi Arabic','المعلومات'],['400','Noto Sans Arabic','شرح عربي واضح'],['600','Noto Sans Arabic','الخلاصة'],['700','Inter','WATAD TECH 123'],['400','Inter','English details']];
 let timer;try{await Promise.race([Promise.all(req.map(async([w,f,t])=>{const faces=await document.fonts.load(w+' 32px "'+f+'"',t);if(!faces.length||faces.some(x=>x.status!=='loaded'))throw Error('تعذر تحميل '+f);})),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('لم يكتمل تحميل الخطوط المعتمدة')),20000))]);}finally{clearTimeout(timer);}
}
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**3;
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
export function inferMode(scene,i,count,category){
 const t=(scene?.h||'')+' '+(scene?.n||'');
 if(i===0)return 'editorial';if(i===count-1)return 'outro';
 if(/مقارن|قبل وبعد|مقابل|الفرق/.test(t)||category==='مقارنات')return 'compare';
 if(/خطو|أول|ثاني|ثالث|ترتيب/.test(t))return 'steps';
 if(/شبك|ربط|تدفق|بيانات/.test(t))return 'network';
 if(/أداة|تطبيق|واجهة|برنامج|هاتف|موقع/.test(t))return 'device';
 if(/دور|مهام|فريق/.test(t))return 'roles';
 return ['stack','focus','network'][i%3];
}
export function normalizeVisual(scene,i,count,category){
 const v=scene?.v||{}, clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
 return {mode:modes.includes(v.mode)?v.mode:inferMode(scene,i,count,category),subject:subjectOf(scene),k:clean(v.k,70)||clean(scene?.h,70),takeaway:clean(v.takeaway,100)||clean(scene?.h,70),takeawayEn:clean(v.takeawayEn,140),en:clean(v.en||scene?.en,350),items:Array.isArray(v.items)?v.items.filter(x=>typeof x==='string'&&x.trim()).slice(0,3).map(x=>x.trim().slice(0,70)):[]};
}
export function render(ctx,canvas,scene,index,count,t,duration,opts={}){
 const P=palette,v=opts.visual||normalizeVisual(scene,index,count,opts.category),kind=opts.format||'reel',C=kind==='carousel'?900:1280;
 const tt=opts.still?Math.max(3,duration):Math.max(0,t),u=opts.still?1:clamp(t/Math.max(.1,duration)),speed=opts.tempo||1,enter=opts.still?1:ease(tt*3*speed);
 const rtl='Noto Sans Arabic',heading='Noto Kufi Arabic',en='Inter';
 const bg=P.bg,fg=P.ink,A=P.teal,B=P.amber,L=P.line;
 const safeTop=kind==='reel'?188:kind==='carousel'?43:65, safeBottom=kind==='reel'?1090:kind==='carousel'?859:1207;
 const usable=safeBottom-safeTop, Y=f=>safeTop+usable*f;
 ctx.save();ctx.setTransform(canvas.width/720,0,0,canvas.height/C,0,0);
 function rect(x,y,w,h,c){if(w<=0||h<=0)return;ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
 function round(x,y,w,h,r,fill,stroke){if(w<=0||h<=0)return;ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.4;ctx.stroke();}}
 function line(x,y,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
 function poly(points,c){ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.closePath();ctx.fill();}
 function text(s,x,y,size,color,weight=600,font=rtl,dir='rtl',align='center',max=600){ctx.direction=dir;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=weight+' '+size+'px "'+font+'"';ctx.fillStyle=color;ctx.fillText(String(s||''),x,y,max);}
 function para(s,x,y,maxW,size,min,maxLines,color,weight=600,font=rtl,dir='rtl',align='center',lead=1.4){
  const words=String(s||'').trim().split(/\s+/).filter(Boolean);if(!words.length)return;
  let rows=[],sz=size;for(;sz>=min;sz-=2){ctx.font=weight+' '+sz+'px "'+font+'"';rows=[];let cur='';for(const w of words){const next=(cur+' '+w).trim();if(cur&&ctx.measureText(next).width>maxW){rows.push(cur);cur=w;}else cur=next;}if(cur)rows.push(cur);if(rows.length<=maxLines&&rows.every(w=>ctx.measureText(w).width<=maxW))break;}
  sz=Math.max(min,sz);if(rows.length>maxLines){rows=rows.slice(0,maxLines);rows[maxLines-1]+='…';}
  rows.forEach((s,i)=>text(s,x,y+(i-(rows.length-1)/2)*sz*lead,sz,color,weight,font,dir,align,maxW));
 }
 function prism(x,y,k=1,rot=0){ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.rotate(rot);poly([[0,-35],[-31,22],[0,40]],A);poly([[0,-35],[31,22],[0,40]],B);poly([[0,-7],[-13,18],[0,26],[13,18]],bg);ctx.restore();}
 function animated(i,fn){const f=opts.still?1:ease(tt*2.7*speed-i*.35);ctx.save();ctx.globalAlpha=.25+.75*f;ctx.translate(0,(1-f)*22);fn(f);ctx.restore();}
 rect(0,0,720,C,bg);
 ctx.globalAlpha=.17;for(let x=0;x<=720;x+=48)line(x,0,x,C,P.muted);for(let y=0;y<=C;y+=48)line(0,y,720,y,P.muted);ctx.globalAlpha=1;
 // Restrained corner geometry and editorial frame.
 line(38,safeTop-21,38,safeBottom+14,L);line(682,safeTop-21,682,safeBottom+14,L);
 line(38,safeTop-21,73,safeTop-21,A,2);line(647,safeBottom+14,682,safeBottom+14,B,2);
 const headerY=Y(.036);
 round(50,headerY-25,285,57,17,P.card,L);prism(82,headerY+2,.53);
 text('WATAD TECH',110,headerY-5,19,fg,700,en,'ltr','left',210);
 text('وَتَد تِك',110,headerY+17,14,A,700,heading,'rtl','left',200);
 const cat=opts.category||'شروحات';round(508,headerY-25,162,57,17,P.card,L);
 text(cat,589,headerY+3,19,fg,700,rtl,'rtl','center',142);
 const track=Y(.094),grad=ctx.createLinearGradient(50,0,670,0);grad.addColorStop(0,A);grad.addColorStop(1,B);
 round(50,track,620,5,2,L);round(50,track,620*(index+u)/Math.max(count,1),5,2,grad);
 const title=scene.h||'اكتب فكرتك';
 ctx.save();ctx.globalAlpha=.4+.6*enter;ctx.translate(0,18*(1-enter));
 para(title,660,Y(.20),592,kind==='carousel'?47:54,30,3,fg,800,heading,'rtl','right',1.33);ctx.restore();
 // Core region is responsive to content, not a fixed circle.
 const top=Y(.32),h=usable*.34,mid=top+h/2,mode=v.mode,items=v.items?.length?v.items:[v.k||title],words=items.slice(0,3);
 if(mode==='editorial'||opts.image){
  drawEditorial(ctx,{y:top,h,subject:v.subject||subjectOf(scene),phase:u,still:opts.still,words,image:opts.image,palette:P});
 }else if(mode==='compare'||mode==='lightdark'){
  const split=360+(opts.still?0:Math.sin(u*Math.PI*2)*54);
  round(50,top,620,h,19,P.card,L);
  ctx.save();ctx.beginPath();ctx.roundRect(51,top+1,618,h-2,18);ctx.clip();
  rect(51,top+1,split-51,h-2,'#20343A');rect(split,top+1,669-split,h-2,'#2B2928');
  text('A',180,top+30,22,A,700,en,'ltr');text('B',540,top+30,22,B,700,en,'ltr');
  para(words[0],180,mid+10,250,31,19,3,fg,700);para(words[1]||'',540,mid+10,250,31,19,3,fg,700);
  ctx.restore();line(split,top,split,top+h,A,2);round(split-24,mid-24,48,48,24,bg,A);text('↔',split,mid,23,fg,700,en,'ltr');
 }else if(mode==='roles'){
  const n=words.length,w=n===1?620:305,rh=n<=2?h:(h-10)/2;
  words.forEach((word,i)=>animated(i,()=>{const x=50+(n===1?0:(i%2)*315),y=top+Math.floor(i/2)*(rh+10);round(x,y,w,rh,16,P.card,L);round(x+16,y+16,38,38,10,i===0?A:B);text(String(i+1).padStart(2,'0'),x+35,y+35,16,bg,700,en,'ltr');para(word,x+w/2,y+rh*.64,w-35,29,18,3,fg,700);}));
 }else if(mode==='steps'||mode==='stack'){
  const n=words.length, gap=10,rh=(h-gap*(n-1))/n;
  words.forEach((w,i)=>animated(i,()=>{const y=top+i*(rh+gap);round(50,y,620,rh,14,P.card,L);rect(662,y+12,3,Math.max(3,rh-24),i===0?A:B);round(70,y+(rh-46)/2,54,46,9,i===0?A:'#2D373D');text(String(i+1).padStart(2,'0'),97,y+rh/2,20,i===0?bg:fg,700,en,'ltr');para(w,641,y+rh/2,484,30,18,2,fg,700,rtl,'rtl','right');}));
 }else if(mode==='network'){
  const pos=[[360,top+37],[160,top+h-48],[560,top+h-48]],cx=360,cy=mid;
  words.forEach((w,i)=>animated(i,f=>{const [x,y]=pos[i];line(cx,cy,cx+(x-cx)*f,cy+(y-cy)*f,i===0?A:B,2);round(x-104,y-29,208,58,12,P.card,L);para(w,x,y,185,23,16,2,fg,600);}));
  round(cx-37,cy-37,74,74,17,bg,A);prism(cx,cy,.64);
 }else if(mode==='device'){
  const x=160,w=400;round(x,top,w,h,20,P.card,L);round(x+13,top+12,w-26,h-24,14,bg);
  line(x+25,top+40,x+w-25,top+40,L);for(let i=0;i<3;i++)round(x+27+i*14,top+23,7,7,3,i===0?A:i===1?B:L);
  const rh=(h-60)/Math.max(1,words.length);
  words.forEach((word,i)=>animated(i,()=>{const y=top+48+i*rh;round(x+25,y,w-50,Math.max(20,rh-8),9,P.card,L);round(x+35,y+8,20,20,5,i===0?A:B);para(word,x+w-37,y+(rh-8)/2,w-100,25,16,2,fg,600,rtl,'rtl','right');}));
 }else if(mode==='countdown'){
  round(50,top,620,h,18,P.card,L);
  const left=Math.max(0,Math.ceil(duration-tt)),p=1-u;
  text(String(left).padStart(2,'0'),360,mid-22,Math.min(108,h*.44),A,800,en,'ltr');
  round(130,top+h*.77,460,6,3,L);round(130,top+h*.77,460*p,6,3,B);
  para(words[0],360,top+h*.89,550,22,16,1,fg,600);
 }else if(mode==='numbers'){
  const match=(v.k||title).match(/[0-9٠-٩]+(?:[.,٫][0-9٠-٩]+)?/),number=match?.[0];
  round(50,top,620,h,18,P.card,L);
  if(number){const arabic=number.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace('٫','.').replace(',','.');const val=Number(arabic),built=Number.isFinite(val)&&!opts.still?String(Math.round(val*ease(tt*1.4)*100)/100):number;text(built,360,mid-22,Math.min(106,h*.46),A,800,en,'ltr');para(words[0],360,top+h-36,550,24,16,2,fg,600);}
  else{prism(360,mid-35,1.15);para(words[0],360,mid+55,550,38,22,2,fg,700);}
 }else if(mode==='outro'){
  round(50,top,620,h,18,P.card,L);prism(360,top+h*.25,.95);para(words[0],360,top+h*.66,550,40,22,3,fg,800,heading);
 }else{
  round(50,top,620,h,20,P.card,L);
  const split=245;line(split,top+18,split,top+h-18,L);
  ctx.save();ctx.translate(148,mid);const r=opts.still?0:.15*Math.sin(tt*1.4);prism(0,0,Math.min(2.1,h/85)*(.82+.18*enter),r);ctx.restore();
  para(words[0],650,mid,380,41,24,3,fg,800,heading,'rtl','right');
  rect(265,top+h-27,90*enter,4,A);rect(358,top+h-27,36*enter,4,B);
 }
 // Takeaway and bilingual details, protected from Instagram overlays.
 const keyY=Y(.69),keyH=usable*.095;
 round(50,keyY,620,keyH,13,A);text('الخلاصة',651,keyY+keyH*.22,13,bg,700,rtl,'rtl','right',160);
 if(v.takeawayEn){
  para(v.takeaway||title,651,keyY+keyH*.49,585,22,16,1,bg,700,rtl,'rtl','right',1.2);
  para(v.takeawayEn,69,keyY+keyH*.81,580,15,12,1,bg,600,en,'ltr','left',1.15);
 }else para(v.takeaway||title,651,keyY+keyH*.61,585,25,17,2,bg,700,rtl,'rtl','right',1.2);
 const detailsY=Y(.797),detailsH=usable*.14;
 round(50,detailsY,620,detailsH,12,P.card,L);
 const fullAr=String(scene.n||''),fullEn=String(v.en||'');
 const ar=kind==='reel'&&!opts.still?captionAt(fullAr,t,duration,64):fullAr,eng=kind==='reel'&&!opts.still?captionAt(fullEn,t,duration,100):fullEn;
 const hasEn=!!eng,arY=detailsY+detailsH*(hasEn?.25:.5),enY=detailsY+detailsH*.73;
 para(ar,650,arY,578,hasEn?24:28,14,hasEn?2:4,fg,400,rtl,'rtl','right',1.2);
 if(hasEn){line(70,detailsY+detailsH*.50,650,detailsY+detailsH*.50,L);para(eng,70,enY,578,19,12,3,'#AEBBC6',400,en,'ltr','left',1.12);}
 const foot=Y(.975);text('@watad.tech',50,foot,19,A,700,en,'ltr','left',210);
 const source=opts.source?.trim();para(source?('المصدر: '+source):'المصدر غير مرفق',670,foot,385,17,13,2,'#A7B4BE',400,rtl,'rtl','right',1.2);
 ctx.restore();
}
