// Lightweight Arabic speech synthesis: no neural model or Hugging Face request.
const root='https://cdn.jsdelivr.net/npm/@spelling-creator/spellophone@0.2.1/';
const tell=message=>self.postMessage({stage:'info',message});
self.onmessage=async({data})=>{
 let engine;
 try{
  if(!Array.isArray(data.texts)||!data.texts.length||data.texts.length>6)throw Error('Invalid input');
  tell('تحميل محرك النطق العربي الخفيف');
  importScripts(root+'dist/legacy/spellophone.iife.js');
  if(!self.Spellophone&&typeof Spellophone==='undefined')throw Error('تعذر تحميل مكتبة النطق');
  const lib=self.Spellophone||Spellophone;
  engine=await lib.createEspeak({dataUrl:root+'espeak-ng-data/',languages:['ar']});
  if(engine.loadVoice)await engine.loadVoice('ar');else engine.setVoice('ar');
  for(let i=0;i<data.texts.length;i++){
   self.postMessage({stage:'voice',i});
   const r=engine.synthesize(data.texts[i],{voice:'ar'});
   if(!r.samples?.length)throw Error('ملف صوت فارغ');
   const wav=lib.encodeWav(r.samples,r.sampleRate);
   const bytes=wav instanceof ArrayBuffer?wav:wav.buffer.slice(wav.byteOffset,wav.byteOffset+wav.byteLength);
   self.postMessage({stage:'audio',i,bytes},[bytes]);
  }
  self.postMessage({stage:'done',engine:'espeak'});
 }catch(e){self.postMessage({error:'محرك النطق الخفيف: '+(e.message||String(e))});}
 finally{try{engine?.dispose?.();}catch{}}
};