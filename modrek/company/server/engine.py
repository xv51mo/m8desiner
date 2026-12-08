"""WATAD executive media tools. Only validated geometry, no AI-generated code execution."""
import math, json, subprocess, shutil, wave, re
from pathlib import Path
import numpy as np
import trimesh
from PIL import Image, ImageDraw, ImageFont

W,H,FPS=480,854,12
MAX_SECONDS=30
COLORS={"teal":"#00c2a8","amber":"#f4a261","black":"#14191e","white":"#f5f7fa","silver":"#adb8c2","red":"#d54852","blue":"#367bc1","gray":"#697a89","green":"#37976b","cream":"#f2e3c7"}
def s(v,n=1000): return str(v or "").strip()[:n]
def num(v,d=0,lo=-20,hi=20):
    try:
        x=float(v)
        return max(lo,min(hi,x)) if math.isfinite(x) else d
    except (ValueError,TypeError): return d
def vec(v,defaults,lo,hi):
    v=v if isinstance(v,list) else []
    return [num(v[i] if i<len(v) else None,d,lo,hi) for i,d in enumerate(defaults)]
def color(v,default="#00c2a8"):
    v=s(v,30)
    return v if re.fullmatch(r"#[0-9A-Fa-f]{6}",v) else COLORS.get(v,default)
def rgb(v): return tuple(bytes.fromhex(v[1:]))
def normalize_model(raw):
    if not isinstance(raw,dict) or not isinstance(raw.get("parts"),list): raise ValueError("Missing model geometry")
    out=[]
    for p in raw["parts"][:24]:
        if not isinstance(p,dict) or p.get("kind") not in {"box","sphere","cylinder","cone","torus"}: continue
        out.append({"kind":p["kind"],"name":s(p.get("name"),45) or p["kind"],"position":vec(p.get("position"),[0,0,0],-12,12),"size":vec(p.get("size"),[1,1,1],.06,12),"rotation":vec(p.get("rotation"),[0,0,0],-360,360),"color":color(p.get("color")),"motion":p.get("motion") if p.get("motion") in {"spin","slide","float"} else "none","axis":p.get("axis") if p.get("axis") in {"x","y","z"} else "y"})
    if len(out)<2: raise ValueError("Need at least two valid 3D parts")
    return {"name":s(raw.get("name"),75) or "3D model","background":color(raw.get("background"),"#16252d"),"parts":out}
def normalize_story(raw):
    if not isinstance(raw,dict) or not isinstance(raw.get("scenes"),list): raise ValueError("Missing storyboard")
    scenes=[]
    for o in raw["scenes"][:4]:
        if not isinstance(o,dict): continue
        title,text,visual=s(o.get("title"),60),s(o.get("text"),260),s(o.get("visual"),500)
        if title and text: scenes.append({"title":title,"text":text,"visual":visual or title,"camera":o.get("camera") if o.get("camera") in {"orbit","side","front","close","top"} else "orbit"})
    if len(scenes)<2: raise ValueError("Need at least two distinct story scenes")
    return scenes
def mesh_part(p):
    k=p["kind"]
    if k=="box": m=trimesh.creation.box()
    elif k=="sphere": m=trimesh.creation.icosphere(subdivisions=1,radius=.5)
    elif k=="cone":
        m=trimesh.creation.cone(radius=.5,height=1,sections=12);m.apply_translation([0,0,-.5]);m.apply_transform(trimesh.transformations.rotation_matrix(-math.pi/2,[1,0,0]))
    elif k=="cylinder":
        m=trimesh.creation.cylinder(radius=.5,height=1,sections=12);m.apply_transform(trimesh.transformations.rotation_matrix(-math.pi/2,[1,0,0]))
    else:
        m=trimesh.creation.torus(major_radius=.35,minor_radius=.15,major_sections=12,minor_sections=6)
    m.apply_scale(p["size"])
    m.apply_transform(trimesh.transformations.euler_matrix(*np.radians(p["rotation"])))
    return m
class Scene3D:
    def __init__(self, model):
        self.model=model; self.parts=[]
        for p in model["parts"]:
            m=mesh_part(p); self.parts.append((p,np.array(m.vertices),np.array(m.faces),rgb(p["color"])))
        points=np.concatenate([v+np.array(p["position"]) for p,v,f,c in self.parts])
        self.center=(points.max(0)+points.min(0))/2
        self.span=max(float(np.max(points.max(0)-points.min(0))),.5)
        self.floor=points.min(0)[1]-self.center[1]
    def export_glb(self,path):
        scene=trimesh.Scene()
        for i,(p,v,f,c) in enumerate(self.parts):
            m=trimesh.Trimesh(vertices=v+np.array(p["position"]),faces=f,process=False)
            m.visual.vertex_colors=np.tile(np.array((*c,255),dtype=np.uint8),(len(v),1));scene.add_geometry(m,node_name=f"part_{i}_{p['kind']}")
        scene.export(str(path))
        if Path(path).read_bytes()[:4]!=b"glTF": raise ValueError("GLB export invalid")
    def render(self,t,progress,camera="orbit",width=W,height=H):
        bg=rgb(self.model["background"]); im=Image.new("RGB",(width,height),bg);d=ImageDraw.Draw(im)
        for y in range(0,height,4):
            a=.65+.45*math.sin(y/height*math.pi)
            d.rectangle((0,y,width,y+4),fill=tuple(min(255,int(c*a)) for c in bg))
        base={"front":0,"side":math.pi/2,"top":.4,"close":.65}.get(camera,.45)
        angle=base+(progress*1.8 if camera=="orbit" else (progress-.5)*.25)
        span=self.span; dist=span*(3.0 if camera=="close" else 3.6)
        cam=np.array([math.sin(angle)*dist,span*(2.4 if camera=="top" else .85),math.cos(angle)*dist])
        forward=-cam/np.linalg.norm(cam); right=np.cross(forward,[0,1,0]); right/=np.linalg.norm(right); up=np.cross(right,forward)
        focus=height*.64/(2*math.tan(math.radians(20)))
        light=np.array([.35,.85,.4]);light/=np.linalg.norm(light)
        drawlist=[]
        for p,v,f,c in self.parts:
            pos=np.array(p["position"])-self.center; axis="xyz".index(p["axis"]);v=v.copy()
            if p["motion"]=="spin":
                a=np.zeros(3);a[axis]=1;rot=trimesh.transformations.rotation_matrix(t*1.8,a)[:3,:3];v=v@rot.T
            elif p["motion"] in {"slide","float"}: pos[axis]+=math.sin(t*2)*span*.07
            v+=pos; rel=v-cam; depth=rel@forward; safe=np.maximum(depth,.01)
            proj=np.column_stack([width/2+(rel@right)*focus/safe,height*.47-(rel@up)*focus/safe])
            tris=v[f]; n=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]); norm=np.linalg.norm(n,axis=1)
            vis=(norm>1e-9)&(np.sum(n*(cam-tris[:,0]),axis=1)>0)&(np.min(depth[f],axis=1)>.05)
            idx=np.flatnonzero(vis)
            if not len(idx): continue
            intensity=.42+.58*np.clip((n[idx]@light)/np.maximum(norm[idx],1e-9),0,1)
            for j,a in zip(idx,intensity):
                drawlist.append((float(np.mean(depth[f[j]])),proj[f[j]],tuple(int(min(255,k*a+18)) for k in c)))
        d.ellipse((width*.19,height*.63,width*.81,height*.76),fill=tuple(int(c*.55) for c in bg))
        for _,poly,c in sorted(drawlist,key=lambda q:q[0],reverse=True): d.polygon([tuple(map(float,v)) for v in poly],fill=c)
        if not drawlist: raise ValueError("3D camera sees no geometry")
        return im
def font(size):
    for p in ["/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf","/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]:
        if Path(p).exists(): return ImageFont.truetype(p,size)
    return ImageFont.load_default()
def caption(im,title,body,brand=True):
    d=ImageDraw.Draw(im);w,h=im.size
    d.rectangle((0,0,w,84),fill="#0f1419");d.rectangle((0,h-135,w,h),fill="#0f1419")
    def put(t,y,sz,fill):
        t=s(t,100);f=font(sz)
        while sz>15 and d.textlength(t,font=f)>w-30: sz-=1;f=font(sz)
        d.text((w/2,y),t,font=f,fill=fill,anchor="mm")
    put(title,42,25,"#f5f7fa");put(body,h-85,26,"#f5f7fa")
    if brand: put("@watad.tech",h-26,16,"#00c2a8")
    return im
def run(args,timeout=180):
    result=subprocess.run(args,capture_output=True,text=True,timeout=timeout)
    if result.returncode: raise RuntimeError((result.stderr or result.stdout or "tool error")[-500:])
    return result.stdout
def duration(path):
    try:
        with wave.open(str(path),"rb") as f: return f.getnframes()/f.getframerate()
    except Exception: return float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(path)]).strip())
def probe(path,expected):
    data=json.loads(run(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(path)],30))
    types={x["codec_type"] for x in data.get("streams",[])}
    dur=float(data["format"]["duration"])
    if not {"video","audio"}.issubset(types) or abs(dur-expected)>.45 or Path(path).stat().st_size<1000: raise RuntimeError("MP4 QA failed")
    run(["ffmpeg","-v","error","-threads","1","-i",str(path),"-f","null","-"],180)
    return {"duration":round(dur,2),"streams":sorted(types),"bytes":Path(path).stat().st_size,"decode":"passed"}
def render_video(folder,scenes,wav,model=None,images=None,motion_plans=None,progress=lambda _:None):
    folder=Path(folder);secs=duration(wav)
    if not 1<=secs<=MAX_SECONDS: raise ValueError(f"Free renderer requires 1–{MAX_SECONDS}s audio; got {secs:.1f}s")
    n=math.ceil(secs*FPS);weights=[max(1,len(o["text"].split())) for o in scenes];ends=np.cumsum(weights)/sum(weights)*secs
    stage=Scene3D(model) if model else None
    if stage: stage.export_glb(folder/"model.glb")
    motion_stages=None;motion_qa=[]
    if motion_plans is not None:
        from motion2d import MotionScene
        if len(motion_plans)!=len(scenes):raise ValueError("Missing motion scenes")
        motion_stages=[MotionScene(p) for p in motion_plans]
        for i,st in enumerate(motion_stages):
            start=0 if i==0 else ends[i-1];motion_qa.append(st.verify(float(ends[i]-start)))
    if not stage and not motion_stages and (not images or len(images)!=len(scenes)): raise ValueError("Missing original scene images")
    frames=folder/"frames";frames.mkdir(exist_ok=True)
    seen=set()
    try:
        for k in range(n):
            t=k/FPS;idx=min(len(scenes)-1,int(np.searchsorted(ends,t,side="right")));start=0 if idx==0 else ends[idx-1];p=max(0,min(1,(t-start)/(ends[idx]-start)));shot=scenes[idx]
            if stage: im=stage.render(t,p,shot["camera"])
            elif motion_stages: im=motion_stages[idx].render(p,t-start)
            else:
                source=images[idx];scale=max(W/source.width,H/source.height)*(1+.06*p);w,h=round(source.width*scale),round(source.height*scale);im=source.resize((w,h),Image.Resampling.BILINEAR).crop(((w-W)//2,(h-H)//2,(w+W)//2,(h+H)//2))
            words=shot["text"].split();a=(min(len(words)-1,int(p*len(words)))//5)*5
            im=caption(im,shot["title"]," ".join(words[a:a+5]))
            if idx not in seen: im.save(folder/f"shot-{idx+1}.jpg",quality=90);seen.add(idx)
            im.save(frames/f"{k:05d}.jpg",quality=83)
            if k%FPS==0: progress(f"المحرك: {k}/{n} إطار")
        if len(seen)!=len(scenes): raise ValueError("One or more scenes have no frame")
        dest=folder/"video.mp4";progress("المونتير: دمج التعليق والصورة باستخدام FFmpeg")
        run(["ffmpeg","-y","-loglevel","error","-threads","1","-framerate",str(FPS),"-i",str(frames/"%05d.jpg"),"-i",str(wav),"-t",str(secs),"-c:v","libx264","-preset","ultrafast","-threads","1","-pix_fmt","yuv420p","-c:a","aac","-b:a","96k","-movflags","+faststart",str(dest)],420)
        progress("مسؤول الجودة: فك ترميز الملف وفحص المسارات والمدة")
        qa=probe(dest,secs)
        if motion_qa:qa["layer_motion"]=motion_qa
        return qa
    finally: shutil.rmtree(frames,ignore_errors=True)
