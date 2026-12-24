#!/usr/bin/env python3
"""Servidor local sem dependências pagas para o sistema de vídeo do CEPRAEA.

Serve a interface web (src/) em http://127.0.0.1:8765 e gerencia a fila
sequencial de downloads do YouTube (vídeo completo ou múltiplos intervalos de
uma mesma transmissão) salvando direto na pasta configurada do Google Drive
(ex.: G:\\Meu Drive\\CEPRAEA\\Videos).
"""

from __future__ import annotations

import http.server
import json
import mimetypes
import os
import re
import shutil
import socketserver
import subprocess
import threading
import time
import urllib.parse
import uuid
import webbrowser
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent
SRC_DIR = ROOT_DIR / "src"
DEFAULT_PORT = int(os.environ.get("CEPRAEA_PORT", "8765"))


def is_wsl() -> bool:
    try:
        return "microsoft" in os.uname().release.lower() or Path("/proc/sys/fs/binfmt_misc/WSLInterop").exists()
    except Exception:
        return False


def normalize_drive_path(raw_path: str) -> str:
    raw = str(raw_path or "").strip()
    if not raw:
        raw = r"G:\Meu Drive\CEPRAEA\Videos"
    if is_wsl():
        m = re.match(r"^([A-Za-z]):[\\/](.*)$", raw)
        if m:
            drive = m.group(1).lower()
            rest = m.group(2).replace("\\", "/")
            return f"/mnt/{drive}/{rest}"
    return raw


DEFAULT_DRIVE_DIR = normalize_drive_path(
    os.environ.get("CEPRAEA_DRIVE_DIR", r"G:\Meu Drive\CEPRAEA\Videos")
)


def open_browser_url(url: str) -> None:
    if os.environ.get("CEPRAEA_NO_BROWSER") == "1":
        return
    if is_wsl():
        for cmd in (
            ["powershell.exe", "-NoProfile", "-Command", f"Start-Process chrome.exe '{url}'"],
            ["cmd.exe", "/c", "start", "", url],
        ):
            try:
                subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return
            except Exception:
                continue
    webbrowser.open(url)


def sanitize_filename(name: str, max_len: int = 80) -> str:
    cleaned = re.sub(r'[\\/:*?"<>|\r\n\s]+', "_", str(name or "").strip())
    cleaned = re.sub(r"_+", "_", cleaned).strip("._")
    return (cleaned or "jogo_cepraea")[:max_len]


def check_runtime_tools() -> dict[str, Any]:
    ytdlp_path = shutil.which("yt-dlp")
    ffmpeg_path = shutil.which("ffmpeg")
    return {
        "ok": True,
        "ytdlp": bool(ytdlp_path),
        "ffmpeg": bool(ffmpeg_path),
        "ytdlp_path": ytdlp_path,
        "ffmpeg_path": ffmpeg_path,
        "wsl": is_wsl(),
        "default_output_dir": DEFAULT_DRIVE_DIR,
        "output_dir_exists": Path(DEFAULT_DRIVE_DIR).exists(),
    }


def build_ytdlp_command(
    url: str,
    out_template: str,
    start_hms: str | None = None,
    end_hms: str | None = None,
    full_video: bool = False,
) -> list[str]:
    cmd = [
        "yt-dlp",
        "--no-playlist",
        "--newline",
        "-f",
        "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b",
        "--merge-output-format",
        "mp4",
        "-o",
        out_template,
    ]
    if not full_video and start_hms and end_hms:
        cmd.extend([
            "--download-sections",
            f"*{start_hms}-{end_hms}",
            "--force-keyframes-at-cuts",
        ])
    cmd.append(url)
    return cmd


def resolve_allowed_video_path(
    raw: str, roots: list[str], allowed_files: list[str]
) -> Path | None:
    """Resolve `raw` e devolve o caminho real somente se autorizado (RNF-SEG-001).

    Autorizado = arquivo registrado explicitamente (`allowed_files`) ou localizado
    sob uma raiz permitida (`roots`). A resolução segue `..` e symlinks, e o
    destino final é o que é comparado. Retorna None se negado ou inexistente.
    """
    if not raw:
        return None
    try:
        real = Path(raw).resolve(strict=True)
    except (OSError, RuntimeError, ValueError):
        return None
    if not real.is_file():
        return None
    for allowed in allowed_files:
        try:
            if Path(allowed).resolve(strict=True) == real:
                return real
        except (OSError, RuntimeError, ValueError):
            continue
    for root in roots:
        try:
            real_root = Path(root).resolve(strict=True)
        except (OSError, RuntimeError, ValueError):
            continue
        if real.is_relative_to(real_root):
            return real
    return None


class DownloadQueueManager:
    """Gerencia fila sequencial de downloads garantindo execução de todos os itens."""

    def __init__(self, runner=None) -> None:
        self._lock = threading.Lock()
        self._jobs: list[dict[str, Any]] = []
        self._worker_running = False
        self._runner = runner or self._default_runner

    def list_jobs(self) -> list[dict[str, Any]]:
        with self._lock:
            return [dict(j) for j in self._jobs]

    def enqueue_batch(
        self, url: str, output_dir: str, items: list[dict[str, Any]]
    ) -> list[dict[str, Any]]:
        created: list[dict[str, Any]] = []
        target_dir = Path(normalize_drive_path(output_dir or DEFAULT_DRIVE_DIR))
        with self._lock:
            for idx, item in enumerate(items, start=1):
                full_video = bool(item.get("full_video"))
                adversario = sanitize_filename(item.get("adversario") or "")
                periodo = sanitize_filename(item.get("periodo") or "JOGO")
                label = str(item.get("label") or f"Jogo {idx}").strip()
                start_hms = str(item.get("start_hms") or "").strip()
                end_hms = str(item.get("end_hms") or "").strip()

                parts = ["CEPRAEA"]
                if adversario and adversario != "jogo_cepraea":
                    parts.append(f"vs_{adversario}")
                parts.append(periodo)
                if not full_video and start_hms and end_hms:
                    parts.append(
                        f"{start_hms.replace(':', '')}_{end_hms.replace(':', '')}"
                    )
                stem = sanitize_filename("_".join(parts))
                job_id = str(uuid.uuid4())
                out_file = str(target_dir / f"{stem}_{job_id[:6]}.mp4")

                job = {
                    "id": job_id,
                    "url": url,
                    "label": label,
                    "adversario": item.get("adversario") or "",
                    "competicao": item.get("competicao") or "",
                    "periodo": item.get("periodo") or "JOGO_COMPLETO",
                    "full_video": full_video,
                    "start_hms": start_hms,
                    "end_hms": end_hms,
                    "output_dir": str(target_dir),
                    "output_file": out_file,
                    "status": "queued",
                    "error": None,
                    "attempts": 0,
                    "created_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
                    "finished_at": None,
                }
                self._jobs.append(job)
                created.append(dict(job))

            self._ensure_worker_locked()
        return created

    def retry_job(self, job_id: str) -> dict[str, Any] | None:
        with self._lock:
            for job in self._jobs:
                if job["id"] == job_id and job["status"] == "error":
                    job["status"] = "queued"
                    job["error"] = None
                    self._ensure_worker_locked()
                    return dict(job)
        return None

    def _ensure_worker_locked(self) -> None:
        if not self._worker_running:
            self._worker_running = True
            t = threading.Thread(target=self._process_loop, daemon=True)
            t.start()

    def _process_loop(self) -> None:
        while True:
            next_job: dict[str, Any] | None = None
            with self._lock:
                for job in self._jobs:
                    if job["status"] == "queued":
                        job["status"] = "downloading"
                        next_job = dict(job)
                        break
                if next_job is None:
                    self._worker_running = False
                    return

            ok, err = self._run_with_retry(next_job)
            with self._lock:
                for job in self._jobs:
                    if job["id"] == next_job["id"]:
                        job["attempts"] = next_job["attempts"]
                        job["status"] = "completed" if ok else "error"
                        job["error"] = None if ok else err
                        job["finished_at"] = time.strftime("%Y-%m-%dT%H:%M:%S")
                        break

    def _run_with_retry(self, job: dict[str, Any]) -> tuple[bool, str | None]:
        last_err = None
        for attempt in range(1, 3):
            job["attempts"] = attempt
            ok, err = self._runner(job)
            if ok:
                return True, None
            last_err = err
            if attempt == 1:
                time.sleep(0.5)
        return False, last_err

    @staticmethod
    def _default_runner(job: dict[str, Any]) -> tuple[bool, str | None]:
        if not shutil.which("yt-dlp"):
            return (
                False,
                "yt-dlp não encontrado no Windows. Instale com: winget install yt-dlp ffmpeg",
            )
        if not job["full_video"] and not shutil.which("ffmpeg"):
            return (
                False,
                "ffmpeg necessário para recortar trechos do YouTube. Instale com: winget install ffmpeg",
            )
        try:
            Path(job["output_dir"]).mkdir(parents=True, exist_ok=True)
        except OSError as exc:
            return False, f"Não foi possível acessar a pasta de destino: {exc}"

        cmd = build_ytdlp_command(
            url=job["url"],
            out_template=job["output_file"],
            start_hms=job.get("start_hms"),
            end_hms=job.get("end_hms"),
            full_video=bool(job.get("full_video")),
        )
        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.returncode != 0:
            msg = (proc.stderr or proc.stdout or "Falha no yt-dlp").strip()
            return False, msg[-400:]
        return True, None


QUEUE = DownloadQueueManager()


class CepraeaHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SRC_DIR), **kwargs)

    def _send_json(self, payload: Any, status: int = 200) -> None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json(check_runtime_tools())
            return
        if parsed.path == "/api/downloads":
            self._send_json({"jobs": QUEUE.list_jobs()})
            return
        if parsed.path == "/api/video":
            qs = urllib.parse.parse_qs(parsed.query)
            file_path = qs.get("path", [""])[0]
            self._serve_video_range(file_path)
            return
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/youtube/info":
            body = self._read_json()
            url = str(body.get("url") or "").strip()
            if not url:
                self._send_json({"error": "URL ausente."}, status=400)
                return
            if not shutil.which("yt-dlp"):
                self._send_json(
                    {"error": "yt-dlp não instalado neste computador."}, status=503
                )
                return
            proc = subprocess.run(
                ["yt-dlp", "--dump-json", "--no-playlist", url],
                capture_output=True,
                text=True,
                timeout=45,
            )
            if proc.returncode != 0:
                self._send_json(
                    {"error": (proc.stderr or "Não foi possível ler o vídeo.").strip()[-300:]},
                    status=422,
                )
                return
            meta = json.loads(proc.stdout.splitlines()[0])
            self._send_json({
                "id": meta.get("id"),
                "title": meta.get("title"),
                "duration": meta.get("duration") or 0,
                "uploader": meta.get("uploader") or "",
            })
            return

        if parsed.path == "/api/downloads":
            body = self._read_json()
            url = str(body.get("url") or "").strip()
            output_dir = str(body.get("output_dir") or DEFAULT_DRIVE_DIR).strip()
            items = body.get("items") or []
            if not url or not isinstance(items, list) or len(items) == 0:
                self._send_json(
                    {"error": "Informe a URL e pelo menos 1 item para baixar."},
                    status=400,
                )
                return
            jobs = QUEUE.enqueue_batch(url, output_dir, items)
            self._send_json({"jobs": jobs}, status=201)
            return

        m = re.fullmatch(r"/api/downloads/([^/]+)/retry", parsed.path)
        if m:
            job = QUEUE.retry_job(m.group(1))
            if not job:
                self._send_json({"error": "Job não encontrado ou não falhou."}, status=404)
                return
            self._send_json({"job": job})
            return

        self._send_json({"error": "Rota não encontrada."}, status=404)

    def _serve_video_range(self, raw_path: str) -> None:
        allowed_files = [
            j["output_file"]
            for j in QUEUE.list_jobs()
            if j.get("status") == "completed" and j.get("output_file")
        ]
        p = resolve_allowed_video_path(raw_path, [DEFAULT_DRIVE_DIR], allowed_files)
        if p is None:
            self.send_error(404, "Arquivo de vídeo não encontrado ou não autorizado.")
            return
        file_size = p.stat().st_size
        ctype = mimetypes.guess_type(str(p))[0] or "video/mp4"
        range_header = self.headers.get("Range")
        start = 0
        end = file_size - 1
        status = 200
        if range_header and range_header.startswith("bytes="):
            spec = range_header.replace("bytes=", "").split(",")[0]
            s_part, e_part = spec.split("-", 1)
            if s_part:
                start = int(s_part)
            if e_part:
                end = min(int(e_part), file_size - 1)
            status = 206

        length = end - start + 1
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
        self.end_headers()

        with p.open("rb") as fh:
            fh.seek(start)
            remaining = length
            while remaining > 0:
                chunk = fh.read(min(65536, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)


class ThreadingTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True


def main() -> None:
    url = f"http://127.0.0.1:{DEFAULT_PORT}/"
    print(f"CEPRAEA Motor Local ativo em {url}")
    print(f"Pasta padrão do Google Drive: {DEFAULT_DRIVE_DIR}")
    threading.Timer(0.8, lambda: open_browser_url(url)).start()
    with ThreadingTCPServer(("127.0.0.1", DEFAULT_PORT), CepraeaHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServidor encerrado.")


if __name__ == "__main__":
    main()
