#!/usr/bin/env python3
"""Coletor de RNF-001 / SC-DES-001 para o PoC B (Qt + SQLite).

Abre a fonte local, escuta a tecla M e, para cada marcação, mede em ms o tempo
entre a entrada do tratador da tecla e a confirmação visual depois de gravar no
SQLite com commit. Ao completar N marcações grava o JSON lido por
`node scripts/medir_requisitos.mjs latency --input <arquivo>`.

Limite conhecido: o início é a entrada do tratador, não o instante físico da tecla;
a medida é um limite inferior da latência percebida (igual no coletor web).
"""
from __future__ import annotations

import argparse
import json
import platform
import sqlite3
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--video", required=True, help="arquivo de vídeo local")
    ap.add_argument("--saida", required=True, help="JSON de amostras")
    ap.add_argument("--amostras", type=int, default=100)
    ap.add_argument("--banco", default=None, help="SQLite (padrão: arquivo temporário em disco)")
    ap.add_argument("--auto", action="store_true",
                    help="ensaio sintético via QTest; NÃO vale como medição de aceite")
    args = ap.parse_args()

    import PySide6
    from PySide6.QtCore import QTimer, QUrl, Qt, qVersion
    from PySide6.QtMultimedia import QAudioOutput, QMediaPlayer
    from PySide6.QtMultimediaWidgets import QVideoWidget
    from PySide6.QtTest import QTest
    from PySide6.QtWidgets import QApplication, QLabel, QMainWindow, QVBoxLayout, QWidget

    video = Path(args.video).resolve()
    if not video.is_file():
        print(f"vídeo inexistente: {video}", file=sys.stderr)
        return 2
    banco = Path(args.banco) if args.banco else Path(tempfile.mkdtemp(prefix="cepraea-poc-")) / "poc.sqlite"
    con = sqlite3.connect(str(banco))
    con.execute("CREATE TABLE IF NOT EXISTS marcadores (id INTEGER PRIMARY KEY, t REAL NOT NULL,"
                " estado TEXT NOT NULL, criado_em TEXT NOT NULL)")
    con.commit()

    amostras: list[float] = []

    class Janela(QMainWindow):
        def __init__(self) -> None:
            super().__init__()
            self.setWindowTitle("CEPRAEA PoC B — medição RNF-001 (tecla M)")
            self.player = QMediaPlayer()
            self.player.setAudioOutput(QAudioOutput())
            self.tela = QVideoWidget()
            self.player.setVideoOutput(self.tela)
            self.player.setSource(QUrl.fromLocalFile(str(video)))
            self.rotulo = QLabel(f"Pressione M — 0/{args.amostras}")
            corpo = QWidget()
            lay = QVBoxLayout(corpo)
            lay.addWidget(self.tela, 1)
            lay.addWidget(self.rotulo)
            self.setCentralWidget(corpo)
            self.resize(900, 600)

        def keyPressEvent(self, ev) -> None:  # noqa: N802
            if ev.key() == Qt.Key_M and not ev.isAutoRepeat() and len(amostras) < args.amostras:
                self.marcar()
            else:
                super().keyPressEvent(ev)

        def marcar(self) -> None:
            t0 = time.perf_counter()
            posicao = self.player.position() / 1000.0
            con.execute("INSERT INTO marcadores (t, estado, criado_em) VALUES (?,?,?)",
                        (posicao, "PENDENTE_DE_INTERVALO", datetime.now(timezone.utc).isoformat()))
            con.commit()
            n = len(amostras) + 1
            self.rotulo.setText(f"Marcador {n}/{args.amostras} em {posicao:.1f}s gravado")
            self.rotulo.repaint()
            amostras.append(round((time.perf_counter() - t0) * 1000.0, 3))
            if len(amostras) >= args.amostras:
                QTimer.singleShot(0, finalizar)

    app = QApplication(sys.argv[:1])
    janela = Janela()
    janela.show()
    janela.player.play()

    def finalizar() -> None:
        resultado = {
            "stack": "qt-sqlite",
            "modo": "AUTO_ENSAIO" if args.auto else "MANUAL",
            "valido_para_aceite": not args.auto,
            "criado_em": datetime.now(timezone.utc).isoformat(),
            "fonte": {"arquivo": video.name, "bytes": video.stat().st_size},
            "ambiente": {
                "pyside6": PySide6.__version__, "qt": qVersion(), "python": platform.python_version(),
                "sistema": platform.platform(), "processador": platform.processor(),
                "plataforma_qt": app.platformName(), "banco": str(banco),
            },
            "samples_ms": amostras,
        }
        Path(args.saida).write_text(json.dumps(resultado, ensure_ascii=False, indent=2), encoding="utf-8")
        ordenadas = sorted(amostras)
        p95 = ordenadas[max(0, -(-len(ordenadas) * 95 // 100) - 1)]
        print(f"{len(amostras)} amostras; p95={p95} ms; máx={ordenadas[-1]} ms; saída={args.saida}")
        app.quit()

    if args.auto:
        def disparar() -> None:
            for _ in range(args.amostras):
                QTest.keyClick(janela, Qt.Key_M)
        QTimer.singleShot(500, disparar)
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
