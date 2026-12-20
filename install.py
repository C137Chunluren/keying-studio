"""Install the local Codex skill and start the offline classroom."""
from pathlib import Path
import subprocess,sys
if __name__=='__main__':
    raise SystemExit(subprocess.call([sys.executable,'-B','-X','utf8',Path(__file__).resolve().parent/'multisubject-lesson-video'/'install.py',*sys.argv[1:]]))
