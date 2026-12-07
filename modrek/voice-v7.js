// MODREK V7 — direct Piper inference, single-threaded, pinned WASM runtime.
// The phonemization/inference protocol is compatible with Piper ONNX voices.
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
const PH='https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
const MODEL='https://huggingface.co/rhasspy/piper-voices/resolve/main/ar/ar_JO/kareem/medium/ar_JO-kareem-medium.onnx';
let stage='تهيئة الصوت';
const tell=(message)=>self.postMessage({stage:'info',message});
async function load(url,kind){const r=await fetch(url);if(!r.ok)throw Error(kind+' HTTP '+r.status);return r;}
function wav(samples,rate){const ab=new ArrayBuffer(44+samples.length*2),v=new DataView(ab);
 const put=(offset,t)=>{for(let i=0;i<t.length;i++)v.setUint8(offset+i,t.charCodeAt(i));};
 put(0,'RIFF');v.setUint32(4,36+samples.length*2,true);put(8,'WAVE');put(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);put(36,'data');v.setUint32(40,samples.length*2,true);
 let peak=0;for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]));const gain=peak>0?Math.min(3,.92/peak):1;
 for(let i=0;i<samples.length;i++){const x=Math.max(-1,Math.min(1,samples[i]*gain));v.setInt16(44+i*2,x<0?x*32768:x*32767,true);}return ab;
}
async function phonemes(text,voice){const results=[];const mod=await createPiperPhonemize({print:line=>{const d=JSON.parse(line);if(Array.isArray(d.phoneme_ids))results.push(...d.phoneme_ids);},printErr:line=>console.warn(line),locateFile:name=>name.endsWith('.wasm')?PH+'.wasm':name.endsWith('.data')?PH+'.data':name});
 mod.callMain(['-l',voice,'--input',JSON.stringify([{text:text.trim()}]),'--espeak_data','/espeak-ng-data']);
 if(!results.length)throw Error('لم ينتج المحرك رموز النطق');return results;
}
self.onmessage=async({data})=>{let session;
 try{
  if(!Array.isArray(data.texts)||!data.texts.length||data.texts.length>6)throw Error('Invalid input');
  stage='تحميل محرك ONNX 1.18.0';tell(stage);
  importScripts(ORT+'ort.min.js');
  if(typeof ort==='undefined')throw Error('ONNX global unavailable');
  ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=ORT;
  stage='تحميل محرك نطق العربية';tell(stage);
  importScripts(PH+'.js');
  if(typeof createPiperPhonemize!=='function')throw Error('Phonemizer global unavailable');
  stage='تحميل إعدادات نموذج كريم';tell(stage);
  const config=await (await load(MODEL+'.json','Voice config')).json();
  stage='تحميل أوزان الصوت';tell(stage);
  const model=await load(MODEL,'Voice model');
  const bytes=await model.arrayBuffer();
  stage='تشغيل WASM بإصدار مطابق';tell(stage);
  session=await ort.InferenceSession.create(bytes,{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  for(let i=0;i<data.texts.length;i++){
   stage='توليد المشهد '+(i+1);self.postMessage({stage:'voice',i});
   const ids=await phonemes(data.texts[i],config.espeak.voice);
   const x=config.inference;
   const feeds={
    input:new ort.Tensor('int64',BigInt64Array.from(ids,n=>BigInt(n)),[1,ids.length]),
    input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),
    scales:new ort.Tensor('float32',Float32Array.of(x.noise_scale,x.length_scale,x.noise_w),[3])
   };
   if(session.inputNames.includes('sid'))feeds.sid=new ort.Tensor('int64',BigInt64Array.of(0n),[1]);
   const out=await session.run(feeds);const pcm=out[session.outputNames[0]]?.data;
   if(!pcm?.length)throw Error('لا يوجد صوت ناتج');
   const audio=wav(pcm,config.audio.sample_rate);
   self.postMessage({stage:'audio',i,bytes:audio},[audio]);
  }
  self.postMessage({stage:'done'});
 }catch(e){self.postMessage({error:stage+': '+(e.message||String(e))});}finally{if(session)await session.release().catch(()=>{});}
};
