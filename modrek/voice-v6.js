self.onmessage=async({data})=>{
 try{
  const tts=await import('https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/+esm');
  if(typeof tts.predict!=='function')throw Error('Piper predict is unavailable');
  for(let i=0;i<data.texts.length;i++){
   self.postMessage({stage:'voice',i});
   const blob=await tts.predict({text:data.texts[i],voiceId:'ar_JO-kareem-medium'},p=>{
    if(p?.total>0)self.postMessage({stage:'download',progress:Math.round(p.loaded*100/p.total)});
   });
   if(!(blob instanceof Blob)||!blob.size)throw Error('Empty audio');
   const bytes=await blob.arrayBuffer();
   self.postMessage({stage:'audio',i,bytes},[bytes]);
  }
  self.postMessage({stage:'done'});
 }catch(e){self.postMessage({error:e.message||String(e)});}
};