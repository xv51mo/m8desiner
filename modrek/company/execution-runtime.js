// Watad Company execution runtime. Independent role contexts, bounded tool calls,
// actual artifact creation, no eval of generated code, no autonomous publishing.
const plain=x=>String(x??'').trim();
const cut=(x,n)=>plain(x).slice(0,n);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const clamp=(v,d,lo,hi)=>Number.isFinite(Number(v))?Math.max(lo,Math.min(hi,Number(v))):d;
const pathOk=p=>typeof p==='string'&&p.length<=120&&/^(?:[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(p)&&!p.split('/').some(x=>x==='.'||x==='..');
const allowed=/\.(?:html|css|js|json|md|txt|svg|obj|mtl)$/i;
export function jsonObject(raw){if(raw&&typeof raw==='object')return raw;const s=String(raw);for(let i=0;i<s.length;i++){if(s[i]!=='{')continue;let quote=false,escape=false,depth=0;for(let j=i;j<s.length;j++){const ch=s[j];if(quote){if(escape)escape=false;else if(ch==='\\')escape=true;else if(ch==='"')quote=false;continue;}if(ch==='"'){quote=true;continue;}if(ch==='{')depth++;if(ch==='}'&&--depth===0){try{return JSON.parse(s.slice(i,j+1));}catch{break;}}}}throw Error('لم يرجع الموظف كائن JSON كاملًا.');}
const PALETTE={teal:'#00c2a8',amber:'#f4a261',dark:'#0f1419',light:'#f5f7fa',blue:'#4f83cc',white:'#ffffff',black:'#161b22',green:'#439d75',red:'#e36b65',gray:'#71818d',cream:'#f5e4c8'};
function paint(v,d='teal'){return /^#[\da-f]{6}$/i.test(String(v))?v:Object.hasOwn(PALETTE,v)?PALETTE[v]:PALETTE[d];}
export function makeSVG(spec={}){
 const width=Math.round(clamp(spec.width,1080,320,2160)),height=Math.round(clamp(spec.height,1080,320,3840)),bg=paint(spec.background,'dark'),items=spec.elements;
 if(!Array.isArray(items)||!items.length||items.length>40)throw Error('SVG يحتاج 1–40 عنصرًا.');
 const parts=[];for(const o of items){if(!o||typeof o!=='object')continue;const x=clamp(o.x,50,0,width),y=clamp(o.y,50,0,height),w=clamp(o.w,120,1,width),h=clamp(o.h,120,1,height),r=clamp(o.r,60,1,Math.max(width,height)),fill=paint(o.color),stroke=o.stroke?paint(o.stroke):'none',sw=clamp(o.strokeWidth,2,0,25),a=clamp(o.opacity,1,0,1);let element='';
 const attr=' fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" opacity="'+a+'"';
 if(o.kind==='rect')element='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+clamp(o.radius,12,0,100)+'"'+attr;
 else if(o.kind==='circle')element='<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+attr;
 else if(o.kind==='ellipse')element='<ellipse cx="'+x+'" cy="'+y+'" rx="'+w/2+'" ry="'+h/2+'"'+attr;
 else if(o.kind==='line')element='<line x1="'+x+'" y1="'+y+'" x2="'+clamp(o.x2,x+100,0,width)+'" y2="'+clamp(o.y2,y+100,0,height)+'" stroke="'+fill+'" stroke-width="'+Math.max(2,sw)+'"';
 else if(o.kind==='polygon'){if(!Array.isArray(o.points)||o.points.length<3||o.points.length>30)continue;const points=o.points.filter(p=>Array.isArray(p)&&p.length===2).map(p=>clamp(p[0],0,0,width)+','+clamp(p[1],0,0,height));if(points.length<3)continue;element='<polygon points="'+points.join(' ')+'"'+attr;}
 else if(o.kind==='text'){const size=clamp(o.size,44,12,180);parts.push('<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="'+size+'" font-weight="700" text-anchor="'+(o.align==='left'?'start':o.align==='right'?'end':'middle')+'" fill="'+fill+'">'+esc(cut(o.text,140))+'</text>');continue;}
 else continue;
 const tag=element.match(/^<(\w+)/)[1];const sec=clamp(o.duration,2,0.3,20);let animation='';
 if(o.motion==='spin')animation='<animateTransform attributeName="transform" type="rotate" from="0 '+x+' '+y+'" to="360 '+x+' '+y+'" dur="'+sec+'s" repeatCount="indefinite"/>';
 else if(o.motion==='slide')animation='<animateTransform attributeName="transform" type="translate" values="0 0;'+clamp(o.dx,80,-width,width)+' '+clamp(o.dy,0,-height,height)+';0 0" dur="'+sec+'s" repeatCount="indefinite"/>';
 else if(o.motion==='pulse')animation='<animate attributeName="opacity" values="'+a+';0.35;'+a+'" dur="'+sec+'s" repeatCount="indefinite"/>';
 parts.push(element+'>'+animation+'</'+tag+'>');
 }if(!parts.length)throw Error('لا توجد عناصر SVG قابلة للرسم.');
 return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="'+bg+'"/>'+parts.join('\n')+'</svg>';
}
export function makeOBJ(spec={}){
 if(!Array.isArray(spec.parts)||!spec.parts.length||spec.parts.length>40)throw Error('المجسم يحتاج أجزاء هندسية.');
 const vertices=[],faces=[];let objects=0;
 function mesh(v,f,x,y,z){const offset=vertices.length;vertices.push(...v.map(p=>[p[0]+x,p[1]+y,p[2]+z]));faces.push(...f.map(p=>p.map(i=>i+offset+1)));objects++;}
 for(const o of spec.parts){const x=clamp(o.x,0,-100,100),y=clamp(o.y,0,-100,100),z=clamp(o.z,0,-100,100),w=clamp(o.w,1,.01,100),h=clamp(o.h,1,.01,100),d=clamp(o.d,1,.01,100);
 if(o.kind==='box'){mesh([[-w/2,-h/2,-d/2],[w/2,-h/2,-d/2],[w/2,h/2,-d/2],[-w/2,h/2,-d/2],[-w/2,-h/2,d/2],[w/2,-h/2,d/2],[w/2,h/2,d/2],[-w/2,h/2,d/2]],[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]],x,y,z);}
 else if(o.kind==='cylinder'||o.kind==='cone'){const n=24,r=clamp(o.r,w/2,.01,100),v=[],f=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n;v.push([r*Math.cos(a),-h/2,r*Math.sin(a)]);}if(o.kind==='cone'){v.push([0,h/2,0]);for(let i=0;i<n;i++)f.push([i,(i+1)%n,n]);}else{for(let i=0;i<n;i++){const a=2*Math.PI*i/n;v.push([r*Math.cos(a),h/2,r*Math.sin(a)]);}for(let i=0;i<n;i++)f.push([i,(i+1)%n,(i+1)%n+n,i+n]);f.push(Array.from({length:n},(_,i)=>2*n-1-i));}f.push(Array.from({length:n},(_,i)=>i));mesh(v,f,x,y,z);}
 }if(!vertices.length||!faces.length)throw Error('لا يوجد مجسم صالح.');
 return '# WATAD procedural mesh; units arbitrary; '+objects+' parts\no WatadMesh\n'+vertices.map(p=>'v '+p.map(x=>x.toFixed(5)).join(' ')).join('\n')+'\n'+faces.map(p=>'f '+p.join(' ')).join('\n')+'\n';
}
export function createWorkspace(initial=[]){
 const files=new Map();let total=0;const byte=s=>new TextEncoder().encode(s).length;
 function write(path,content,owner){if(!pathOk(path)||!allowed.test(path)||/^(?:\.|node_modules\/)/i.test(path))throw Error('مسار أو نوع ملف غير مسموح: '+path);if(typeof content!=='string'||!content.trim()||byte(content)>90000)throw Error('الملف فارغ أو كبير: '+path);const previous=files.get(path);if(previous&&previous.owner!==owner)throw Error('لا تعدل ملف موظف آخر بلا تكليف مراجعة.');const next=total-(previous?byte(previous.content):0)+byte(content);if(next>450000||(!previous&&files.size>=26))throw Error('حد مساحة المشروع.');total=next;files.set(path,{path,content,owner});return {path,bytes:byte(content)};}
 for(const f of initial)write(f.path,f.content,f.owner||'alabd');
 return {write,list:()=>[...files.values()].map(f=>({...f})),read:path=>files.get(path)?.content||'',manifest:()=>[...files.values()].map(f=>({path:f.path,owner:f.owner,bytes:byte(f.content)}))};
}
const roleTools={
 'alabd':['write_file'],'project-manager':['write_file'],'creative-director':['write_file'],'art-director':['write_file','draw_svg'],'strategist':['write_file'],
 'brand-designer':['write_file','draw_svg'],'graphic-designer':['write_file','draw_svg'],'illustrator':['write_file','draw_svg'],
 'motion-2d':['write_file','draw_svg'],'motion-3d':['write_file','make_obj','draw_svg'],'vfx':['write_file','draw_svg'],
 'modeler':['write_file','make_obj'],'environment':['write_file','make_obj','draw_svg'],'character':['write_file','make_obj','draw_svg'],
 'editor':['write_file'],'quality':['write_file'],'technical-lead':['write_file'],'frontend':['write_file'],'backend':['write_file'],'uiux':['write_file','draw_svg']
};
const description={
 write_file:'{"tool":"write_file","path":"filename.md or index.html","content":"complete file content"}',
 draw_svg:'{"tool":"draw_svg","path":"design.svg","spec":{"width":1080,"height":1080,"background":"dark","elements":[{"kind":"rect","x":100,"y":100,"w":400,"h":200,"color":"teal"},{"kind":"text","x":540,"y":500,"size":60,"text":"Title","color":"white"},{"kind":"circle","x":600,"y":800,"r":100,"color":"amber","motion":"pulse","duration":2}]}}',
 make_obj:'{"tool":"make_obj","path":"model.obj","spec":{"parts":[{"kind":"box","x":0,"y":0,"z":0,"w":3,"h":1,"d":2},{"kind":"cylinder","x":0,"y":1,"z":0,"r":0.5,"h":2}]}}'
};
const routes={
 'Graphic Design':['alabd','project-manager','creative-director','art-director','brand-designer','graphic-designer','illustrator'],
 'Motion Graphics':['alabd','project-manager','creative-director','illustrator','motion-2d','motion-3d','vfx','editor'],
 '3D Production':['alabd','project-manager','art-director','modeler','environment','character','motion-3d'],
 'Video Production':['alabd','project-manager','creative-director','strategist','editor','vfx'],
 'Web Development':['alabd','project-manager','technical-lead','uiux','frontend','backend'],
 'Mixed / Custom':['alabd','project-manager','creative-director','technical-lead','graphic-designer','motion-2d','frontend']
};
export function chooseRoles(service,brief='',requested=[]){let ids=routes[service];if(!ids)throw Error('اختر خدمة صالحة.');let r=[...ids];if(service==='Graphic Design'&&!/شعار|هوية|logo|brand/i.test(brief))r=r.filter(x=>x!=='brand-designer');if(service==='Motion Graphics'&&!/3d|ثلاثي|مجسم/i.test(brief))r=r.filter(x=>x!=='motion-3d');if(service==='3D Production'&&!/شخصية|character/i.test(brief))r=r.filter(x=>x!=='character');if(service==='Web Development'&&!/خادم|قاعدة|backend|api|تسجيل|متجر|saas/i.test(brief))r=r.filter(x=>x!=='backend');for(const id of requested)if(roleTools[id]&&id!=='quality'&&!r.includes(id))r.push(id);return [...new Set(r),'quality'];}
export function executeCommands(workspace,id,commands){const permitted=roleTools[id]||[],results=[];if(!Array.isArray(commands)||commands.length>4)throw Error('أوامر الموظف غير صالحة.');for(const cmd of commands){try{if(!permitted.includes(cmd?.tool))throw Error('أداة غير مصرح بها.');if(id==='quality'&&!/^qa[-_][a-zA-Z0-9_.-]+\.md$/i.test(cmd.path||''))throw Error('المراجع يكتب تقارير qa-*.md فقط.');let content=cmd.content;if(cmd.tool==='draw_svg'){if(!/\.svg$/i.test(cmd.path))throw Error('امتداد SVG مطلوب.');content=makeSVG(cmd.spec);}if(cmd.tool==='make_obj'){if(!/\.obj$/i.test(cmd.path))throw Error('امتداد OBJ مطلوب.');content=makeOBJ(cmd.spec);}const artifact=workspace.write(cmd.path,content,id);results.push({ok:true,tool:cmd.tool,...artifact});}catch(e){results.push({ok:false,tool:String(cmd?.tool||''),error:e.message});}}return results;}
export function checkArtifacts(files,service){
 const checks=[],add=(name,ok,detail)=>checks.push({name,status:ok?'pass':'fail',detail});
 add('ملفات فعلية غير فارغة',files.length>0&&files.every(f=>f.content.trim()),files.length+' ملف');
 if(service==='Web Development'){const h=files.find(f=>f.path==='index.html');add('نقطة دخول HTML',!!h&&/<html\b/i.test(h.content)&&/<body\b/i.test(h.content)&&/<\/html>/i.test(h.content),'فحص بنيوي فقط');if(h){add('إعداد عرض الهاتف',/name\s*=\s*["']viewport["']/i.test(h.content),'فحص meta viewport؛ لا يعني نجاح الاستجابة البصرية');const refs=[...h.content.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1]).filter(x=>!(/^(?:https?:|data:|#|mailto:|tel:|\/\/)/i.test(x)));const missing=refs.filter(x=>!files.some(f=>f.path===x.replace(/^\.\//,'').split(/[?#]/)[0]));add('المراجع المحلية الموجودة',missing.length===0,missing.join(', ')||'جميع المراجع المحلية موجودة');}}
 if(['Graphic Design','Motion Graphics'].includes(service)){const svg=files.filter(f=>/\.svg$/i.test(f.path));add('مخرج SVG مرسوم',svg.length>0&&svg.every(f=>/<svg\b/.test(f.content)&&/<\/svg>/.test(f.content)),svg.length+' ملف SVG');if(service==='Motion Graphics')add('حركة SVG فعلية',svg.some(f=>/<animate(?:Transform)?\b/.test(f.content)),'فحص عناصر SMIL؛ ليس MP4');}
 if(service==='3D Production'){const meshes=files.filter(f=>/\.obj$/i.test(f.path));add('مجسم OBJ بقمم وأوجه',meshes.length>0&&meshes.every(f=>/^v /m.test(f.content)&&/^f /m.test(f.content)),meshes.length+' مجسم');}
 if(service==='Video Production')checks.push({name:'مونتاج وتصدير فيديو فعلي',status:'unverified',detail:'يحتاج ملفات فيديو ومحرك ترميز؛ لا ندّعي إنتاج MP4 من خطة نصية.'});
 checks.push({name:'الفحص البصري والوظيفي الكامل',status:'unverified',detail:'يلزم فتح المخرجات وتشغيلها فعليًا في البيئة المستهدفة.'});
 return checks;
}
const systemFor=(role,service)=>'You are '+role.name+' ('+role.ar+'), a WATAD employee. '+role.instructions+' Service: '+service+'. Your deliverable: '+role.deliverables+'. Produce actual files via the available tools, not claims. Use Arabic for reports. Output only JSON {"summary":"short","commands":[...]} with 1-3 commands. Allowed commands:\n'+(roleTools[role.id]||[]).map(k=>description[k]).join('\n')+'\nDo not execute or publish external actions. Save complete artifacts, not placeholder descriptions. Read previous work from the supplied context. Avoid duplicating files. Use English ASCII file names. For web frontend use complete index.html with embedded CSS/JS, mobile viewport. For SVG animation use motion. For 3D create actual OBJ. For backend create source files only and state not deployed. For video editing without footage write edit decisions and explicitly mark actual render blocked. Quality must not claim tests it did not run.';
function hasDeliverable(id,files,service){
 const owned=files.filter(f=>f.owner===id);if(!owned.length)return false;
 if(['brand-designer','graphic-designer','illustrator'].includes(id))return owned.some(f=>/\.svg$/i.test(f.path)&&/<svg\b/.test(f.content));
 if(id==='motion-2d')return owned.some(f=>/\.svg$/i.test(f.path)&&/<animate(?:Transform)?\b/.test(f.content));
 if(['modeler','environment','character','motion-3d'].includes(id)&&service==='3D Production')return owned.some(f=>/\.obj$/i.test(f.path)&&/^v /m.test(f.content)&&/^f /m.test(f.content));
 if(id==='frontend')return owned.some(f=>f.path==='index.html'&&/<html\b/i.test(f.content)&&/<body\b/i.test(f.content)&&/<\/html>/i.test(f.content));
 if(id==='backend')return owned.some(f=>/\.(js|json)$/i.test(f.path));
 return true;
}
const repairRoles={'Web Development':'frontend','Graphic Design':'graphic-designer','Motion Graphics':'motion-2d','3D Production':'modeler'};
export async function runCompany({staff,project,ai,progress=()=>{},onCheckpoint=()=>{},checkpoint=null,requested=[],signal=null}){
 const roles=chooseRoles(project.service,project.brief,requested),ws=createWorkspace(checkpoint?.files||[]),logs=[...(checkpoint?.logs||[])],lastByRole=new Map(logs.map(x=>[x.role,x])),done=new Set([...lastByRole].filter(([,x])=>x.status==='completed').map(([id])=>id));
 const snapshot=()=>({files:ws.list(),logs:[...logs],roles,checks:checkArtifacts(ws.list(),project.service)});
 let halted=false;
 async function runRole(id,extra='',force=false){if(signal?.aborted||halted)return false;if(done.has(id)&&!force)return true;
 const r=staff.find(x=>x.id===id);if(!r)throw Error('ملف موظف مفقود: '+id);
 progress({role:id,message:r.name+' يعمل الآن…'});let result=null,last='';
 const recent=ws.list().slice(-4).map(f=>({path:f.path,excerpt:cut(f.content,350)}));
 const important=ws.list().filter(f=>id==='frontend'?f.path==='index.html':id==='motion-2d'?f.owner===id:id==='graphic-designer'?f.owner===id:id==='modeler'?f.owner===id:false).map(f=>({path:f.path,excerpt:cut(f.content,800)})).slice(0,1);
 const prompt=JSON.stringify({project:{name:cut(project.name,100),brief:cut(project.brief,650),goal:cut(project.goal,150),audience:cut(project.audience,100)},assignedRole:r.name,manifest:ws.manifest().map(x=>x.path+' ('+x.owner+')').slice(-16),previousFiles:recent,currentArtifact:important,automatedChecks:id==='quality'||extra?checkArtifacts(ws.list(),project.service):undefined,correction:extra||undefined}).slice(0,3300);
 const required=id==='frontend'?' You MUST write index.html with complete HTML and embedded CSS/JS.':id==='motion-2d'?' You MUST call draw_svg with moving elements.':['brand-designer','graphic-designer','illustrator'].includes(id)?' You MUST call draw_svg for a real visual.':(['modeler','environment','character','motion-3d'].includes(id)&&project.service==='3D Production')?' You MUST call make_obj for actual geometry.':id==='quality'?' Write qa-review.md with defects, tests not performed, and next steps.':id==='backend'?' Write actual JS/JSON backend source, not just a report.':'';
 for(let attempt=0;attempt<2;attempt++){
 try{const raw=await ai(prompt+(attempt?'\nPrevious error: '+cut(last,140)+'. Return compact complete JSON and actual tool commands.':''),{system:systemFor(r,project.service)+required,maxTokens:1200,json:true,kind:'general',progress:p=>progress({role:id,message:p})});const j=jsonObject(raw),actions=executeCommands(ws,id,j.commands);if(!actions.some(x=>x.ok))throw Error(actions.map(x=>x.error).join('; ')||'لم ينفذ الموظف أي أداة.');
 const actual=hasDeliverable(id,ws.list(),project.service);
 result={role:id,status:actual&&actions.every(x=>x.ok)?'completed':'partial',summary:cut(j.summary,600)+(actual?'':' — لم ينشئ المخرج المطلوب.'),actions};if(actual)break;last='Missing required deliverable';
 }catch(e){last=String(e.message||e);if(/401|429|quota|انتهت الحصة|رمز الاستوديو|لم يُفعّل/i.test(last)){halted=true;break;}}
 }
 if(!result)result={role:id,status:'blocked',summary:last,actions:[]};
 if(id==='editor'&&project.service==='Video Production'){result.status='partial';result.summary+=' — لم يُنفذ مونتاج أو تصدير MP4 لعدم وجود ملفات فيديو.';}
 if(id==='backend'&&result.status==='completed'){result.status='partial';result.summary+=' — تم إنشاء المصدر، لم يُشغّل الخادم.';}
 logs.push(result);if(result.status==='completed')done.add(id);onCheckpoint(snapshot());return result.status==='completed';
 }
 for(const id of roles.filter(x=>x!=='quality')){if(signal?.aborted||halted)break;await runRole(id);}
 if(!signal?.aborted&&!halted){
 await runRole('quality','',true);
 const bad=checkArtifacts(ws.list(),project.service).filter(c=>c.status==='fail'),fix=repairRoles[project.service];
 if(bad.length&&fix&&roles.includes(fix)&&!halted&&!signal?.aborted){await runRole(fix,'Fix these verified structural defects: '+bad.map(x=>x.name+': '+x.detail).join('; '),true);if(!halted&&!signal?.aborted)await runRole('quality','Review the corrected artifacts, independently; prior QA report may be replaced.',true);}
 }
 onCheckpoint(snapshot());return snapshot();
}
