import {plan3D,create3DRenderer} from './alabd-3d.js?v=1';
import {runCompany,jsonObject} from './execution-runtime.js?v=11';
import {directMotionIdea,drawGraph} from '../watad-ai-director-v2.js?v=40';
import {makeTimeline,sceneAt} from '../watad-animation-v1.js';
import {cloudWriter,cloudReady,sceneIllustrator} from '../watad-cloud-animation-v1.js?v=25';
import {localAnswer,releaseLocal} from '../watad-local-ai-v10.js?v=23';
const BASE='https://modrek-fenrir.mohamaddoured.workers.dev';
const str=(v,n=1000)=>String(v??'').trim().slice(0,n);
const guard=signal=>{if(signal?.aborted)throw Error('أوقف المستخدم التنفيذ.');};
export function classifyRequest(text){
 const q=str(text,2000);
 if(/^(هلو|هلا|مرحبا|السلام عليكم|شلونك|شونك|هاي|hello|hi)[!؟?. ]*$/i.test(q))return 'chat';
 const video=/فيديو|فديو|فيدو|موشن|تحريك|انيميشن|أنيميشن|انميشن|ريلز?|مونتاج|motion|animation|video|reel|commercial clip|مشهد متحرك/i.test(q);
 const three=/ثلاثي|ثري دي|3\s*d|cgi|مجسم|مجسّم|blender/i.test(q);
 const action=/(?:^|\s)(?:صمم\S*|سوي\S*|سوّي\S*|اصنع|أنشئ|انشئ|انشأ|ابني|ابنِ|برمج\S*|طور\S*|طوّر\S*|نفذ\S*|نفّذ\S*|انتج\S*|أنتج\S*|جهز\S*|جهّز\S*|اريد|أريد|ابي|اعمل|make|create|build|design|produce)(?:\s|$)/i.test(q);
 if(/^(?:جاوبني|أجبني|اجبني|رد علي|اكتب لي نص فقط|نص فقط|بدون فيديو|سؤال)(?:\s|$)/.test(q))return 'chat';
 if(!action&&/^(?:ما هو|ما هي|ما الفرق|ما سبب|ماهو|ماهي|ماذا|لماذا|ليش|كيف|شلون|شون|هل|متى|وين|أين|كم|اشرح لي|اشرحلي|وضح لي|شنو|what|why|how|when|where)(?:\s|$)/i.test(q))return 'chat';
 if(video||(three&&/اعلان|إعلان|commercial|advertisement/i.test(q)))return three?'video3d':'video';
 if(action&&/موقع|تطبيق|منصة|منصه|برمج|لوحة تحكم|صفحة هبوط|website|web app|landing page|dashboard|html|react|saas/i.test(q))return 'web';
 if(three)return 'model';
 if(/شعار|لوجو|لوغو|هوية|هويه|بوستر|ملصق|غلاف|تصميم|صمم|صورة|صوره|اعلان|إعلان|logo|poster|brand|graphic|illustration|image/i.test(q))return 'design';
 return 'video';
}
export const paths={web:'Web Development',design:'Graphic Design',model:'3D Production',video:'Motion Graphics',video3d:'3D Production'};
export function resolveRequest(text,previous=null){
 const input=str(text,1600);if(!input)throw Error('اكتب طلبك.');
 const reference=/^(?:سويها|سويه|سوّيها|سوّيه|خليها|خليه|حولها|حوله|حوّلها|حوّله|حوّل|حول|كمل|كمّل|عيدها|عيده|اعد|أعد|عدلها|عدّلها|اختصره|اختصرها|طوله|طولها)(?:\s|$)/.test(input)||/(?:الموضوع السابق|الطلب السابق|الفيديو السابق|نفس الموضوع|نفس الفكرة|هذا الموضوع|الفكرة السابقة|هذا النص|هذا الكلام)/.test(input);
 const brief=previous?.text&&reference?str(previous.text+'\nالتعديل المطلوب: '+input,1600):input;
 let kind=classifyRequest(input);
 if(previous&&reference&&!/فيديو|فديو|موشن|ريل|تحريك|3\s*d|ثلاثي|مجسم|شعار|بوستر|موقع|تطبيق|صورة|تصميم|نص فقط/i.test(input)&&['video','video3d','web','model','design'].includes(previous.kind))kind=previous.kind;
 return {kind,brief,name:str(input,75),goal:str(input,220),audience:'الجمهور المناسب للطلب'};
}
export async function routeRequest(text,ai,previous=null){return resolveRequest(text,previous);}
export async function connectAI(password,{progress=()=>{},ready=cloudReady,writer=cloudWriter}={}){
 if(!password||!password.trim())throw Error('أدخل رمز وتد الحالي من زر الرمز لتشغيل الموظفين.');
 progress('العبد: أفحص اتصال الخادم…');
 await ready();
 const cloud=writer(password);
 // Verify authenticated inference before starting a multi-role job.
 progress('العبد: أختبر استجابة الذكاء السحابي…');
 try{const answer=await cloud('Reply OK only.',{system:'Return OK only.',maxTokens:100});if(!String(answer||'').trim())throw Error('رد فارغ من نموذج النص.');}
 catch(e){throw Error('فشل اختبار الذكاء السحابي: '+String(e.message||e)+'؛ لم أحمّل Qwen ولم أبدأ تكليف الموظفين.');}
 progress('العبد: الاتصال بالذكاء السحابي ناجح، أبدأ تنفيذ الطلب.');
 return {ai:cloud,cloudError:''};
}
async function voiceAudio(text,password){if(!password)throw Error('التعليق الصوتي يحتاج رمز وتد الحالي.');if(!text||text.length>1500)throw Error('نص التعليق غير صالح أو يتجاوز حد الخادم.');const res=await fetch(BASE+'/',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+password},body:JSON.stringify({text}),signal:AbortSignal.timeout(180000)});if(!res.ok)throw Error('صوت Fenrir: '+res.status+' — '+(await res.text()).slice(0,150));const blob=await res.blob(),bytes=await blob.arrayBuffer();if(bytes.byteLength<44||new DataView(bytes).getUint32(0)!==0x52494646||new DataView(bytes).getUint32(8)!==0x57415645)throw Error('لم يرجع الخادم صوت WAV صالحًا.');const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)throw Error('Web Audio غير متاح.');const ac=new AC();try{const decoded=await ac.decodeAudioData(bytes);if(!Number.isFinite(decoded.duration)||decoded.duration<1||decoded.duration>120)throw Error('مدة الصوت غير صالحة.');return {blob,decoded};}finally{await ac.close().catch(()=>{});}}
const blobOf=(canvas,type='image/png')=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('تعذر إنشاء الصورة')),type));
export function drawShot(ctx,canvas,scenes,spans,t){
 const {i,p,local}=sceneAt(t,spans),s=scenes[i];ctx.save();ctx.setTransform(canvas.width/720,0,0,canvas.height/1280,0,0);
 if(s.graph.photo&&s.graph.image){const im=s.graph.image;ctx.fillStyle='#0f1419';ctx.fillRect(0,0,720,1280);ctx.save();ctx.beginPath();ctx.rect(0,100,720,1010);ctx.clip();const z=Math.max(720/im.width,1010/im.height)*(1+0.07*p),w=im.width*z,h=im.height*z;ctx.drawImage(im,(720-w)/2+18*Math.sin(p*Math.PI),(1010-h)/2+100,w,h);ctx.restore();const g=ctx.createLinearGradient(0,840,0,1280);g.addColorStop(0,'rgba(15,20,25,0)');g.addColorStop(1,'rgba(15,20,25,1)');ctx.fillStyle=g;ctx.fillRect(0,840,720,440);}
 else{drawGraph(ctx,s.graph,p,local);ctx.fillStyle='rgba(15,20,25,.90)';ctx.fillRect(0,1090,720,190);}
 ctx.fillStyle='#0f1419';ctx.fillRect(0,0,720,100);ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 30px Arial';ctx.fillStyle='#f5f7fa';ctx.fillText(s.title,360,50,660);
 const words=s.text.trim().split(/\s+/),at=Math.min(words.length-1,Math.floor(p*words.length)),first=Math.floor(at/5)*5;ctx.font='800 35px Arial';ctx.lineWidth=6;ctx.strokeStyle='#0f1419';const caption=words.slice(first,first+5).join(' ');ctx.strokeText(caption,360,1140,650);ctx.fillStyle='#fff';ctx.fillText(caption,360,1140,650);ctx.font='600 22px Arial';ctx.fillStyle='#00c2a8';ctx.fillText('@watad.tech',360,1242,620);ctx.restore();return i;
}
export function frameSchedule(duration,fps=30){if(!Number.isFinite(duration)||duration<=0||duration>120)throw Error('مدة الفيديو غير صالحة.');const n=Math.ceil(duration*fps-1e-8);return Array.from({length:n},(_,i)=>({t:i/fps,d:Math.min(1/fps,duration-i/fps)}));}

let exportAudioContext=null;
export function unlockExportAudio(){
 const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return;
 try{if(!exportAudioContext||exportAudioContext.state==='closed')exportAudioContext=new AC();exportAudioContext.resume().catch(()=>{});}catch{}
}
export async function closeExportAudio(){const ac=exportAudioContext;exportAudioContext=null;await ac?.close().catch(()=>{});}
function bounded(p,ms,label){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label)),ms);})]).finally(()=>clearTimeout(timer));}
async function inspectNativeMP4(blob,expected){
 const head=new Uint8Array(await blob.slice(0,64).arrayBuffer());if(blob.size<1000||!String.fromCharCode(...head).includes('ftyp'))throw Error('التسجيل لم يرجع حاوية MP4 صالحة.');
 const url=URL.createObjectURL(blob),v=document.createElement('video');
 try{v.preload='metadata';v.muted=true;v.playsInline=true;
 await bounded(new Promise((resolve,reject)=>{v.onloadedmetadata=resolve;v.onerror=()=>reject(Error('Safari لم يستطع قراءة الفيديو الناتج.'));v.src=url;}),12000,'انتهت مهلة قراءة الفيديو الناتج.');
 if(!v.videoWidth||!v.videoHeight||!Number.isFinite(v.duration)||Math.abs(v.duration-expected)>.85)throw Error('مدة أو أبعاد الفيديو الناتج غير مطابقة.');
 return {width:v.videoWidth,height:v.videoHeight,duration:v.duration};
 }finally{v.removeAttribute('src');v.load();URL.revokeObjectURL(url);}
}
export async function recordNativeMP4({canvas,draw,decoded,sceneCount,signal,progress=()=>{}}){
 const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!AC||!globalThis.MediaRecorder||typeof canvas.captureStream!=='function')throw Error('المتصفح لا يدعم تسجيل Canvas مع الصوت.');
 const mime=['video/mp4;codecs=avc1,mp4a.40.2','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));if(!mime)throw Error('المتصفح لا يدعم تسجيل MP4 الأصلي.');
 let ac=exportAudioContext;if(!ac||ac.state==='closed')ac=new AC();
 let capture=null,rec=null,source=null,raf=0,abort=null,detach=null,resolveStop=null,rejectStop=null,ended=false,frames=0;const chunks=[],seen=new Set();
 try{
 await bounded(ac.resume(),4000,'اضغط استكمال الطلب لفتح تشغيل الصوت في Safari.');
 if(ac.state!=='running')throw Error('الصوت محظور من المتصفح؛ أعد التصدير بضغط الزر.');
 guard(signal);canvas.width=480;canvas.height=854;const fps=24,duration=decoded.duration;
 seen.add(await draw(0));capture=canvas.captureStream(fps);if(!capture.getVideoTracks().length)throw Error('تعذر التقاط إطارات Canvas.');
 const dst=ac.createMediaStreamDestination();source=ac.createBufferSource();source.buffer=decoded;source.connect(dst);
 const stream=new MediaStream([...capture.getVideoTracks(),...dst.stream.getAudioTracks()]);if(stream.getAudioTracks().length!==1)throw Error('مسار الصوت مفقود.');
 rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1600000,audioBitsPerSecond:96000});
 const stopped=new Promise((resolve,reject)=>{resolveStop=resolve;rejectStop=reject;});stopped.catch(()=>{});
 rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
 rec.onerror=e=>rejectStop(e.error||Error('فشل ترميز Safari.'));
 rec.onstop=()=>resolveStop();
 const finished=new Promise((resolve,reject)=>{
  let start=0,lastFrame=-1;
  abort=()=>reject(Error('أوقف المستخدم التصدير.'));
  detach=()=>{if(document.hidden)reject(Error('أبقِ Safari مفتوحًا أثناء التصدير.'));};
  signal?.addEventListener('abort',abort,{once:true});document.addEventListener('visibilitychange',detach);
  function tick(){
   try{guard(signal);if(document.hidden)throw Error('أبقِ Safari مفتوحًا أثناء التصدير.');
   const elapsed=Math.max(0,ac.currentTime-start);
   if(elapsed>=duration){resolve();return;}
   const idx=Math.floor(elapsed*fps);
   if(idx!==lastFrame){lastFrame=idx;const i=draw(elapsed);if(i&&typeof i.then==='function')throw Error('الرسم غير متزامن مع التسجيل الأصلي.');seen.add(i);frames++;if(frames%12===0)progress('المونتير: تسجيل MP4 · '+Math.min(99,Math.round(elapsed/duration*100))+'%');}
   raf=requestAnimationFrame(tick);
   }catch(e){reject(e);}
  }
  try{rec.start(1000);start=ac.currentTime;source.start(start);raf=requestAnimationFrame(tick);}catch(e){reject(e);}
 });finished.catch(()=>{});
 await bounded(Promise.race([finished,stopped.then(()=>{throw Error('توقف التسجيل قبل اكتماله.');})]),(duration+12)*1000,'انتهت مهلة التسجيل.');
 if(seen.size!==sceneCount)throw Error('لم يكتمل تسجيل جميع المشاهد.');
 rec.stop();await bounded(stopped,10000,'انتهت مهلة إغلاق ملف MP4.');
 const blob=new Blob(chunks,{type:'video/mp4'});progress('مسؤول الجودة: قراءة ملف MP4 قبل التسليم…');const meta=await inspectNativeMP4(blob,duration);
 // Inspect the muxed audio/video tracks when the library can be loaded. Otherwise
 // only container, playable metadata and the input audio track are verified.
 let audioVerified=false;try{const m=await bounded(import('https://cdn.jsdelivr.net/npm/mediabunny@1.65.2/+esm'),8000,'مهلة فاحص MP4');const input=new m.Input({source:new m.BlobSource(blob),formats:m.ALL_FORMATS});try{const a=await input.getPrimaryAudioTrack(),v=await input.getPrimaryVideoTrack();if(!a||!v)throw Error('مسار مفقود من MP4.');audioVerified=true;}finally{input.dispose();}}catch(e){if(String(e.message).includes('مسار مفقود'))throw e;}
 return {blob,width:meta.width,height:meta.height,duration:meta.duration,frames,method:'MediaRecorder',audioVerified};
 }finally{cancelAnimationFrame(raf);if(abort)signal?.removeEventListener('abort',abort);if(detach)document.removeEventListener('visibilitychange',detach);try{if(rec&&rec.state!=='inactive')rec.stop();}catch{}try{source?.stop();}catch{}try{source?.disconnect();}catch{}capture?.getTracks().forEach(t=>t.stop());if(ac!==exportAudioContext)await ac.close().catch(()=>{});}
}
async function encodeWebCodecs({canvas,draw,decoded,sceneCount,signal,progress=()=>{},media=null}){
 if(!globalThis.VideoEncoder||!globalThis.AudioEncoder)throw Error('WebCodecs غير متاح في هذا المتصفح. استخدم Safari حديثًا أو Chrome/Edge على الكمبيوتر.');
 const m=media||await bounded(import('https://cdn.jsdelivr.net/npm/mediabunny@1.65.2/+esm'),15000,'تعذر تحميل مكتبة الترميز'),fps=24,duration=decoded.duration,schedule=frameSchedule(duration,fps);let last;
 for(const w of [720,480]){let out;try{guard(signal);canvas.width=w;canvas.height=Math.round(w*16/9/2)*2;out=new m.Output({format:new m.Mp4OutputFormat({fastStart:'in-memory'}),target:new m.BufferTarget()});const v=new m.CanvasSource(canvas,{codec:'avc',bitrate:w===720?2600000:1500000}),a=new m.AudioBufferSource({codec:'aac',bitrate:128000});out.addVideoTrack(v,{frameRate:fps});out.addAudioTrack(a);await bounded(out.start(),15000,'تعذر بدء ترميز الفيديو');
 const audioTask=(async()=>{await a.add(decoded);a.close();})();audioTask.catch(()=>{});const seen=new Set();for(let i=0;i<schedule.length;i++){guard(signal);if(document.hidden)throw Error('أبقِ الصفحة مفتوحة أثناء الرندر.');const {t,d}=schedule[i];seen.add(await draw(t));await bounded(v.add(t,d,{keyFrame:i%fps===0}),15000,'توقف مرمز الإطارات');if(i%20===0){progress('المونتير: تصدير '+w+'p · '+Math.round(i/schedule.length*100)+'%');await new Promise(r=>setTimeout(r,0));}}
 if(seen.size!==sceneCount)throw Error('مشهد مفقود في الرندر.');v.close();await bounded(audioTask,30000,'توقف ترميز الصوت');await bounded(out.finalize(),30000,'تعذر إنهاء ملف MP4');if(!out.target.buffer?.byteLength)throw Error('ملف MP4 فارغ.');const blob=new Blob([out.target.buffer],{type:'video/mp4'}),input=new m.Input({source:new m.BlobSource(blob),formats:m.ALL_FORMATS});let frames=0,end=0,audioEnd=0;try{const vt=await input.getPrimaryVideoTrack(),at=await input.getPrimaryAudioTrack();if(!vt||!at)throw Error('مسار صوت أو صورة مفقود.');for await(const p of new m.EncodedPacketSink(vt).packets()){frames++;end=Math.max(end,p.timestamp+p.duration);}audioEnd=await at.computeDuration();if(frames!==schedule.length||Math.abs(end-duration)>.25||Math.abs(audioEnd-duration)>.25)throw Error('فشل فحص اكتمال الصوت والإطارات.');}finally{input.dispose();}
 return {blob,width:w,height:canvas.height,frames,duration,audioEnd,videoEnd:end,method:'WebCodecs',audioVerified:true};
 }catch(e){last=e;try{await out?.cancel();}catch{}if(signal?.aborted||document.hidden)throw e;}}
 throw Error('تعذر تصدير MP4: '+(last?.message||'خطأ غير معروف'));
}
export async function encodeMP4(options){
 try{return await encodeWebCodecs(options);}catch(e){guard(options.signal);if(document.hidden)throw e;options.progress?.('تعذر WebCodecs: '+String(e.message||e).slice(0,150)+'؛ تجربة التسجيل الأصلي للمتصفح…');try{return await recordNativeMP4(options);}catch(f){throw Error('فشل التصدير بالطريقتين: '+String(e.message||e).slice(0,160)+' | '+String(f.message||f).slice(0,160));}}
}
export async function produceVideo({text,ai,password,signal,progress=()=>{},onArtifact=()=>{},checkpoint=null,onCheckpoint=()=>{}}){
 guard(signal);progress('المدير الإبداعي: كتابة السيناريو وتحديد المشاهد…');
 const topic=str(text,500),canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;const ctx=canvas.getContext('2d',{alpha:false});
 let draft=checkpoint?.draft||null;
 const scenes=await directMotionIdea(topic,{ai,progress:t=>{guard(signal);progress(t);},draft,onDraft:d=>{draft=d;onCheckpoint({draft,audio:checkpoint?.audio});}});
 guard(signal);const script=scenes.map((s,i)=>'مشهد '+(i+1)+' — '+s.title+'\n'+s.text+'\n'+s.visual).join('\n\n');onArtifact({name:'storyboard.txt',type:'text/plain',blob:new Blob([script],{type:'text/plain'}),label:'السيناريو'});
 for(let i=0;i<scenes.length;i++){const s=scenes[i];if(s.graph.missing)continue;drawShot(ctx,canvas,[s],[{start:0,end:1}],.5);onArtifact({name:'scene-'+(i+1)+'.png',type:'image/png',blob:await blobOf(canvas),label:'معاينة المشهد '+(i+1)});}
 const missing=scenes.filter(s=>s.graph.missing).length;if(missing)throw Error(missing+' مشاهد لم يتوفر لها رسم. حُفظ السيناريو والمشاهد المكتملة. '+(scenes.find(s=>s.graph.missing)?.visualError||''));
 await releaseLocal();guard(signal);
 const narration=scenes.map(s=>s.text).join(' ');progress('المونتير: توليد التعليق الصوتي Fenrir…');const audio=checkpoint?.audio||await voiceAudio(narration,password);onCheckpoint({draft,audio});onArtifact({name:'narration.wav',type:'audio/wav',blob:audio.blob,label:'التعليق الصوتي'});const spans=makeTimeline(scenes,audio.decoded.duration);
 guard(signal);await document.fonts?.ready;const result=await encodeMP4({canvas,draw:t=>drawShot(ctx,canvas,scenes,spans,t),decoded:audio.decoded,sceneCount:scenes.length,signal,progress});
 onArtifact({name:'watad-video.mp4',type:'video/mp4',blob:result.blob,label:'الفيديو النهائي للمراجعة'});
 const photos=scenes.filter(s=>s.graph.photo).length;
 return {summary:'تم تصدير MP4 بصوت Fenrir: '+result.width+'×'+result.height+'، '+result.duration.toFixed(1)+' ثانية، '+result.frames+' إطار رسم ('+result.method+').',limits:[photos?photos+' مشاهد صور بحركة كاميرا، وليست تحريك أجزاء مستقلًا.':'طبقات 2D متحركة بشكل مستقل؛ هندسة مبسطة.', 'توقيت الترجمة تقديري؛ الجودة الفنية والدقة العلمية تحتاجان مراجعة بشرية.'],checks:[{status:result.audioVerified?'pass':'unverified',name:'اكتمال الفيديو والصوت',detail:result.audioVerified?'فحص الحاوية ومساري الصوت والصورة والمدة':'تم فحص قابلية قراءة MP4 ومدته؛ لم يتسن التحقق المستقل من مسار الصوت'}]};
}
export async function produce3DVideo({text,ai,password,signal,progress=()=>{},onArtifact=()=>{},checkpoint=null,onCheckpoint=()=>{}}){
 guard(signal);if(!password)throw Error('أدخل رمز وتد الحالي لإنتاج الفيديو بالصوت.');
 const plan=checkpoint?.plan||await plan3D({text,ai,parse:jsonObject,progress:t=>{guard(signal);progress(t);}});onCheckpoint({plan,audio:checkpoint?.audio});guard(signal);
 const json=JSON.stringify(plan,null,2);onArtifact({name:'3d-scene.json',type:'application/json',blob:new Blob([json],{type:'application/json'}),content:json,label:'ملف هندسة ولقطات 3D'});
 await releaseLocal();progress('مصمم التحريك الثلاثي: تهيئة WebGL والمجسمات والإضاءة…');const stage=await create3DRenderer(plan.model);const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;const ctx=canvas.getContext('2d',{alpha:false});
 try{
 const scenes=plan.scenes;
 function draw(spans,t){const {i,p,local}=sceneAt(t,spans),s=scenes[i],img=stage.render(canvas,s,p,local);ctx.save();ctx.setTransform(canvas.width/720,0,0,canvas.height/1280,0,0);ctx.fillStyle='#0f1419';ctx.fillRect(0,0,720,1280);ctx.drawImage(img,0,95,720,1024);ctx.fillStyle='#0f1419';ctx.fillRect(0,0,720,95);ctx.fillRect(0,1110,720,170);ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 30px Arial';ctx.fillStyle='#f5f7fa';ctx.fillText(s.title,360,48,660);const words=s.text.trim().split(/\s+/),first=Math.floor(Math.min(words.length-1,Math.floor(p*words.length))/5)*5;ctx.font='700 33px Arial';ctx.fillText(words.slice(first,first+5).join(' '),360,1160,650);ctx.font='600 22px Arial';ctx.fillStyle='#00c2a8';ctx.fillText('@watad.tech',360,1242,650);ctx.restore();return i;}
 const previewSpans=makeTimeline(scenes,scenes.length*4);for(let i=0;i<scenes.length;i++){guard(signal);draw(previewSpans,(previewSpans[i].start+previewSpans[i].end)/2);onArtifact({name:'3d-shot-'+(i+1)+'.png',type:'image/png',blob:await blobOf(canvas),label:'معاينة رندر ثلاثي '+(i+1)});}
 progress('المونتير: إنشاء صوت Fenrir…');const audio=checkpoint?.audio||await voiceAudio(scenes.map(s=>s.text).join(' '),password);onCheckpoint({plan,audio});onArtifact({name:'narration.wav',type:'audio/wav',blob:audio.blob,label:'التعليق الصوتي'});const spans=makeTimeline(scenes,audio.decoded.duration);guard(signal);const result=await encodeMP4({canvas,draw:t=>draw(spans,t),decoded:audio.decoded,sceneCount:scenes.length,signal,progress});onArtifact({name:'watad-3d.mp4',type:'video/mp4',blob:result.blob,label:'فيديو 3D للمراجعة'});
 return {summary:'رندر فيديو ثلاثي الأبعاد باستخدام Three.js، '+stage.partCount+' جزءًا هندسيًا و'+scenes.length+' لقطات، '+result.duration.toFixed(1)+' ثانية.',limits:['هندسة أولية من أشكال 3D أساسية، وليست نمذجة Blender عالية التفاصيل.','التزامن تقديري؛ يلزم فحص دقة المجسم والمظهر الفني.'],checks:[{status:result.audioVerified?'pass':'unverified',name:'اكتمال مساري الفيديو والصوت',detail:result.method+' · '+result.width+'×'+result.height}]};
 }finally{stage.dispose();}
}
export async function produceDesign({text,ai,password,signal,progress=()=>{},onArtifact=()=>{}}){
 guard(signal);progress('المدير الإبداعي: إعداد الاتجاه الفني…');let spec={title:'تصميم',visual:text,text:''};
 try{const j=jsonObject(await ai(str(text,1000),{system:'Creative director for graphic design. Return JSON only {"title":"short design title","visual":"precise English image generation prompt: subject, composition, colors, style, format; no fake text","text":"exact Arabic copy requested, or empty"}. Follow the user brief; do not invent claims.',maxTokens:450,json:true}));spec={title:str(j.title,70)||'تصميم',visual:str(j.visual,1000)||text,text:str(j.text,200)};}catch{}
 guard(signal);if(!password)throw Error('توليد الصور يحتاج رمز وتد الحالي.');
 progress('مصمم الإعلانات: إنشاء الرسم الأصلي…');const prompt='High quality original graphic design artwork. '+spec.visual+'. Client brief: '+str(text,600)+'. No watermark, no unreadable invented lettering. If Arabic text requested, leave a suitable area for typesetting.';
 const r=await fetch(BASE+'/animation-image',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+password},body:JSON.stringify({prompt:prompt.slice(0,1700)}),signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error('توليد التصميم: '+r.status+' — '+(await r.text()).slice(0,150));const blob=await r.blob();if(!/^image\/(png|jpeg|webp)$/.test(blob.type)||blob.size<100)throw Error('محرك التصميم لم يرجع صورة صالحة.');
 const url=URL.createObjectURL(blob);try{const im=await new Promise((resolve,reject)=>{const x=new Image();x.onload=()=>resolve(x);x.onerror=()=>reject(Error('تعذر فك الصورة'));x.src=url;});const c=document.createElement('canvas');const z=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));c.width=Math.round(im.naturalWidth*z);c.height=Math.round(im.naturalHeight*z);const ctx=c.getContext('2d');ctx.drawImage(im,0,0,c.width,c.height);if(spec.text){const h=Math.max(100,c.height*.20);ctx.fillStyle='rgba(15,20,25,.88)';ctx.fillRect(0,c.height-h,c.width,h);ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+Math.round(Math.min(52,c.width*.047))+'px Arial';ctx.fillStyle='#f5f7fa';ctx.fillText(spec.text,c.width/2,c.height-h/2,c.width*.88);}const png=await blobOf(c);onArtifact({name:'watad-design.png',type:'image/png',blob:png,label:'التصميم للمراجعة'});return {summary:'أنتج المصمم ملف PNG بدقة '+c.width+'×'+c.height+'.',limits:['صورة مولّدة وليست هوية متجهية قابلة للتحرير؛ المراجعة الفنية وحقوق العناصر مطلوبة.'],checks:[{name:'فك الصورة وإعادة تصديرها',status:'pass',detail:png.size+' bytes'}]};}finally{URL.revokeObjectURL(url);}
}
export async function executeRequest({text,staff,password,signal,progress=()=>{},onArtifact=()=>{},onCheckpoint=()=>{},checkpoint=null,previous=null,connect=connectAI,video=produceVideo,video3d=produce3DVideo,design=produceDesign,company=runCompany}){
 guard(signal);const {ai}=await connect(password,{progress});const route=checkpoint?.route||await routeRequest(text,ai,previous);const kind=route.kind;text=route.brief||text;onCheckpoint({...checkpoint,route});guard(signal);progress('العبد: '+({video:'إنتاج فيديو موشن كامل',video3d:'إنتاج فيديو ثلاثي الأبعاد',design:'إنتاج التصميم',model:'إنتاج المجسم',web:'بناء الموقع',chat:'الإجابة عن السؤال'}[kind]||'بدء العمل')+'…');
 if(kind==='chat'){const answer=await ai(str(text,1800),{system:'أنت العبد، المدير التنفيذي لشركة وتد تك. أجب بالعربية مباشرة. لا تدّع تنفيذ عمل لم ينفذ. إذا طلب المستخدم مشروعًا غير واضح، اطلب تحديد المخرج المطلوب.',maxTokens:350});return {summary:answer,limits:[],checks:[],route};}
 if(kind==='video'||kind==='video3d'){
 if(kind==='video3d'){const result=await video3d({text,ai,password,signal,progress,onArtifact,checkpoint:checkpoint?.video3d,onCheckpoint:v=>onCheckpoint({route,video3d:v})});return {...result,route};}
 const result=await video({text,ai,password,signal,progress,onArtifact,checkpoint:checkpoint?.video,onCheckpoint:v=>onCheckpoint({route,video:v})});return {...result,route};
 }
 if(kind==='design'&&!/شعار|لوجو|لوغو|هوية|هويه|logo|brand identity|svg|vector/i.test(text)){try{const result=await design({text,ai,password,signal,progress,onArtifact});return {...result,route};}catch(e){guard(signal);progress('تعذر محرك الصورة: '+e.message+'؛ محاولة إنتاج رسم متجهي قابل للتعديل.');}}
 const project={name:route.name,client:'Mohammed',brief:str(text,1600),goal:route.goal,audience:route.audience,service:paths[kind]};
 const cp=await company({staff,project,ai,signal,checkpoint:checkpoint?.company,progress:x=>progress(x.message),onCheckpoint:data=>onCheckpoint({route,company:data})});
 guard(signal);for(const f of cp.files){const type=/\.svg$/i.test(f.path)?'image/svg+xml':/\.html$/i.test(f.path)?'text/html':/\.json$/i.test(f.path)?'application/json':'text/plain';onArtifact({name:f.path,type,blob:new Blob([f.content],{type}),label:f.path,content:f.content});}
 const last=new Map(cp.logs.map(x=>[x.role,x]));const incomplete=cp.roles.filter(id=>last.get(id)?.status!=='completed');const main=kind==='web'?cp.files.some(f=>f.path==='index.html'):kind==='model'?cp.files.some(f=>/\.obj$/i.test(f.path)):cp.files.some(f=>/\.svg$/i.test(f.path));
 const report={route,summary:main?'أنشأ الفريق '+cp.files.length+' ملفًا قابلاً للتنزيل.':'لم يُنتج الفريق المخرج الأساسي المطلوب. سُلّمت الملفات الجزئية فقط.',limits:[...(incomplete.length?['مهام غير مكتملة: '+incomplete.map(id=>staff.find(s=>s.id===id)?.name||id).join('، ')]:[]),kind==='web'?'المصدر غير منشور ولم تُختبر الوظائف في متصفح معزول فعليًا.':kind==='model'?'المجسم هندسة أولية OBJ، وليس رندرًا سينمائيًا أو ملف Blender أصليًا.':'الرسوم SVG تحتاج مراجعة فنية.'],checks:cp.checks,blocked:!main||cp.checks.some(c=>c.status==='fail')};
 return report;
}
