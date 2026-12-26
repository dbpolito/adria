"""Build the isolated VM against the toolchain pinned by upstream."""
from pathlib import Path
import json
import os
import subprocess
import tempfile
import shutil

root = Path(__file__).resolve().parents[1]
rev = "336a8a58be83523a3045b5095ba48cc81cdfa249"
cache = Path(os.getenv("XDG_CACHE_HOME",Path.home()/".cache"))/"adria"/"psychoscript.git"
cache.parent.mkdir(parents=True,exist_ok=True)

def run(*args,**kwargs):
    subprocess.run(args,check=True,**kwargs)

if not cache.exists():
    run("git","init","-q","--bare",cache)
git = ["git","-C",cache]
if subprocess.run([*git,"cat-file","-e",rev+"^{commit}"],stderr=subprocess.DEVNULL).returncode:
    run(*git,"fetch","-q","--depth=1","https://github.com/anomalyco/psychoscript.git",rev)
with tempfile.TemporaryDirectory(prefix="adria-worker-") as tmp:
    archive = Path(tmp)/"source.tar"
    run(*git,"archive",rev,"blood/psychoscript","LICENSE","-o",archive)
    run("tar","xf",archive,"-C",tmp)
    base = Path(tmp)/"blood"
    run("./psychoscript/deps.sh",cwd=base)
    (base/"workspace.blood").write_text('Workspace { members: ["psychoscript","worker","pkg/*"] }\n')
    worker = base/"worker"
    worker.mkdir()
    (worker/"package.blood").write_text('Package { name:"worker", entry:"worker.main", deps:[Dep { name:"psychoscript",caps:[] }], caps:[.Stdio,.Clock] }\n')
    source = (root/"scripts/worker.blood.in").read_text()
    for name in ("sdk","normalize","context"):
        js = (root/f"scripts/{name}.js").read_text()
        source += f'\npriv fn {name}() -> str {{ '+json.dumps(js,ensure_ascii=False).replace("$","$$")+" }\n"
    (worker/"main.blood").write_text(source)
    env = dict(os.environ,BLOOD_TOOLCHAIN="0.0.19")
    run("blood","load","--stage-only",".",cwd=base,env=env)
    run("blood","build","worker.main","-o","adria-ps",cwd=base,env=env)
    shutil.copy2(base/"adria-ps",root/"adria-ps.new")
    (root/"adria-ps.new").replace(root/"adria-ps")
