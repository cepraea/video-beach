"""Núcleo comum do PoC do ADR-002: SQLite + FFmpeg, sem GUI e sem dependências.

Operação medida: validar intervalo -> persistir -> gerar derivado -> provar que
o original não mudou (SC-INT-001, SC-MID-001, RF-030, RF-057/058, RF-059).
"""
from __future__ import annotations

import hashlib
import sqlite3
import subprocess
from datetime import datetime, timezone
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS fontes (
  id INTEGER PRIMARY KEY, caminho TEXT NOT NULL, duracao REAL NOT NULL, sha256 TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS intervalos (
  id INTEGER PRIMARY KEY, fonte_id INTEGER NOT NULL REFERENCES fontes(id),
  inicio REAL NOT NULL, fim REAL NOT NULL);
CREATE TABLE IF NOT EXISTS derivados (
  id INTEGER PRIMARY KEY, intervalo_id INTEGER NOT NULL REFERENCES intervalos(id),
  caminho TEXT NOT NULL, ferramenta TEXT NOT NULL, criado_em TEXT NOT NULL);
"""


class IntervaloInvalido(ValueError):
    pass


def sha256_arquivo(path: Path) -> str:
    h = hashlib.sha256()
    with Path(path).open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def medir_duracao(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", str(path)],
        check=True, capture_output=True, text=True).stdout
    return float(out.strip())


def validar_intervalo(inicio: float, fim: float, duracao: float) -> None:
    """0 <= inicio < fim <= duracao (SC-INT-001); informa o limite superior."""
    if not (0 <= inicio < fim):
        raise IntervaloInvalido("o início deve ser >= 0 e menor que o fim")
    if fim > duracao:
        raise IntervaloInvalido(f"o limite superior é {duracao:g}")


def abrir(db_path: str | Path) -> sqlite3.Connection:
    con = sqlite3.connect(str(db_path))
    con.execute("PRAGMA foreign_keys = ON")
    con.executescript(SCHEMA)
    return con


def registrar_fonte(con: sqlite3.Connection, caminho: Path) -> int:
    cur = con.execute(
        "INSERT INTO fontes (caminho, duracao, sha256) VALUES (?,?,?)",
        (str(caminho), medir_duracao(caminho), sha256_arquivo(caminho)))
    con.commit()
    return int(cur.lastrowid)


def salvar_intervalo(con: sqlite3.Connection, fonte_id: int, inicio: float, fim: float) -> int:
    duracao = con.execute("SELECT duracao FROM fontes WHERE id=?", (fonte_id,)).fetchone()[0]
    validar_intervalo(inicio, fim, duracao)
    cur = con.execute(
        "INSERT INTO intervalos (fonte_id, inicio, fim) VALUES (?,?,?)", (fonte_id, inicio, fim))
    con.commit()
    return int(cur.lastrowid)


def materializar_derivado(con: sqlite3.Connection, intervalo_id: int, destino: Path) -> int:
    """Gera arquivo distinto com FFmpeg (-c copy); o original só é lido."""
    caminho, inicio, fim = con.execute(
        "SELECT f.caminho, i.inicio, i.fim FROM intervalos i JOIN fontes f ON f.id=i.fonte_id "
        "WHERE i.id=?", (intervalo_id,)).fetchone()
    destino = Path(destino)
    if destino.resolve() == Path(caminho).resolve():
        raise ValueError("o derivado deve ser um arquivo distinto do original")
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-ss", str(inicio), "-to", str(fim),
         "-i", caminho, "-c", "copy", str(destino)], check=True)
    cur = con.execute(
        "INSERT INTO derivados (intervalo_id, caminho, ferramenta, criado_em) VALUES (?,?,?,?)",
        (intervalo_id, str(destino), "ffmpeg -c copy",
         datetime.now(timezone.utc).isoformat()))
    con.commit()
    return int(cur.lastrowid)
