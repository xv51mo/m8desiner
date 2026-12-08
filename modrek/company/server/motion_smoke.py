import tempfile,wave,math,struct
from pathlib import Path
from motion2d import norm,MotionScene
from engine import render_video
# Synthetic scene fixture: real layer transforms and encoded motion, not live AI.
a=norm({"background":"cream","layers":[["water","wave",500,1080,900,340,"blue","still",0,0,2,0],["sun","circle",780,180,160,160,"amber","pulse",0,0,1.5,0],["vapor1","drop",340,820,70,100,"blue","rise",0,-420,2,0],["vapor2","drop",520,900,65,95,"blue","rise",30,-390,2,.1],["cloud","cloud",500,240,380,180,"white","loop",40,0,2,0],["ground","rect",500,1260,900,80,"brown","still",0,0,2,0]]})
b=norm({"background":"cream","layers":[["body","round",500,750,420,220,"teal","still",0,0,2,0],["gear1","gear",400,780,155,155,"gray","spin",0,0,1,0],["gear2","gear",590,780,150,150,"amber","spin",0,0,1.5,0],["pipe","rect",500,530,100,220,"blue","still",0,0,2,0],["marker","arrow",220,430,160,90,"red","loop",80,0,1.5,0]]})
for p in (a,b):
    check=MotionScene(p).verify(2)
    assert len(check["moving_layers"])>=2 and check["changed_pixel_fraction"]>=.002 and check["fixed_camera"]
try:norm({"layers":[["a","rect",100,100,100,100,"teal","still"]] * 5});raise AssertionError("static scene accepted")
except ValueError:pass
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp);audio=root/"narration.wav"
    with wave.open(str(audio),"wb") as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(16000)
        w.writeframes(b"".join(struct.pack("<h",int(1200*math.sin(i*.05))) for i in range(64000)))
    scenes=[{"title":"تبخر الماء","text":"Water evaporates as heat increases","camera":"orbit"},{"title":"أجزاء متحركة","text":"Moving mechanical parts demonstration","camera":"side"}]
    qa=render_video(root,scenes,audio,motion_plans=[a,b])
    assert qa["decode"]=="passed" and len(qa["layer_motion"])==2
    import shutil,json
    out=Path("test-output");out.mkdir(exist_ok=True);shutil.copy(root/"video.mp4",out/"demo-2d-motion.mp4");(out/"motion-qa.json").write_text(json.dumps(qa,indent=2))
    print("WATAD 2D MOTION TEST PASSED: fixed camera, independently moving layers, actual MP4",qa,flush=True)
