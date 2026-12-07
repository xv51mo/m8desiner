self.onmessage=async({data})=>{
 try{
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
  env.allowLocalModels=false;
  env.useBrowserCache=true;
  env.backends.onnx.wasm.numThreads=1;
  const gen=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress')self.postMessage({progress:Math.round(p.progress||0),file:p.file||''});}});
  self.postMessage({stage:'generate'});
  const out=await gen([{role:'system',content:'You write short Arabic video scripts. Output valid JSON only.'},{role:'user',content:data.prompt}],{max_new_tokens:400,do_sample:false,repetition_penalty:1.1,return_full_text:false});
  let raw=out[0]?.generated_text;
  if(Array.isArray(raw))raw=raw.at(-1)?.content;
  if(typeof raw!=='string')throw Error('No generated text');
  self.postMessage({text:raw});
 }catch(e){self.postMessage({error:e.message||String(e)});}
};