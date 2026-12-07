// MODREK brand system v12. All artwork is drawn as vectors in Canvas.
const brand=(name,ar,handle,bg,fg,accent,secondary,muted,light,font='Noto Sans Arabic',latin='Inter')=>({name,ar,handle,bg,fg,accent,secondary,muted,light,font,latin});
export const brands={
 wamda:brand('WAMDA TECH','ومضة تك','@wamda.tech.iq','#0B1020','#E6EAF2','#D9FF43','#4A8DFF','#9CAAC3',false),
 watad:brand('WATAD TECH','وَتَد تِك','@watad.tech','#0F1419','#F5F7FA','#00C2A8','#F4A261','#64748B',false),
 miyar:brand('MIYAR','مِعيار','@miyar.tech','#E9ECEF','#1F1F1F','#F57C00','#0B3D91','#536270',true,'Tajawal','Montserrat'),
 ocean:brand('OCEAN DEPTHS','أعماق المحيط','', '#102D3C','#EAF5F6','#75D5D3','#247B9F','#A9C9D1',false),
 sunset:brand('SUNSET BOULEVARD','الغروب','', '#FBE8D9','#472D39','#B54138','#F2A064','#875F66',true),
 forest:brand('FOREST CANOPY','الغابة','', '#1C3025','#F0F2DF','#C5D19A','#63835B','#ADC0A5',false),
 minimal:brand('MODERN MINIMALIST','عصري بسيط','', '#F1F2F4','#242830','#495565','#C4CBD5','#67707D',true),
 golden:brand('GOLDEN HOUR','الساعة الذهبية','', '#36271B','#FFF1D8','#FFCF73','#B76B36','#D5B99B',false),
 arctic:brand('ARCTIC FROST','الصقيع','', '#EDF5FA','#17354A','#237AA5','#8CCBDC','#4E7185',true),
 desert:brand('DESERT ROSE','وردة الصحراء','', '#F4E3DF','#532F3C','#A34867','#D29B95','#805A62',true),
 tech:brand('TECH INNOVATION','ابتكار تقني','', '#12192B','#F0F4FC','#6AE9D7','#7479FF','#ABB8D2',false),
 botanical:brand('BOTANICAL GARDEN','حديقة نباتية','', '#F0F4E5','#254838','#396F49','#B4C98D','#648171',true),
 galaxy:brand('MIDNIGHT GALAXY','مجرة منتصف الليل','', '#101023','#F4EDFF','#D5ACFF','#726BD6','#ABA4CB',false)
};
export const motionModes=['hook','steps','compare','network','device','focus','outro','countdown','roles','lightdark'];
export function detectBrand(idea,fallback='wamda'){
 const s=String(idea).toLowerCase();
 for(const [key,re] of Object.entries({watad:/watad|وتد|وَتَد/,wamda:/wamda|ومضة/,miyar:/miyar|معيار|مِعيار/,ocean:/ocean depths/,sunset:/sunset boulevard/,forest:/forest canopy/,minimal:/modern minimalist/,golden:/golden hour/,arctic:/arctic frost/,desert:/desert rose/,tech:/tech innovation/,botanical:/botanical garden/,galaxy:/midnight galaxy/}))if(re.test(s))return key;
 return brands[fallback]?fallback:'wamda';
}
export const fontCss='https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&family=Montserrat:wght@400;600;700;800&family=Noto+Sans+Arabic:wght@400;500;600;700;800;900&family=Noto+Kufi+Arabic:wght@400;600;700;800;900&family=Noto+Naskh+Arabic:wght@400;700&family=Tajawal:wght@400;500;700;800;900&display=swap';
export async function loadFonts(id){
 if(!document.fonts)throw Error('المتصفح لا يدعم تحميل الخطوط');
 const b=brands[id]||brands.wamda;
 const required=[['800',b.font,'عنوان عربي واضح'],['400',b.font,'تعليق صوتي باللغة العربية'],['700',b.latin,'WAMDA 0123456789'],['400',b.latin,'English subtitles']];
 if(id==='watad')required.push(['800','Noto Kufi Arabic','وَتَد تِك']);
 const all=Promise.all(required.map(async([weight,family,example])=>{
  const faces=await document.fonts.load(weight+' 32px "'+family+'"',example);
  if(!faces.length||faces.some(f=>f.status!=='loaded'))throw Error('تعذر تحميل خط '+family);
 }));
 let timer;try{await Promise.race([all,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('انتهت مهلة تحميل الخطوط المعتمدة')),25000))]);}finally{clearTimeout(timer);}
}
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>1-Math.pow(1-clamp(x),3);
export function draw(ctx,canvas,s,index,t,opt={}){
 const id=opt.brand||'wamda',b=brands[id]||brands.wamda,scene=s[index]||{h:'فكرتك التالية',n:''},v=opt.visual||{},mode=motionModes.includes(v.mode)?v.mode:'focus',duration=Math.max(.1,opt.duration||4),u=clamp(t/duration),speed=opt.tempo||1,entry=ease(t*3.6*speed);
 const isLight=b.light||(id==='wamda'&&(mode==='lightdark'?u>=.5:index%3===1)),bg=isLight?(b.light?b.bg:'#E6EAF2'):b.bg,fg=isLight?(b.light?b.fg:'#0B1020'):b.fg,accent=b.accent,secondary=b.secondary,card=isLight?'#FFFFFF':id==='watad'?'#18212A':id==='wamda'?'#151F35':b.bg,sub=isLight?'#435166':b.muted,line=isLight?secondary+'32':secondary+'55',latin=b.latin,af=b.font;
 const headFont=id==='watad'?'Noto Kufi Arabic':af;
 const story=opt.format==='story',carousel=opt.format==='carousel';
 const ar=String(scene.n||''),en=String(v.en||scene.en||''),title=String(scene.h||'');
 const items=Array.isArray(v.items)?v.items.filter(x=>typeof x==='string'&&x.trim()).slice(0,3):[];
 const words=items.length?items:[String(v.k||title).slice(0,38)];
 const source=String(opt.source||'').trim();
 ctx.save();ctx.setTransform(canvas.width/720,0,0,canvas.height/1280,0,0);
 const rr=(x,y,w,h,r,fill,stroke)=>{if(w<=0||h<=0)return;ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}};
 const rect=(x,y,w,h,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)};
 const ln=(x,y,x2,y2,color,width=2)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()};
 const text=(str,x,y,size,color,weight=700,family=af,dir='rtl',align='center',max=640)=>{ctx.direction=dir;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=weight+' '+size+'px "'+family+'"';ctx.fillStyle=color;ctx.fillText(String(str),x,y,max);};
 const para=(str,x,y,maxW,size,min,maxLines,color,weight=700,family=af,dir='rtl',align='center',leading=1.35)=>{
  const ws=String(str).trim().split(/\s+/).filter(Boolean);if(!ws.length)return;
  let ls=[],sz=size;
  for(;sz>=min;sz-=2){ctx.font=weight+' '+sz+'px "'+family+'"';ls=[];let current='';for(const w of ws){const p=(current+' '+w).trim();if(current&&ctx.measureText(p).width>maxW){ls.push(current);current=w;}else current=p;}if(current)ls.push(current);if(ls.length<=maxLines&&ls.every(w=>ctx.measureText(w).width<=maxW))break;}
  sz=Math.max(min,sz);if(ls.length>maxLines){ls=ls.slice(0,maxLines);ls[maxLines-1]+='…';}
  ls.forEach((w,i)=>text(w,x,y+(i-(ls.length-1)/2)*sz*leading,sz,color,weight,family,dir,align,maxW));
 };
 const path=(pts,fill)=>{ctx.fillStyle=fill;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
 function mark(x,y){
  if(id==='wamda')path([[x+13,y],[x-11,y+32],[x+3,y+32],[x-4,y+55],[x+23,y+20],[x+8,y+20]],isLight?secondary:fg);
  else if(id==='watad'){path([[x,y],[x-23,y+43],[x,y+54]],accent);path([[x,y],[x+23,y+43],[x,y+54]],secondary);path([[x,y+19],[x-10,y+40],[x+10,y+40]],bg);}
  else if(id==='miyar'){rect(x-19,y+7,7,40,secondary);rect(x-7,y+7,7,27,secondary);rect(x+5,y+7,7,33,secondary);rect(x+17,y+7,7,40,accent);}
  else {rr(x-17,y+10,35,35,5,secondary);rect(x-6,y+21,13,13,bg);}
 }
 rect(0,0,720,1280,bg);
 if(id==='watad'||(!isLight&&id!=='miyar')){ctx.globalAlpha=id==='watad'?.12:.10;for(let x=0;x<=720;x+=48)ln(x,0,x,1280,secondary,1);for(let y=0;y<=1280;y+=48)ln(0,y,720,y,secondary,1);ctx.globalAlpha=1;}
 else{rect(0,0,12,1280,secondary);for(let y=176;y<1150;y+=146)ln(40,y,680,y,line,.7);}
 const top=carousel?100:story?100:166;
 if(id==='watad')rr(50,top-13,256,71,20,card,line);
 mark(85,top);
 text(b.name,120,top+14,20,fg,800,latin,'ltr','left',210);
 text(b.ar,120,top+40,16,sub,700,af,'rtl','left',210);
 rr(525,top+4,145,43,15,card,line);text(String(index+1).padStart(2,'0')+' / '+String(s.length).padStart(2,'0'),597,top+26,20,fg,700,latin,'ltr');
 const pw=620*(index+u)/Math.max(1,s.length);
 rr(50,top+83,620,5,2,line);
 if(id==='watad'){const grad=ctx.createLinearGradient(50,0,670,0);grad.addColorStop(0,accent);grad.addColorStop(1,secondary);rr(50,top+83,pw,5,2,grad);}else rr(50,top+83,pw,5,2,secondary);
 const shift=carousel?-45:story?-35:0;
 ctx.save();ctx.translate(0,shift);
 // Title is the main hierarchy. Preserve the full Arabic run, not isolated glyphs.
 ctx.save();ctx.globalAlpha=.3+.7*entry;ctx.translate(0,20*(1-entry));para(title,360,327,600,id==='miyar'?68:60,34,3,fg,800,headFont);ctx.restore();
 const y=445,boxH=375;
 if(mode==='roles'){
  const count=Math.min(3,words.length);for(let i=0;i<count;i++){const f=ease(t*3*speed-i*.35),x=58+(i%2)*312,yy=y+20+Math.floor(i/2)*156;ctx.save();ctx.globalAlpha=.25+.75*f;ctx.translate(0,22*(1-f));rr(x,yy,count===1?604:292,139,16,card,line);rr(x+18,yy+17,40,40,10,secondary);text(String(i+1).padStart(2,'0'),x+38,yy+37,17,isLight?'#FFFFFF':bg,800,latin,'ltr');para(words[i],x+(count===1?302:146),yy+93,count===1?560:258,30,18,2,fg,800);ctx.restore();}
 }else if(mode==='steps'){
  const count=Math.min(3,Math.max(1,words.length));
  for(let i=0;i<count;i++){const f=ease(t*3*speed-i*.38),yy=y+18+i*112;ctx.save();ctx.globalAlpha=.2+.8*f;ctx.translate(28*(1-f),0);rr(60,yy,600,91,16,card,line);rr(78,yy+17,59,57,12,secondary);text(String(i+1).padStart(2,'0'),108,yy+45,24,isLight?'#FFFFFF':bg,800,latin,'ltr');para(words[i],396,yy+46,475,32,20,2,fg,700);ctx.restore();}
 }else if(mode==='compare'||mode==='lightdark'){
  const left=words[0]||title,right=words[1]||'';
  rr(52,y+20,616,294,24,card,line);
  const split=360+Math.sin(u*Math.PI*2)*75;
  ctx.save();ctx.beginPath();ctx.roundRect(53,y+21,614,292,23);ctx.clip();
  rect(54,y+22,split-54,290,isLight?secondary+'18':secondary+'30');
  rect(split,y+22,668-split,290,id==='wamda'?'#0B1020':card);
  para(left,197,y+153,255,34,21,3,fg,800);
  para(right,520,y+153,250,34,21,3,id==='wamda'?'#E6EAF2':fg,800);
  ctx.restore();ln(split,y+24,split,y+311,secondary,3);rr(split-29,y+136,58,58,29,secondary);text('↔',split,y+165,28,isLight?'#FFFFFF':bg,700,latin,'ltr');
 }else if(mode==='network'){
  const nodes=[[360,y+68],[177,y+253],[543,y+253]];
  nodes.forEach(([x,yy],i)=>{if(!words[i])return;const f=ease(t*2.4*speed-i*.25);ln(360,y+193,360+(x-360)*f,y+193+(yy-y-193)*f,secondary,3);rr(x-117,yy-35,234,70,15,card,line);para(words[i],x,yy,210,27,18,2,fg,700);});
  rr(316,y+149,88,88,19,secondary);text('✦',360,y+193,49,isLight?'#FFFFFF':bg,800,latin,'ltr');
 }else if(mode==='device'){
  rr(185,y,350,360,32,card,secondary);rr(206,y+20,308,320,22,bg,line);rr(290,y+34,140,12,6,secondary);
  words.forEach((w,i)=>{let f=ease(t*3*speed-i*.4),yy=y+81+i*78;ctx.save();ctx.globalAlpha=.2+.8*f;rr(225,yy,270,61,12,card,line);rr(239,yy+15,31,31,8,secondary);para(w,377,yy+30,202,25,17,2,fg,700);ctx.restore();});
 }else if(mode==='countdown'){
  const rem=Math.max(1,Math.ceil(duration-t)),f=1-u;rr(155,y+15,410,318,28,card,line);
  text(String(rem).padStart(2,'0'),360,y+142,122,secondary,900,latin,'ltr');
  rr(215,y+246,290,9,4,line);rr(215,y+246,290*f,9,4,secondary);
  para(words[0],360,y+283,340,24,18,1,fg,700);
 }else if(mode==='outro'){
  rr(60,y+20,600,300,24,card,line);text('✓',360,y+102,64,secondary,800,latin,'ltr');para(words[0],360,y+218,530,48,27,3,fg,800);
 }else{
  ctx.save();ctx.translate(360,y+160);const sc=.92+.08*entry;ctx.scale(sc,sc);
  rr(-283,-145,566,290,24,card,line);
  if(mode==='hook'){rect(-283,-145,566,7,secondary);text('01',-225,-82,40,secondary,900,latin,'ltr');}
  else {for(let i=0;i<3;i++)rr(-242+i*168,-105,135,10,4,secondary+'66');}
  para(words[0]||title,0,12,504,55,29,3,fg,800,headFont);ctx.restore();
 }
 // WATAD has a high-contrast takeaway, then bilingual detail. WAMDA uses one lime accent.
 const key=String(v.takeaway||v.k||title);
 rr(52,828,616,70,14,id==='watad'?accent:id==='miyar'?secondary:id==='wamda'?accent:card,line);
 para(key,360,863,565,32,21,2,id==='watad'?'#0F1419':id==='miyar'?'#FFFFFF':id==='wamda'?'#0B1020':fg,800);
 const subtitleY=965;
 rr(52,918,616,181,15,card,line);
 para(ar,360,subtitleY,566,30,20,4,fg,500,af,'rtl','center',1.3);
 if(en){ln(80,1026,640,1026,line,1);para(en,360,1063,564,23,16,2,sub,600,latin,'ltr','center',1.25);}
 else if(id==='watad'||id==='wamda')text('EN —',360,1063,16,sub,400,latin,'ltr');
 ctx.restore();
 const bottom=carousel?1108:story?1170:1136;
 ln(50,bottom-16,670,bottom-16,line,1);
 text(b.handle||b.name,50,bottom+11,19,sub,600,latin,'ltr','left',285);
 if(id==='miyar')text('نفهم التقنية ونختبرها',665,bottom+11,19,secondary,700,af,'rtl','right',305);
 else if(id==='watad')para(source||'المصدر غير مرفق',665,bottom+11,320,16,13,2,sub,500,af,'rtl','right');
 else text('TECH / EDITORIAL',665,bottom+11,15,sub,600,latin,'ltr','right',285);
 ctx.restore();
}
