"""HTTP integration test: synthetic inference/voice, actual geometry, encoding and artifact authorization."""
import json, math, struct, wave, time, threading, tempfile, zipfile
from io import BytesIO
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from pathlib import Path
import server
from engine import normalize_model, Scene3D

def audio():
    b=BytesIO()
    with wave.open(b,"wb") as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(16000)
        w.writeframes(b"".join(struct.pack("<h",int(1200*math.sin(i*.05))) for i in range(32000)))
    return b.getvalue()

model={"name":"sample","parts":[{"kind":"box","size":[2,1,1],"position":[0,0,0],"color":"red"},{"kind":"cylinder","size":[.8,.5,.8],"position":[0,.7,0],"color":"silver"},{"kind":"sphere","size":[.5,.5,.5],"position":[0,1,0],"color":"teal"},{"kind":"cone","size":[.4,.4,.4],"position":[.8,1,0],"color":"amber"},{"kind":"torus","size":[.5,.5,.5],"position":[-.8,1,0],"color":"silver"}]}
scenes={"scenes":[{"title":"لقطة أولى","text":"Test narration one","visual":"Product","camera":"orbit"},{"title":"لقطة ثانية","text":"Test narration two","visual":"Side view","camera":"side"}]}
def fixture(route,body,password,timeout=100):
    assert password=="fixture-secret"
    if route=="/":return audio(),"audio/wav"
    system=body["system"]
    if "Reply OK only" in system: result="OK"
    elif "You are Project Manager." in system: result={"goal":"test","steps":["create"],"deliverables":["MP4"]}
    elif "You are Creative Director." in system:result=scenes
    elif "You are 3D Modeler." in system:result=model
    elif "You are 3D Motion Designer." in system:result={"moves":[{"part":2,"motion":"spin","axis":"y"}],"cameras":["orbit","side"]}
    elif "You are Quality Control." in system:result={"issues":[],"unverified":["visual quality"],"recommendation":"review"}
    else:raise AssertionError(system[:100])
    return json.dumps({"answer":result if isinstance(result,str) else json.dumps(result)}).encode(),"application/json"
server.call=fixture
with tempfile.TemporaryDirectory() as tmp:
    server.ROOT=Path(tmp)
    http=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
    thread=threading.Thread(target=http.serve_forever,daemon=True);thread.start()
    root="http://127.0.0.1:"+str(http.server_port)
    origin="http://127.0.0.1:10000"
    def req(path,data=None,token=None,method=None,raw=False):
        headers={"Origin":origin}
        if token:headers["Authorization"]="Bearer "+token
        if data is not None:headers["Content-Type"]="application/json";data=json.dumps(data).encode()
        with urlopen(Request(root+path,data=data,headers=headers,method=method),timeout=10) as r:
            b=r.read();return b if raw else json.loads(b)
    try:
        assert req("/health")["status"]=="ready"
        assert "WATAD TECH" in req("/",raw=True).decode()
        j=req("/jobs",{"brief":"صمملي إعلان ثلاثي الأبعاد لمنتج"},token="fixture-secret");job,token=j["id"],j["token"]
        try:req("/jobs/"+job,token="wrong");raise AssertionError("Private job leaked")
        except HTTPError as e:assert e.code==404
        for _ in range(300):
            result=req("/jobs/"+job,token=token)
            if result["status"] not in {"queued","running"}:break
            time.sleep(.2)
        assert result["status"]=="review",result
        assert result["checks"][0]["status"]=="pass",result
        data=req("/jobs/"+job+"/files/video.mp4",token=token,raw=True)
        assert b"ftyp" in data[:16]
        glb=req("/jobs/"+job+"/files/model.glb",token=token,raw=True);assert glb[:4]==b"glTF"
        bundle=req("/jobs/"+job+"/files/watad-project.zip",token=token,raw=True)
        with zipfile.ZipFile(BytesIO(bundle)) as z:assert {"video.mp4","model.glb","animation-plan.json"}.issubset(z.namelist())
        assert req("/jobs/"+job+"/approve",token=token,method="POST")["status"]=="approved"
        print("WATAD HTTP TEST PASSED: private job, real MP4/GLB/ZIP, FFmpeg decode, explicit approval; AI and audio fixtures only",flush=True)
        sample=Path("test-output");sample.mkdir(exist_ok=True)
        (sample/"demo-3d.mp4").write_bytes(data);(sample/"demo.glb").write_bytes(glb)
    finally:http.shutdown();http.server_close()
