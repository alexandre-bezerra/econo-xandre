from __future__ import annotations

import os
import subprocess
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
PID_FILE = DATA_DIR / "server.pid"
LOG_FILE = DATA_DIR / "server.log"
URL = "http://127.0.0.1:8000"
HEALTH_URL = f"{URL}/health"


def is_server_alive(timeout: float = 1.0) -> bool:
    try:
        with urllib.request.urlopen(HEALTH_URL, timeout=timeout) as resp:
            return resp.status == 200
    except Exception:
        return False


def start_background_server() -> None:
    py_exe = BASE_DIR / ".venv" / "Scripts" / "pythonw.exe"
    if not py_exe.exists():
        py_exe = BASE_DIR / ".venv" / "Scripts" / "python.exe"

    creation_flags = 0
    if os.name == "nt":
        creation_flags = subprocess.CREATE_NO_WINDOW | subprocess.DETACHED_PROCESS

    log_handle = open(LOG_FILE, "a", encoding="utf-8")
    proc = subprocess.Popen(
        [str(py_exe), "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd=str(BASE_DIR),
        stdout=log_handle,
        stderr=log_handle,
        creationflags=creation_flags,
        close_fds=False,
    )
    PID_FILE.write_text(str(proc.pid), encoding="utf-8")


def main() -> None:
    open_browser = "--no-browser" not in sys.argv
    if not is_server_alive():
        start_background_server()
        for _ in range(40):  # Wait up to 20s for cold startup
            if is_server_alive(timeout=0.8):
                break
            time.sleep(0.5)
    if open_browser:
        webbrowser.open(URL)


if __name__ == "__main__":
    main()
