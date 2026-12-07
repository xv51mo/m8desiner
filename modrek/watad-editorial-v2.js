// Watad: original semantic illustrations, no external images or fake product screenshots.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**3;
const rules=[
 ['oil',/نفط|تكرير|بترول|مصفاة|refin|petroleum|oil/i],
 ['energy',/طاقة|شمس|بطاري|كهرباء|solar|energy|battery/i],
 ['security',/أمن|اختراق|تشفير|خصوصية|حماية|security|cyber|password/i],
 ['code',/برمج|كود|مطور|بايثون|python|code|developer|github/i],
 ['research',/بحث|مصدر|دراس|مراجع|research|paper|notebooklm/i],
 ['media',/تصميم|فيديو|مونتاج|صورة|صور|محتوى|video|design|image|canva/i],
 ['data',/بيانات|تحليل|إحصا|جدول|data|excel|analysis/i],
 ['chat',/محادث|دردشة|برومبت|طلب|chatgpt|prompt|gemini|claude/i],
 ['chip',/ذكاء|معالج|نموذج|روبوت|ai\b|chip|model/i],
 ['device',/تطبيق|موقع|هاتف|برنامج|app|device|phone/i]
];
export const subjects=rules.map(x=>x[0]);
export function subjectOf(s){const t=[s?.h,s?.n,s?.v?.k,...(Array.isArray(s?.v?.items)?s.v.items:[])].join(' ');return rules.find(x=>x[1].test(t))?.[0]||'editorial';}
export function segmentText(s,max=45){const words=String(s||'').trim().split(/\s+/).filter(Boolean),out=[];let cur='';for(const w of words){if(cur&&(cur.length+w.length+1>max||(/[.!؟؛،:]$/.test(cur)&&cur.length>max*.43))){out.push(cur);cur='';}cur=(cur+' '+w).trim();}if(cur)out.push(cur);return out;}
function weight(s){return Math.max(1,String(s).replace(/\s/g,'').length);}
export function captionAt(s,t,d,max=46){const parts=segmentText(s,max),sum=parts.reduce((a,b)=>a+weight(b),0);if(!parts.length)return '';let p=clamp(t/Math.max(.01,d))*sum;for(const w of parts){p-=weight(w);if(p<=0)return w;}return parts.at(-1);}
// Detect low-energy intervals from the actual audio; choose nearby pauses for scene boundaries.
export function sceneDurations(scenes,audio){const weights=scenes.map(s=>weight(s.n)),sum=weights.reduce((a,b)=>a+b,0);if(!audio)return weights.map(()=>4);const d=audio.duration;if(scenes.length<2)return [d];const nominal=weights.map(w=>d*w/sum);if(!Number.isFinite(d)||d<=0||d<scenes.length*.3)return nominal;
 const ch=audio.getChannelData(0),step=Math.max(1,Math.round(audio.sampleRate*.02)),rms=[];for(let i=0;i<ch.length;i+=step){let a=0;const end=Math.min(ch.length,i+step);for(let j=i;j<end;j++)a+=ch[j]*ch[j];rms.push(Math.sqrt(a/(end-i)));}const sorted=[...rms].sort((a,b)=>a-b),threshold=Math.max(.003,sorted[Math.floor(sorted.length*.7)]*.18),pauses=[];
 for(let i=0;i<rms.length;){if(rms[i]>threshold){i++;continue;}let j=i+1;while(j<rms.length&&rms[j]<=threshold)j++;if(j-i>=5)pauses.push((i+j)*step/(2*audio.sampleRate));i=j;}
 const edges=[0],min=Math.min(.65,d/(scenes.length*2));let target=0;for(let i=0;i<scenes.length-1;i++){target+=nominal[i];const lo=edges.at(-1)+min,hi=d-min*(scenes.length-i-1),base=Math.max(lo,Math.min(hi,target)),near=pauses.filter(x=>x>=lo&&x<=hi&&Math.abs(x-base)<=Math.min(.9,nominal[i]*.35));near.sort((a,b)=>Math.abs(a-base)-Math.abs(b-base));edges.push(near[0]??base);}edges.push(d);return edges.slice(1).map((v,i)=>v-edges[i]);}
export function drawEditorial(ctx,{x=50,y,w=620,h,subject,phase=0,still=false,words=[],image=null,palette:P}){
 const A=P.teal,B=P.amber,F=P.ink,L=P.line,G=P.bg,C=P.card;
 const q=still?1:ease(phase*5),midY=y+h/2,part=Math.min(words.length-1,Math.floor(clamp(phase)*words.length)),active=words[Math.max(0,part)]||'';
 const rr=(x,y,w,h,r,fill,stroke)=>{if(w<=0||h<=0)return;ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}};
 const line=(a,b,c,d,col=A,width=2)=>{ctx.beginPath();ctx.strokeStyle=col;ctx.lineWidth=width;ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();};
 const circle=(a,b,r,col)=>{ctx.beginPath();ctx.arc(a,b,Math.max(.1,r),0,Math.PI*2);ctx.fillStyle=col;ctx.fill();};
 const txt=(s,a,b,size=22,col=F,align='center',dir='rtl')=>{ctx.font='700 '+size+'px "'+(dir==='ltr'?'Inter':'Noto Sans Arabic')+'"';ctx.textAlign=align;ctx.textBaseline='middle';ctx.direction=dir;ctx.fillStyle=col;ctx.fillText(s,a,b,align==='center'?w*.42:w*.46);};
 rr(x,y,w,h,18,C,L);ctx.save();ctx.beginPath();ctx.roundRect(x+1,y+1,w-2,h-2,17);ctx.clip();
 const grad=ctx.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#20343A');grad.addColorStop(1,G);ctx.fillStyle=grad;ctx.fillRect(x,y,w,h);
 const ax=x+w*.25,ay=midY,scale=Math.min(w*.37/200,h*.7/180);
 ctx.save();ctx.translate(ax,ay);ctx.scale(scale,scale);ctx.globalAlpha=.35+.65*q;
 if(image&&image.width&&image.height){const iw=230,ih=180,ratio=Math.max(iw/image.width,ih/image.height);ctx.save();ctx.beginPath();ctx.roundRect(-115,-90,iw,ih,12);ctx.clip();ctx.drawImage(image,-image.width*ratio/2,-image.height*ratio/2,image.width*ratio,image.height*ratio);ctx.restore();}
 else if(subject==='oil'){for(let i=0;i<3;i++){const a=-86+i*62,t=-64+(i%2)*18;rr(a,t,36,112-t-64,12,i===1?B:A);line(a+18,t,a+18,t-21,F,4);line(a+36,12,a+54,12,F,4);line(a+54,12,a+54,-24,F,4);}line(-98,55,100,55,F,3);rr(-95,62,190,20,6,L);for(let i=0;i<5;i++)circle(-75+i*37,72,4,i/5<phase?A:B);}
 else if(subject==='energy'){circle(52,-47,23,B);for(let i=0;i<8;i++){const a=i*Math.PI/4;line(52+Math.cos(a)*30,-47+Math.sin(a)*30,52+Math.cos(a)*40,-47+Math.sin(a)*40,B,3);}rr(-95,-25,132,78,4,A);for(let i=1;i<4;i++)line(-95+i*33,-25,-95+i*33,53,G,2);for(let i=1;i<3;i++)line(-95,-25+i*26,37,-25+i*26,G,2);line(-30,53,-30,79,F,5);line(-70,79,12,79,F,5);rr(52,15,43,65,7,L,F);rr(64,8,19,8,2,F);rr(59,73-51*q,29,51*q,3,B);}
 else if(subject==='security'){ctx.beginPath();ctx.moveTo(0,-85);ctx.lineTo(76,-55);ctx.lineTo(63,27);ctx.quadraticCurveTo(52,62,0,83);ctx.quadraticCurveTo(-52,62,-63,27);ctx.lineTo(-76,-55);ctx.closePath();ctx.fillStyle='#22474A';ctx.fill();ctx.strokeStyle=A;ctx.lineWidth=4;ctx.stroke();rr(-35,-5,70,52,9,B);ctx.beginPath();ctx.arc(0,-6,23,Math.PI,0);ctx.strokeStyle=F;ctx.lineWidth=8;ctx.stroke();circle(0,16,7,G);line(0,16,0,29,G,5);}
 else if(subject==='code'){rr(-99,-72,198,144,12,G,A);line(-99,-43,99,-43,L,2);for(let i=0;i<3;i++)circle(-81+i*14,-57,4,i===0?A:B);for(let i=0;i<5;i++){let a=-79+(i%2)*17;line(a,-24+i*17,a+(44+(i*19)%75)*q,-24+i*17,i%2?B:A,5);}txt('{ }',61,47,24,F,'center','ltr');}
 else if(subject==='research'){for(let i=2;i>=0;i--){ctx.save();ctx.translate(i*16-15,i*9-8);rr(-65,-73,119,136,8,i===0?F:L,i===0?A:B);for(let j=0;j<5;j++)line(-48,-45+j*17,25-(j%2)*20,-45+j*17,i===0?G:F,3);ctx.restore();}ctx.beginPath();ctx.arc(54,41,29,0,Math.PI*2);ctx.strokeStyle=A;ctx.lineWidth=8;ctx.stroke();line(74,62,99,85,B,9);}
 else if(subject==='media'){rr(-97,-63,194,125,10,G,A);ctx.beginPath();ctx.moveTo(-81,43);ctx.lineTo(-29,-14);ctx.lineTo(7,20);ctx.lineTo(38,-31);ctx.lineTo(81,43);ctx.closePath();ctx.fillStyle=A;ctx.fill();circle(62,-34,13,B);rr(-95,70,190,18,4,L);for(let i=0;i<5;i++)rr(-91+i*38,73,32,12,2,i/5<=phase?B:A);}
 else if(subject==='data'){line(-91,69,94,69,F,3);line(-91,69,-91,-67,F,3);for(let i=0;i<5;i++){const ht=[45,91,63,116,138][i]*q;rr(-76+i*34,69-ht,24,ht,4,i===4?B:A);} }
 else if(subject==='chat'){rr(-95,-76,158,70,15,A);rr(-35,12,130,68,15,B);for(let i=0;i<3;i++){line(-76,-55+i*16,34-i*13,-55+i*16,G,4);line(-17,31+i*15,74-i*11,31+i*15,G,4);}circle(-75,0,5,A);circle(76,-3,5,B);}
 else if(subject==='chip'){rr(-55,-55,110,110,13,'#203A3E',A);rr(-29,-29,58,58,8,A);txt('AI',0,0,24,G,'center','ltr');for(let i=0;i<5;i++){const a=-40+i*20;line(a,-55,a,-83,B,4);line(a,55,a,83,B,4);line(-55,a,-83,a,A,4);line(55,a,83,a,A,4);circle(a,-85,4,F);}}
 else if(subject==='device'){rr(-57,-85,114,170,18,G,A);rr(-43,-66,86,127,8,C);rr(-30,-47,60,33,6,A);for(let i=0;i<3;i++)rr(-31,-4+i*19,61,12,3,i===0?B:L);circle(0,72,5,F);}
 else{rr(-86,-64,172,128,12,G,A);line(-64,-38,63,-38,A,8);for(let i=0;i<4;i++)line(-64,-13+i*19,63-i*13,-13+i*19,i===0?B:L,6);rr(36,35,48,44,7,B);}
 ctx.restore();
 line(x+w*.49,y+16,x+w*.49,y+h-16,L,1);
 const tx=x+w*.97,tw=w*.43;ctx.textAlign='right';ctx.direction='rtl';ctx.font='700 26px "Noto Sans Arabic"';const lines=[];let cur='';for(const word of active.split(/\s+/)){const next=(cur+' '+word).trim();if(cur&&ctx.measureText(next).width>tw){lines.push(cur);cur=word;}else cur=next;}if(cur)lines.push(cur);
 const num=lines.length>4?4:lines.length;for(let i=0;i<num;i++)txt(lines[i]+(i===3&&lines.length>4?'…':''),tx,midY+(i-(num-1)/2)*32,26,F,'right');
 for(let i=0;i<Math.max(1,words.length);i++)rr(x+w*.54+i*29,y+h-22,23,4,2,i===part?B:A);
 ctx.restore();
}
