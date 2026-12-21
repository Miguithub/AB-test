"""Re-execute selected notebooks from project directories and verify their outputs."""
from pathlib import Path
import argparse
import os
import subprocess
import sys
import nbformat
from nbclient import NotebookClient

ROOT = Path(__file__).resolve().parent
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("projects", nargs="*", help="Folder names, defaults to all three")
    args = parser.parse_args()
    allowed = {p.parent.name:p for p in ROOT.glob("0*-*/Analysis.ipynb")}
    for name in args.projects or sorted(allowed):
        if name not in allowed:
            parser.error(f"Unknown project {name}. Choose from {sorted(allowed)}")
        path = allowed[name]
        print(f"Running {name}", flush=True)
        nb = nbformat.read(path, as_version=4)
        NotebookClient(nb, kernel_name="python3",timeout=1200,record_timing=False,
                       resources={"metadata":{"path":str(path.parent)}}).execute()
        nbformat.validate(nb)
        nbformat.write(nb, path)
    subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"],
                   cwd=ROOT, check=True)

