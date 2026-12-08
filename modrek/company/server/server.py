"""Private-capability job API, not a shell or arbitrary code execution service."""
import os, json, time, secrets, threading, tempfile, shutil, urllib.request, urllib.error, re, traceback, zipfile
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from PIL import Image
from engine import s, normalize_story, normalize_model, Scene3D, render_video
BASE="https://modrek-fenrir.mohamaddoured.workers.dev"
ROOT=Path(tempfile.mkdtemp(prefix="watad-"))
STAFF=json.loads((Path(__file__).parent/"staff.json").read_text())
BY_ID={x["id"]:x for x in STAFF}
JOBS={};LOCK=threading.RLock();POOL=ThreadPoolExecutor(max_workers=1);MAX_JOBS=4;TTL=3600
ORIGINS={"https://xv51mo.github.io","http://127.0.0.1:10000","http://localhost:10000"}
UI=Path(__file__).parent/"server-ui.html"
ATTEMPTS={}
def json_obj(raw):
    raw=str(raw)
    decoder=json.JSONDecoder()
    for match in re.finditer(r"\{",raw):
        try:
            value,_=decoder.raw_decode(raw[match.start():])
            if isinstance(value,dict):return value
        except ValueError:pass
    raise ValueError("AI response is not a complete JSON object")
def call(route,body,password,timeout=100):
    req=urllib.request.Request(BASE+route,data=json.dumps(body,ensure_ascii=False).encode(),headers={"Content-Type":"application/json","Authorization":"Bearer "+password,"Origin":"https://xv51mo.github.io","User-Agent":"WatadExecutive/3"},method="POST")
    try:
        with urllib.request.urlopen(req,timeout=timeout) as resp:
            data=resp.read(9_000_001)
            if len(data)>9_000_000: raise ValueError("Upstream response too large")
            return data,resp.headers.get_content_type()
    except urllib.error.HTTPError as e:
        detail=e.read(400).decode("utf-8","replace")
        raise RuntimeError(f"Cloudflare HTTP {e.code}: {detail}") from None
def ask(password,role,brief,contract,tokens=1000):
    employee=BY_ID.get(role,{"name":"Executive","instructions":""})
    sys=("You are "+employee["name"]+". "+employee["instructions"]+". "+contract+" Return one complete JSON object only. No markdown, no claims of execution.")[:2950]
    last=""
    for attempt in range(2):
        data,_=call("/animation-ai",{"system":sys,"prompt":s(brief,3000)+(f"\nReturn compact valid JSON. Prior error: {last}" if attempt else ""),"maxTokens":tokens},password)
        try:
            raw=json.loads(data).get("answer","");return json_obj(raw)
        except (ValueError,AttributeError) as e: last=str(e)[:120]
    raise ValueError("Model did not return valid JSON: "+last)
def auth(password):
    data,_=call("/animation-ai",{"system":"Reply OK only","prompt":"Reply OK only","maxTokens":100},password,35)
    if not str(json.loads(data).get("answer","")).strip(): raise RuntimeError("Cloudflare inference returned empty text")
def write(folder,name,content):
    if not re.fullmatch(r"[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,99}",name):raise ValueError("Unsafe filename")
    data=content.encode() if isinstance(content,str) else content
    if len(data)>20_000_000:raise ValueError("File too large")
    (folder/name).write_bytes(data)
def classify(text):
    v=bool(re.search(r"فيديو|فديو|موشن|تحريك|انيميشن|أنيميشن|ريل|مونتاج|video|animation|motion|reel",text,re.I))
    d=bool(re.search(r"ثلاثي|ثري دي|3\s*d|cgi|مجسم|blender",text,re.I))
    if v or (d and re.search(r"إعلان|اعلان|advert",text,re.I)):return "video3d" if d else "video"
    if re.search(r"موقع|تطبيق|منصة|منصه|برمج|لوحة تحكم|website|web app|landing|html|saas",text,re.I):return "web"
    if d:return "model"
    if re.search(r"شعار|هوية|هويه|لوغو|لوجو|logo|vector|svg",text,re.I):return "vector"
    if re.search(r"صمم|تصميم|صورة|صوره|بوستر|ملصق|اعلان|إعلان|design|poster|image",text,re.I):return "design"
    return "unknown"
def artifact_image(password,prompt,folder,name):
    data,mime=call("/animation-image",{"prompt":s(prompt,1750)},password,120)
    if not mime.startswith("image/"):raise ValueError("Image endpoint did not return image data")
    im=Image.open(BytesIO(data));im.load()
    if im.width*im.height>8_000_000:raise ValueError("Generated image too large")
    im=im.convert("RGB");im.thumbnail((1280,1280));im.save(folder/name,quality=93)
    return im
def report(job,summary,limits,checks=None):
    job["summary"]=summary;job["limits"]=limits;job["checks"]=checks or []
def event(job,msg):
    with LOCK:
        job["events"].append({"at":int(time.time()),"text":s(msg,250)})
        job["events"]=job["events"][-60:]
        job["updated"]=time.time()
def pipeline(job,password):
    folder=ROOT/job["id"];folder.mkdir()
    try:
        job["status"]="running";event(job,"العبد: أختبر اتصال الذكاء السحابي")
        auth(password)
        brief=job["brief"];kind=classify(brief)
        if kind=="unknown":
            p=ask(password,"alabd",brief,'Classify as {"kind":"video3d|video|model|web|vector|design|chat"}.',200);kind=p.get("kind","chat")
            if kind not in {"video3d","video","model","web","vector","design","chat"}:kind="chat"
        job["kind"]=kind;event(job,"العبد: المسار المختار "+kind)
        if kind=="chat":
            p=ask(password,"alabd",brief,'Answer in natural Arabic as an executive. {"answer":"answer"}',400)
            report(job,s(p.get("answer"),1500),[]);job["status"]="review";return
        event(job,"مدير المشاريع: إعداد خطة الإنتاج")
        plan=ask(password,"project-manager",brief,'Produce concise actionable plan: {"goal":"...","steps":["..."],"audience":"...","deliverables":["..."]}',420)
        write(folder,"project-plan.json",json.dumps(plan,ensure_ascii=False,indent=2))
        context=brief+"\nProject plan: "+json.dumps(plan,ensure_ascii=False)[:900]
        if kind in {"video","video3d","model"}:
            model=None;images=None;motion_plans=None
            if kind!="model":
                event(job,"المدير الإبداعي: كتابة سيناريو قصير مناسب للتعليق")
                raw=ask(password,"creative-director",context,'{"scenes":[{"title":"Arabic title","text":"Arabic narration 8-13 words","visual":"precise English composition for an original illustration","camera":"orbit|front|side|close|top"}]}. Exactly 3 different shots. Total narration maximum 35 words. Do not invent claims.',850)
                scenes=normalize_story(raw);write(folder,"storyboard.json",json.dumps(scenes,ensure_ascii=False,indent=2))
            if kind in {"video3d","model"}:
                event(job,"مصمم المجسمات: إنتاج هندسة ثلاثية الأبعاد")
                model=normalize_model(ask(password,"modeler",context,'Create coherent original 3D model using 5-10 geometric components, actual positions and scales. {"name":"...","background":"#16252d","parts":[{"kind":"box|sphere|cylinder|cone|torus","name":"component","position":[0,0,0],"size":[2,1,1],"rotation":[0,0,0],"color":"#ffffff","motion":"none|spin|float|slide","axis":"x|y|z"}]}. y is vertical. For vehicles place wheels at realistic corners. Output compact JSON.',1200))
                if kind=="video3d":
                    event(job,"مصمم التحريك الثلاثي: ضبط حركة الأجزاء والكاميرا")
                    try:
                        animation=ask(password,"motion-3d",brief+"\nModel: "+json.dumps(model,ensure_ascii=False)[:1900],'{"moves":[{"part":0,"motion":"spin|float|slide|none","axis":"x|y|z"}],"cameras":["orbit","side","close"]}. Choose ONLY meaningful movement for actual components, and static where appropriate. Part index is zero-based.',380)
                        for move in animation.get("moves",[])[:24]:
                            idx=move.get("part")
                            if type(idx) is int and 0<=idx<len(model["parts"]) and move.get("motion") in {"spin","float","slide","none"}:
                                model["parts"][idx]["motion"]=move["motion"]
                                if move.get("axis") in {"x","y","z"}:model["parts"][idx]["axis"]=move["axis"]
                        for shot,cam in zip(scenes,animation.get("cameras",[])):
                            if cam in {"orbit","front","side","close","top"}:shot["camera"]=cam
                        write(folder,"storyboard.json",json.dumps(scenes,ensure_ascii=False,indent=2))
                        write(folder,"animation-plan.json",json.dumps(animation,ensure_ascii=False,indent=2))
                    except Exception as exc:
                        event(job,"تعذر ضبط الحركة المستقل؛ تُستخدم حركة الهندسة المعتمدة: "+s(str(exc),120))
                write(folder,"model.json",json.dumps(model,ensure_ascii=False,indent=2))
                stage=Scene3D(model);stage.export_glb(folder/"model.glb");stage.render(0,.3).save(folder/"preview.jpg",quality=93)
            if kind=="model":
                report(job,"تم إنشاء نموذج GLB هندسي قابل للفتح في برامج 3D.",["هندسة أولية؛ ليست نمذجة فنية عالية التفاصيل."],[{"name":"GLB signature and preview","status":"pass"}])
            else:
                if kind=="video":
                    from motion2d import norm
                    motion_plans=[]
                    for i,shot in enumerate(scenes):
                        event(job,f"مصمم التحريك الثنائي: بناء طبقات المشهد {i+1}/{len(scenes)}")
                        prompt=brief[:650]+"\nScene: "+json.dumps(shot,ensure_ascii=False)+"\nPrevious layer concepts: "+json.dumps([[l["name"] for l in p["layers"]] for p in motion_plans],ensure_ascii=False)[:400]
                        contract='Create an original explanatory motion graphic or commercial scene using 7-14 compact rows of real objects. Coordinates 0-1000 horizontal, 0-1400 vertical, object center x,y, width,height. Build complete scene using multiple objects, foreground, background, meaningful separate moving machine parts or visual elements. JSON {"background":"cream","layers":[["ground","rect",500,1050,900,200,"brown","still",0,0,2,0],["wheel","gear",350,900,180,180,"gray","spin",0,0,2,0],["moving object","round",600,650,180,140,"teal","loop",100,0,2,0]]}. Columns name,shape,x,y,w,h,color,motion,dx,dy,period seconds,delay 0-0.8 fraction. Shapes rect round circle ellipse triangle line arrow gear drop cloud person wave. Colors hex or cream ink teal amber red blue white gray green yellow brown black. Motion still,slide,loop,rise,spin,pulse,reveal,swing,flow. For flow/rise provide meaningful signed dx dy. At least 2 distinct visible moving layers, purposeful action rather than camera movement. Use different compositions per scene. No text or watermark. Keep all shapes in safe canvas. Return JSON only.'
                        failure=None
                        for attempt in range(2):
                            try:
                                raw=ask(password,"motion-2d",prompt+("\nFix prior failure: "+str(failure)[:120] if attempt else ""),contract,1200)
                                plan=norm(raw)
                                from motion2d import MotionScene
                                MotionScene(plan).verify()
                                motion_plans.append(plan)
                                write(folder,f"motion-scene-{i+1}.json",json.dumps(plan,ensure_ascii=False,indent=2))
                                break
                            except Exception as exc:
                                failure=exc
                                if re.search(r"HTTP (401|429|503)|quota",str(exc),re.I):raise
                        else:raise ValueError(f"Motion scene {i+1} could not produce valid moving layers: {failure}")
                    event(job,"تم بناء طبقات متحركة؛ لا استخدام لصور ثابتة كبديل")
                event(job,"المونتير: توليد صوت Fenrir")
                voice,mime=call("/",{"text":" ".join(x["text"] for x in scenes)},password,160)
                if voice[:4]!=b"RIFF" or voice[8:12]!=b"WAVE":raise ValueError("Fenrir did not return valid WAV")
                write(folder,"narration.wav",voice)
                event(job,"مصمم التحريك: بدء الرندر الفعلي على الخادم")
                qa=render_video(folder,scenes,folder/"narration.wav",model=model,images=images,motion_plans=motion_plans,progress=lambda msg:event(job,msg))
                report(job,"تم إنتاج فيديو MP4 وفك ترميزه وفحص مساري الصوت والصورة.",["480×854، 12fps لتناسب الخادم المجاني.","3D هندسي مبسط وليس Blender سينمائي." if model else "تحريك 2D مستقل لطبقات هندسية؛ ليس تحريك شخصيات سينمائيًا أو رسومًا يدوية عالية التفاصيل.","مزامنة الترجمة تقديرية؛ فحص المظهر والدقة الفنية يدوي."])
                job["checks"]=[{"name":"فك ترميز MP4 ووجود المسارات والمدة","status":"pass","detail":qa}]
                if motion_plans:job["checks"].append({"name":"حركة عناصر المشهد مستقلة عن الكاميرا","status":"pass","detail":qa["layer_motion"]})
        elif kind=="design":
            event(job,"المدير الفني: تكوين التصميم")
            p=ask(password,"art-director",context,'{"prompt":"precise English artwork prompt for brief, style, layout, composition; no watermark","description":"Arabic description"}',550)
            event(job,"مصمم الإعلانات: توليد الصورة")
            artifact_image(password,p.get("prompt") or brief,folder,"design.jpg")
            report(job,"تم إنتاج صورة JPG وفكها والتحقق منها.",["ملف نقطي؛ لا يدّعي وجود PSD أو طبقات قابلة للتحرير."],[{"name":"Image decode","status":"pass"}])
        elif kind=="vector":
            event(job,"مصمم الهوية: إنشاء ملف متجهي")
            p=ask(password,"brand-designer",context,'{"svg":"complete standalone SVG, original logo, no external assets, no scripts, no foreignObject, no event handlers, no external href. Use meaningful custom paths and text."}',1200)
            svg=s(p.get("svg"),30000)
            import xml.etree.ElementTree as ET
            root=ET.fromstring(svg)
            if root.tag.split("}")[-1]!="svg":raise ValueError("Invalid SVG")
            for el in root.iter():
                if el.tag.split("}")[-1].lower() not in {"svg","g","path","rect","circle","ellipse","line","polyline","polygon","text","tspan","defs","lineargradient","radialgradient","stop","title","desc","clippath"}:raise ValueError("Unsupported SVG element")
                if any(k.lower().split("}")[-1].startswith("on") or k.lower().split("}")[-1] in {"href","src"} or re.search(r"url\s*\(\s*(?!#)",str(v),re.I) for k,v in el.attrib.items()):raise ValueError("Unsafe SVG attribute")
            write(folder,"design.svg",svg)
            report(job,"تم إنشاء تصميم SVG صالح بنيويًا.",["المراجعة الفنية والأصالة لا تُثبت بفحص XML."],[{"name":"SVG parse and restricted elements","status":"pass"}])
        elif kind=="web":
            event(job,"المدير التقني: تصميم بنية الموقع")
            architecture=ask(password,"technical-lead",context,'{"structure":"brief architecture","features":["..."],"limitations":["..."]}',380)
            write(folder,"architecture.json",json.dumps(architecture,ensure_ascii=False,indent=2))
            event(job,"مطور الواجهة: إنشاء الموقع")
            p=ask(password,"frontend",brief+"\n"+json.dumps(architecture,ensure_ascii=False)[:650],'{"html":"complete original responsive index.html with inline CSS and JavaScript, no dependencies or placeholders; no external script; mobile viewport"}. Keep complete HTML within token budget. No fake backend or checkout.',1200)
            html=p.get("html","")
            if not isinstance(html,str) or not all(re.search(x,html,re.I) for x in [r"<html\b",r"<body\b",r"</html>",r'name\s*=\s*["\x27]viewport']):raise ValueError("Incomplete HTML or missing viewport")
            write(folder,"index.html",html)
            report(job,"تم إنشاء مصدر موقع HTML قابل للتنزيل.",["الموقع غير منشور؛ JavaScript غير منفذ على الخادم لأسباب العزل.","الخدمات الخلفية والتجارة وقواعد البيانات غير مفعلة."],[{"name":"HTML entry and viewport","status":"pass"}])
        event(job,"مسؤول الجودة: مراجعة مستقلة على المخرجات الفعلية")
        manifest=[{"file":x.name,"bytes":x.stat().st_size} for x in folder.iterdir() if x.is_file()]
        try:
            qa=ask(password,"quality",brief+"\nGenerated files: "+json.dumps(manifest)+"\nVerified checks: "+json.dumps(job.get("checks",[]),ensure_ascii=False),'{"issues":["..."],"unverified":["..."],"recommendation":"..."}. Do not claim visual review from filenames. Identify limits and required checks.',500)
            write(folder,"quality-review.json",json.dumps(qa,ensure_ascii=False,indent=2))
        except Exception as exc:
            job["limits"].append("المراجعة النصية المستقلة تعذرت: "+s(str(exc),150))
        with zipfile.ZipFile(folder/"watad-project.zip","w",zipfile.ZIP_DEFLATED,compresslevel=3) as z:
            for f in folder.iterdir():
                if f.is_file() and f.name!="watad-project.zip":z.write(f,f.name)
        job["status"]="review";event(job,"العبد: المخرجات للمراجعة والاعتماد")
    except Exception as exc:
        job["status"]="blocked";job["summary"]="تعذر إكمال المشروع: "+s(str(exc),350);event(job,job["summary"])
    finally:
        job["updated"]=time.time()
def allowed_origin(origin,host):
    if origin in ORIGINS:return True
    if not origin:return False
    from urllib.parse import urlparse
    p=urlparse(origin)
    return p.scheme=="https" and (p.netloc==host or bool(re.fullmatch(r"[a-zA-Z0-9-]+-10000\.app\.github\.dev",p.netloc)))
def purge():
    now=time.time()
    for k,j in list(JOBS.items()):
        if j["status"] not in {"queued","running"} and now-j["updated"]>TTL:
            shutil.rmtree(ROOT/k,ignore_errors=True);JOBS.pop(k,None)
class Handler(BaseHTTPRequestHandler):
    server_version="WATAD/3"
    def log_message(self,fmt,*args): pass
    def cors(self):
        origin=self.headers.get("Origin")
        if allowed_origin(origin,self.headers.get("Host","")):self.send_header("Access-Control-Allow-Origin",origin)
        self.send_header("Vary","Origin");self.send_header("Access-Control-Allow-Headers","Content-Type, Authorization");self.send_header("Access-Control-Allow-Methods","GET, POST, OPTIONS");self.send_header("Cache-Control","no-store");self.send_header("X-Content-Type-Options","nosniff")
    def reply(self,status,obj):
        b=json.dumps(obj,ensure_ascii=False).encode();self.send_response(status);self.cors();self.send_header("Content-Type","application/json; charset=utf-8");self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b)
    def do_OPTIONS(self):
        self.send_response(204);self.cors();self.end_headers()
    def token_job(self,id):
        job=JOBS.get(id);token=self.headers.get("Authorization","")
        if not job or not secrets.compare_digest(token,"Bearer "+job["token"]):return None
        return job
    def do_POST(self):
        if not allowed_origin(self.headers.get("Origin",""),self.headers.get("Host","")):return self.reply(403,{"error":"origin not allowed"})
        approve=re.fullmatch(r"/jobs/([a-f0-9]{24})/approve",self.path)
        if approve:
            with LOCK:
                j=self.token_job(approve[1])
                if not j or j["status"]!="review":return self.reply(409,{"error":"job not ready for review"})
                j["status"]="approved";event(j,"Mohammed: تم تسجيل الاعتماد، دون نشر خارجي")
            return self.reply(200,{"status":"approved"})
        if self.path!="/jobs":return self.reply(404,{"error":"not found"})
        try:
            n=int(self.headers.get("Content-Length","0"))
            if not 0<n<10000:return self.reply(413,{"error":"request too large"})
            data=json.loads(self.rfile.read(n));brief=s(data.get("brief"),1600);password=s(self.headers.get("Authorization","").removeprefix("Bearer "),300)
            if not brief or not password:return self.reply(400,{"error":"brief and existing studio password required"})
        except Exception:return self.reply(400,{"error":"invalid request"})
        with LOCK:
            purge()
            addr=self.client_address[0];stamp=time.time()
            for a,times in list(ATTEMPTS.items()):
                valid=[x for x in times if stamp-x<60]
                if valid:ATTEMPTS[a]=valid
                else:ATTEMPTS.pop(a,None)
            history=ATTEMPTS.setdefault(addr,[])
            if len(history)>=4:return self.reply(429,{"error":"too many attempts"})
            history.append(stamp)
            for key,old in list(JOBS.items()):
                if old["status"]=="blocked" and not any((ROOT/key).glob("*")) and stamp-old["updated"]>10:
                    shutil.rmtree(ROOT/key,ignore_errors=True);JOBS.pop(key,None)
            if len(JOBS)>=MAX_JOBS or any(j["status"] in {"queued","running"} for j in JOBS.values()):return self.reply(429,{"error":"free renderer busy; one job at a time"})
            id=secrets.token_hex(12);token=secrets.token_urlsafe(32);j={"id":id,"token":token,"brief":brief,"status":"queued","events":[],"summary":"","checks":[],"limits":[],"updated":time.time()};JOBS[id]=j;POOL.submit(pipeline,j,password)
        return self.reply(202,{"id":id,"token":token})
    def do_GET(self):
        if self.path in {"/","/index.html"}:
            b=UI.read_bytes();self.send_response(200);self.cors();self.send_header("Content-Type","text/html; charset=utf-8");self.send_header("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'; connect-src 'self'");self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b);return
        if self.path=="/health":
            return self.reply(200,{"status":"ready","version":"3","engine":"Python + trimesh + Pillow + FFmpeg","maxConcurrentJobs":1,"maxAudioSeconds":30,"selftest":"Docker and CI configurations run real media smoke tests"})
        m=re.fullmatch(r"/jobs/([a-f0-9]{24})(?:/files/([a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,99}))?",self.path)
        if not m:return self.reply(404,{"error":"not found"})
        with LOCK:
            j=self.token_job(m[1])
            if not j:return self.reply(404,{"error":"job not found or expired"})
            folder=ROOT/m[1]
            if not m[2]:
                files=[{"name":p.name,"bytes":p.stat().st_size} for p in folder.iterdir() if p.is_file()] if folder.exists() and j["status"] not in {"queued","running"} else []
                data={k:j.get(k) for k in ("id","status","summary","events","limits","checks","kind")};data["files"]=files
                return self.reply(200,data)
            if j["status"] in {"queued","running"}:return self.reply(409,{"error":"job still writing files"})
            p=folder/m[2]
            if not p.is_file():return self.reply(404,{"error":"file missing"})
            self.send_response(200);self.cors();self.send_header("Content-Type","application/octet-stream");self.send_header("Content-Disposition",f'attachment; filename="{p.name}"');self.send_header("Content-Length",str(p.stat().st_size));self.end_headers()
            with p.open("rb") as f:shutil.copyfileobj(f,self.wfile)
if __name__=="__main__":
    print("WATAD execution server starting",flush=True)
    ThreadingHTTPServer(("0.0.0.0",int(os.environ.get("PORT","10000"))),Handler).serve_forever()
