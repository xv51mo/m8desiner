"""Declarative 2D motion graphics. Layered vector parts, independent motion, fixed camera."""
import math,re
from PIL import Image,ImageDraw,ImageFont
import numpy as np
W,H=480,854
# 1000 x 1400 design coordinate space, kept inside the title/caption safe region.
SCALE=.46; OFFSET_Y=93
COLORS={"cream":"#f4efe6","ink":"#24333a","teal":"#1e5e59","amber":"#f4a261","red":"#a43c4b","blue":"#4e9ad2","white":"#ffffff","gray":"#84939b","green":"#67996b","yellow":"#eab54e","brown":"#926b4d","black":"#14191e"}
def f(v,d=0,lo=-2000,hi=2000):
    try:
        v=float(v);return min(hi,max(lo,v)) if math.isfinite(v) else d
    except (ValueError,TypeError):return d
def c(v,default="ink"):
    v=str(v or "")
    return v if re.fullmatch(r"#[0-9a-fA-F]{6}",v) else COLORS.get(v,COLORS[default])
def smooth(p):return p*p*(3-2*p)
def norm(raw):
    if not isinstance(raw,dict) or not isinstance(raw.get("layers"),list):raise ValueError("Missing layered motion scene")
    layers=[];names=set()
    for i,row in enumerate(raw["layers"][:32]):
        # [name,shape,x,y,w,h,color,motion,dx,dy,period,delay]
        if not isinstance(row,list) or len(row)<8:continue
        name=str(row[0])[:45];kind=row[1]
        if not name or name in names or kind not in {"rect","round","circle","ellipse","triangle","line","arrow","gear","drop","cloud","person","wave"}:continue
        names.add(name);x=f(row[2],500,0,1000);y=f(row[3],700,0,1400)
        w=f(row[4],100,12,1000);h=f(row[5],100,12,1400);motion=row[7]
        if motion not in {"still","slide","loop","rise","spin","pulse","reveal","swing","flow"}:motion="still"
        dx=f(row[8] if len(row)>8 else 0,0,-1000,1000);dy=f(row[9] if len(row)>9 else 0,0,-1400,1400)
        period=f(row[10] if len(row)>10 else 2,2,.3,12);delay=f(row[11] if len(row)>11 else 0,0,0,.8)
        if motion in {"slide","loop","rise","flow"} and abs(dx)+abs(dy)<15:motion="still"
        if motion=="spin" and kind in {"circle","ellipse"} and abs(w-h)<4:motion="still"
        layers.append({"name":name,"kind":kind,"x":x,"y":y,"w":w,"h":h,"color":c(row[6]),"motion":motion,"dx":dx,"dy":dy,"period":period,"delay":delay})
    if len(layers)<4:raise ValueError("Need at least four distinct scene layers")
    if sum(l["motion"]!="still" for l in layers)<2:raise ValueError("Need two independently moving visible layers")
    return {"background":c(raw.get("background"),"cream"),"layers":layers}
def transform(l,p,t):
    q=min(1,max(0,(p-l["delay"])/(1-l["delay"])))
    phase=2*math.pi*t/l["period"];m=l["motion"];x=y=angle=0;scale=alpha=1
    if m=="slide":x=l["dx"]*(1-smooth(q));y=l["dy"]*(1-smooth(q))
    elif m=="loop":x=l["dx"]*math.sin(phase);y=l["dy"]*math.sin(phase)
    elif m=="rise":x=l["dx"]*smooth(q);y=l["dy"]*smooth(q)
    elif m=="flow":x=l["dx"]*(t/l["period"]%1);y=l["dy"]*(t/l["period"]%1);alpha=min(1,(1-t/l["period"]%1)*4)
    elif m=="spin":angle=360*t/l["period"]
    elif m=="swing":angle=25*math.sin(phase)
    elif m=="pulse":scale=1+.14*math.sin(phase)
    elif m=="reveal":scale=.25+.75*smooth(q);alpha=smooth(q)
    return x,y,angle,scale,alpha
def sprite(l):
    # Local raster sprite with transparent background; each layer has a separate transform.
    w=max(6,round(l["w"]*SCALE));h=max(6,round(l["h"]*SCALE));pad=6
    im=Image.new("RGBA",(w+pad*2,h+pad*2));d=ImageDraw.Draw(im);x0=y0=pad;x1=pad+w;y1=pad+h
    x=(x0+x1)/2;y=(y0+y1)/2;ink=COLORS["ink"];fill=l["color"];kind=l["kind"];stroke=2
    if kind=="rect":d.rectangle((x0,y0,x1,y1),fill=fill,outline=ink,width=stroke)
    elif kind=="round":d.rounded_rectangle((x0,y0,x1,y1),radius=max(2,min(w,h)//7),fill=fill,outline=ink,width=stroke)
    elif kind in {"circle","ellipse"}:d.ellipse((x0,y0,x1,y1),fill=fill,outline=ink,width=stroke)
    elif kind=="triangle":d.polygon([(x,y0),(x1,y1),(x0,y1)],fill=fill,outline=ink,width=stroke)
    elif kind=="line":d.line([(x0,y0),(x1,y1)],fill=fill,width=max(3,min(12,round(min(w,h)/4))))
    elif kind=="arrow":
        pts=[(x0,y-h*.15),(x0+w*.65,y-h*.15),(x0+w*.65,y0),(x1,y),(x0+w*.65,y1),(x0+w*.65,y+h*.15),(x0,y+h*.15)]
        d.polygon(pts,fill=fill,outline=ink,width=stroke)
    elif kind=="gear":
        pts=[]
        for i in range(48):
            a=i*math.tau/48;r=1 if i%4 in (1,2) else .78
            pts.append((x+math.cos(a)*w*.5*r,y+math.sin(a)*h*.5*r))
        d.polygon(pts,fill=fill,outline=ink,width=stroke);d.ellipse((x-w*.15,y-h*.15,x+w*.15,y+h*.15),fill="#f4efe6",outline=ink,width=stroke)
    elif kind=="drop":
        pts=[(x,y0),(x0+w*.13,y0+h*.56),(x0+w*.16,y0+h*.78),(x,y1),(x1-w*.16,y0+h*.78),(x1-w*.13,y0+h*.56)]
        d.polygon(pts,fill=fill,outline=ink,width=stroke)
    elif kind=="cloud":
        for a,b,rw,rh in [(0,.3,.45,.6),(.24,.02,.52,.85),(.58,.29,.42,.6)]:d.ellipse((x0+w*a,y0+h*b,x0+w*(a+rw),y0+h*(b+rh)),fill=fill,outline=ink,width=stroke)
        d.rounded_rectangle((x0+w*.08,y0+h*.53,x1-w*.08,y1),radius=max(2,h//8),fill=fill)
    elif kind=="person":
        d.ellipse((x-w*.19,y0,x+w*.19,y0+h*.28),fill="#e6b08b",outline=ink,width=stroke)
        d.rounded_rectangle((x-w*.24,y0+h*.28,x+w*.24,y0+h*.71),radius=max(2,w//10),fill=fill,outline=ink,width=stroke)
        d.line([(x-w*.18,y0+h*.38),(x-w*.43,y0+h*.59)],fill=ink,width=max(3,w//13));d.line([(x+w*.18,y0+h*.38),(x+w*.43,y0+h*.56)],fill=ink,width=max(3,w//13))
        d.line([(x-w*.12,y0+h*.7),(x-w*.21,y1)],fill=ink,width=max(3,w//10));d.line([(x+w*.12,y0+h*.7),(x+w*.21,y1)],fill=ink,width=max(3,w//10))
        d.ellipse((x-w*.09,y0+h*.1,x-w*.045,y0+h*.145),fill=ink);d.ellipse((x+w*.045,y0+h*.1,x+w*.09,y0+h*.145),fill=ink)
    elif kind=="wave":
        pts=[(x0+i*w/50,y0+h*.25+math.sin(i*math.tau/25)*h*.16) for i in range(51)]+[(x1,y1),(x0,y1)]
        d.polygon(pts,fill=fill,outline=ink,width=stroke)
    return im
class MotionScene:
    def __init__(self,plan):
        self.plan=plan;self.sprites=[sprite(l) for l in plan["layers"]]
    def render(self,p,t):
        im=Image.new("RGBA",(W,H),self.plan["background"])
        for l,base in zip(self.plan["layers"],self.sprites):
            dx,dy,angle,scale,alpha=transform(l,p,t)
            if alpha<.02:continue
            layer=base
            if abs(scale-1)>.01:layer=layer.resize((max(1,round(base.width*scale)),max(1,round(base.height*scale))),Image.Resampling.BICUBIC)
            if abs(angle%360)>.2:layer=layer.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
            if alpha<.99:layer=layer.copy();layer.putalpha(layer.getchannel("A").point(lambda a:round(a*alpha)))
            x=round((l["x"]+dx)*SCALE+(W-1000*SCALE)/2-layer.width/2)
            y=round(OFFSET_Y+(l["y"]+dy)*SCALE-layer.height/2)
            im.alpha_composite(layer,(x,y))
        return im.convert("RGB")
    def verify(self,duration=2):
        # Measure the rendered content, not caption changes or global camera motion.
        frames=[np.asarray(self.render(p,p*duration),dtype=np.int16)[90:719] for p in (.1,.35,.65,.9)]
        changed=max(float(np.mean(np.max(np.abs(a-b),axis=2)>12)) for a,b in zip(frames,frames[1:]))
        animated=[l["name"] for l in self.plan["layers"] if l["motion"]!="still"]
        if changed<.002:raise ValueError("Layer motion was not visually measurable")
        return {"moving_layers":animated,"changed_pixel_fraction":round(changed,4),"fixed_camera":True}
