"""Build the public Pages export; never publish local media or credentials."""
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
env = dict(os.environ, NEXT_PUBLIC_BASE_PATH='/momentum-website',
           MOMENTUM_SITE_ORIGIN='https://bat39.github.io',
           NEXT_PUBLIC_DEMO_SILENT='0', NEXT_TELEMETRY_DISABLED='1')
subprocess.run(['npm', 'run', 'build'], check=True, cwd=ROOT, env=env)
subprocess.run(['python3', 'scripts/harden-export.py', 'out'], check=True, cwd=ROOT)
output = ROOT / 'out'
docs = ROOT / 'docs'
staging = ROOT / 'docs.next'
if staging.exists():
    shutil.rmtree(staging)
shutil.copytree(output, staging)
if docs.exists():
    shutil.rmtree(docs)
staging.rename(docs)
print('GitHub Pages build ready in docs/.')
