"""ACT-0.9.4: o coletor Qt gera amostras no contrato de scripts/medir_requisitos.mjs.

Ensaio sintético (QTest, offscreen): valida o encanamento (100 amostras, formato,
compatibilidade com `medir_requisitos.mjs latency`). NÃO vale como medição de aceite.
Requer PySide6; sem ele o teste é pulado.
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

try:
    import PySide6  # noqa: F401
    TEM_QT = True
except ImportError:
    TEM_QT = False

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]


@unittest.skipUnless(TEM_QT, "PySide6 ausente")
class TestColetorQt(unittest.TestCase):
    def test_ensaio_sintetico_gera_100_amostras_compativeis(self):
        with tempfile.TemporaryDirectory() as tmp:
            video = Path(tmp) / "amostra.mp4"
            subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
                 "testsrc=duration=2:size=160x120:rate=10", "-pix_fmt", "yuv420p", str(video)],
                check=True)
            saida = Path(tmp) / "amostras.json"
            env = dict(os.environ, QT_QPA_PLATFORM="offscreen", PYTHONDONTWRITEBYTECODE="1")
            subprocess.run(
                [sys.executable, str(AQUI / "qt_medicao.py"), "--video", str(video),
                 "--saida", str(saida), "--auto"],
                check=True, env=env, timeout=120)
            dados = json.loads(saida.read_text(encoding="utf-8"))
            self.assertEqual(len(dados["samples_ms"]), 100)
            self.assertTrue(all(isinstance(v, (int, float)) and v >= 0 for v in dados["samples_ms"]))
            self.assertEqual(dados["modo"], "AUTO_ENSAIO")
            self.assertFalse(dados["valido_para_aceite"])
            self.assertIn("pyside6", dados["ambiente"])
            resultado = subprocess.run(
                ["node", str(RAIZ / "scripts/medir_requisitos.mjs"), "latency", "--input", str(saida)],
                capture_output=True, text=True)
            relatorio = json.loads(resultado.stdout)
            self.assertEqual(relatorio["count"], 100)


if __name__ == "__main__":
    unittest.main()
