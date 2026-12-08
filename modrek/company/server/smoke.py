import tempfile, wave, struct, math
from pathlib import Path
from engine import normalize_model, Scene3D, render_video
with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp);p=root/"narration.wav"
    with wave.open(str(p),"wb") as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(16000)
        w.writeframes(b"".join(struct.pack("<h",int(1500*math.sin(i*.05))) for i in range(32000)))
    model=normalize_model({"parts":[{"kind":"box","position":[0,0,0],"size":[2,1,1],"color":"red"},{"kind":"cylinder","position":[0,0.8,0],"size":[.8,.5,.8],"color":"silver"}]})
    scenes=[{"title":"Test 1","text":"Synthetic test audio","camera":"orbit"},{"title":"Test 2","text":"File verification only","camera":"side"}]
    out=render_video(root,scenes,p,model=model)
    assert (root/"model.glb").read_bytes()[:4]==b"glTF" and out["decode"]=="passed"
    print("WATAD SELF-TEST: real GLB and MP4 created and decoded",out,flush=True)
