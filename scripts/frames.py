"""Build the production renderer with a headless Metal entry point."""
from pathlib import Path
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
out = root / "examples" / "frames"
out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix="adria-frames-") as tmp:
    source = Path(tmp) / "src"
    source.mkdir()
    for file in [*root.glob("*.blood"), root/"package.lock", root/"pinch.m"]:
        if not file.name.endswith("_tests.blood"):
            shutil.copy(file,source)
    main = source / "main.blood"
    body = main.read_text().split("pub fn main()")[0]
    main.write_text(body + (root/"scripts/snap.txt").read_text() + (root/"scripts/frames.txt").read_text())
    subprocess.run(["blood","build","-o","frames"],cwd=source,check=True)
    for folder in ["examples","adria-ps"]:
        (Path(tmp)/folder).symlink_to(root/folder)
    subprocess.run([source/"frames"],cwd=tmp,timeout=90,check=True)
    for frame in Path(tmp).glob("*.ppm"):
        subprocess.run(["ffmpeg","-loglevel","error","-y","-i",frame,out/(frame.stem+".png")],check=True)
