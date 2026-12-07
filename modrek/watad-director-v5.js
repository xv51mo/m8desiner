// Semantic shot planning: layout family is a preference, not a locked slide.
const families={auto:['kinetic','collage','dashboard','editorial','split','minimal','poster'],kinetic:['kinetic','editorial','dashboard','poster','split','minimal','collage'],collage:['collage','dashboard','split','minimal','editorial','poster','kinetic'],editorial:['editorial','collage','dashboard','split','minimal','kinetic','poster'],split:['split','collage','dashboard','editorial','kinetic','minimal','poster'],dashboard:['dashboard','editorial','split','collage','kinetic','poster','minimal'],poster:['poster','kinetic','collage','dashboard','split','editorial','minimal'],minimal:['minimal','editorial','collage','split','dashboard','kinetic','poster'],classic:['classic']};
const rules=[
 ['installation',/ألواح|الواح|تنصيب|تركيب|solar panel|installation|photovoltaic/i,'solar photovoltaic rooftop installation'],
 ['inverter',/محول|تحويل|انفرتر|inverter|converter/i,'solar power inverter electrical equipment'],
 ['grid',/مولد|الشبكة|انقطاع|كهرباء|generator|power grid|electricity/i,'electric power transmission infrastructure'],
 ['future',/مستقبل|مستدام|تلوث|مشرق|نظيف|renewable|future|sustainable/i,'renewable energy wind turbines landscape'],
 ['sun',/شمس|شمسي|solar|sunlight/i,'solar panels sunlight landscape'],
 ['trade',/تجارة|شحن|استيراد|تصدير|trade|shipping|export/i,'container ship cargo port'],
 ['finance',/أسعار|اسعار|تضخم|مال|اقتصاد|inflation|economy|finance/i,'financial district city skyline'],
 ['oil',/نفط|تكرير|مصفاة|petroleum|refinery/i,'oil refinery industrial plant'],
 ['code',/برمج|كود|python|code|software/i,'computer programming workstation'],
 ['research',/بحث|دراس|مصادر|research|study/i,'library research books'],
 ['security',/أمن|تشفير|security|cyber/i,'computer server equipment'],
 ['chip',/ذكاء|معالج|روبوت|ai\b|chip|robot/i,'computer processor circuit board']
];
export function shotFor(scene,i=0){const h=String(scene?.h||''),n=String(scene?.n||''),en=String(scene?.v?.en||'');let match=rules.find(x=>x[1].test(h))||rules.find(x=>x[1].test(n+' '+en));const isEnergy=/شمس|طاق|كهرب|solar|energy|power/i.test(h+' '+n+' '+en);if(isEnergy){if(/مستقبل|مشرق/.test(h))match=rules.find(x=>x[0]==='future');else if(/فرق|أمس|اليوم|مقارن|(?:^|\s)(?:قبل|بعد)(?:\s|$)/.test(h))match=rules.find(x=>x[0]==='grid');else if(/خطوات|تنصيب|تركيب/.test(h))match=rules.find(x=>x[0]==='installation');else if(/شمس/.test(h))match=rules.find(x=>x[0]==='sun');}
 return {kind:match?.[0]||'abstract',query:match?.[2]||'',index:i};
}
export function directLayout(scene,i,style='auto',seed=''){const seq=families[style]||families.auto;if(seq.length===1)return seq[0];const offset=style==='auto'?Array.from(seed).reduce((a,c)=>a+c.charCodeAt(0),0)%seq.length:0;return seq[(offset+i)%seq.length];}
export function drawShot(ctx,x,y,w,h,shot,u=0){
 const A='#00C2A8',B='#F4A261',W='#F5F7FA',G='#0F1419',D='#24343C';
 ctx.save();ctx.translate(x,y);ctx.scale(w/600,h/300);
 const rect=(a,b,c,d,col)=>{ctx.fillStyle=col;ctx.fillRect(a,b,c,d)},line=(a,b,c,d,col=W,sz=3)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.strokeStyle=col;ctx.lineWidth=sz;ctx.stroke()},circle=(a,b,r,col)=>{ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fillStyle=col;ctx.fill()},poly=(pts,col)=>{ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=col;ctx.fill()};
 const grad=ctx.createLinearGradient(0,0,0,300);grad.addColorStop(0,'#17333C');grad.addColorStop(1,G);rect(0,0,600,300,grad);
 const k=shot?.kind||'abstract';
 function panel(a,b,scale=1){ctx.save();ctx.translate(a,b);ctx.scale(scale,scale);poly([[0,0],[175,0],[206,100],[30,100]],'#285563');for(let i=1;i<5;i++)line(i*35,0,i*35+30,100,A,2);for(let j=1;j<4;j++)line(j*7.5,j*25,175+j*7.5,j*25,A,2);line(0,0,175,0,W,2);line(30,100,206,100,W,2);line(70,100,70,125,W,4);line(170,100,170,125,W,4);ctx.restore();}
 function tower(a,b){line(a,b,a-34,b+148,W,4);line(a,b,a+34,b+148,W,4);for(let j=1;j<5;j++){line(a-7*j,b+29*j,a+7*j,b+29*j,A,2);line(a-7*j,b+29*j,a+7*(j-1),b+29*(j-1),A,2);}line(a-48,b+38,a+48,b+38,W,3);line(a-40,b+69,a+40,b+69,W,3);}
 if(k==='sun'||k==='installation'){circle(470-70*u,65,39,B);poly([[0,210],[100,150],[240,205],[360,139],[600,210],[600,300],[0,300]],'#29474A');panel(55,165,.8);panel(285,150,1);if(k==='installation'){line(245,20,245,280,W,2);for(let j=0;j<3;j++)circle(245,65+j*60,7,A);}}
 else if(k==='grid'||k==='inverter'){if(k==='grid'){tower(120,70);tower(480,55);line(120,108,480,93,B,3);line(120,139,480,124,B,3);for(let j=0;j<3;j++)circle(120+((u*360+j*120)%360),108,5,A);}else{rect(180,45,240,210,D);rect(210,72,180,65,A);rect(220,90,120*u,22,G);line(180,185,70,185,B,5);line(420,185,530,185,A,5);for(let j=0;j<4;j++)circle(220+j*48,205,9,j===Math.floor(u*4)%4?B:W);}}
 else if(k==='future'){for(let j=0;j<6;j++){let a=40+j*83,b=100+(j*31%95);rect(a,b,56,280-b,D);for(let r=b+15;r<265;r+=24)rect(a+12,r,8,10,A);}for(let j=0;j<2;j++){let a=120+j*360;line(a,85,a,255,W,4);for(let q=0;q<3;q++){let p=u*6.28+q*2.094;line(a,85,a+Math.cos(p)*55,85+Math.sin(p)*55,B,7);}}panel(260,202,.46);}
 else if(k==='trade'){rect(60,177,475,36,D);poly([[60,213],[535,213],[490,250],[130,250]],A);for(let j=0;j<5;j++)for(let q=0;q<2;q++)rect(135+j*62,115+q*28,55,23,(j+q)%2?B:'#507D83');for(let j=0;j<4;j++)line(0,260+j*9,600,260+j*9,'#397272',2);}
 else if(k==='finance'){for(let j=0;j<7;j++){let a=38+j*80,b=85+(j*47%110);rect(a,b,58,280-b,D);for(let q=b+15;q<265;q+=24)rect(a+12,q,8,10,j%2?A:B);}}
 else if(k==='oil'){for(let j=0;j<4;j++){let a=65+j*140,b=60+(j%2)*65;rect(a,b,55,260-b,D);rect(a-5,b,65,12,A);line(a+27,b,a+27,b-30,B,4);line(a+55,220,a+120,220,W,3);}}
 else if(k==='chip'||k==='code'||k==='security'){rect(170,40,260,220,D);rect(230,100,140,100,A);for(let j=0;j<6;j++){line(170,65+j*32,100,65+j*32,B,4);line(430,65+j*32,500,65+j*32,B,4);circle(100,65+j*32,5,W);circle(500,65+j*32,5,W);}}
 else if(k==='research'){for(let j=0;j<3;j++){rect(125+j*25,45+j*25,255,190,j===2?W:D);for(let q=0;q<5;q++)line(150+j*25,85+j*25+q*22,340+j*25,85+j*25+q*22,j===2?G:A,3);}}
 else{for(let j=0;j<5;j++){let a=60+j*110,b=120+Math.sin(j*1.4+u)*45;circle(a,b,20,j===shot?.index%5?B:A);if(j)line(a-110,120+Math.sin((j-1)*1.4+u)*45,a,b,W,2);}}
 ctx.restore();
}
