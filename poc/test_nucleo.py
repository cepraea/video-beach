"""Oráculo: literais de SC-INT-001 (1200 s; 100–1300) e SC-MID-001 (hash do original)."""
import subprocess
import tempfile
import unittest
from pathlib import Path

import nucleo


def gerar_video(destino: Path, segundos: int) -> None:
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
         f"testsrc=duration={segundos}:size=160x120:rate=10", "-pix_fmt", "yuv420p", str(destino)],
        check=True)


class TestNucleo(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)
        self.video = self.dir / "original.mp4"
        gerar_video(self.video, 10)
        self.con = nucleo.abrir(self.dir / "poc.sqlite")
        self.addCleanup(self.con.close)
        self.fonte = nucleo.registrar_fonte(self.con, self.video)

    def test_sc_int_001_rejeita_alem_da_duracao_e_informa_limite(self):
        # SC-INT-001 usa duração 1200; aqui o limite literal é calculado da fonte (10 s).
        with self.assertRaisesRegex(nucleo.IntervaloInvalido, "limite superior é 10"):
            nucleo.salvar_intervalo(self.con, self.fonte, 1, 13)
        with self.assertRaisesRegex(nucleo.IntervaloInvalido, "limite superior é 1200"):
            nucleo.validar_intervalo(100, 1300, 1200)

    def test_intervalo_invalido_nao_persiste(self):
        for ini, fim in [(-1, 5), (5, 5), (6, 5)]:
            with self.assertRaises(nucleo.IntervaloInvalido):
                nucleo.salvar_intervalo(self.con, self.fonte, ini, fim)
        self.assertEqual(self.con.execute("SELECT COUNT(*) FROM intervalos").fetchone()[0], 0)

    def test_limite_exato_e_aceito(self):
        self.assertGreater(nucleo.salvar_intervalo(self.con, self.fonte, 0, 10), 0)

    def test_sc_mid_001_original_inalterado_e_derivado_distinto(self):
        antes = nucleo.sha256_arquivo(self.video)
        iid = nucleo.salvar_intervalo(self.con, self.fonte, 2, 6)
        saida = self.dir / "derivado.mp4"
        did = nucleo.materializar_derivado(self.con, iid, saida)
        self.assertTrue(saida.is_file())
        self.assertNotEqual(saida.resolve(), self.video.resolve())
        self.assertEqual(nucleo.sha256_arquivo(self.video), antes)
        ferramenta, criado = self.con.execute(
            "SELECT ferramenta, criado_em FROM derivados WHERE id=?", (did,)).fetchone()
        self.assertTrue(ferramenta and criado)
        self.assertLess(nucleo.medir_duracao(saida), nucleo.medir_duracao(self.video))

    def test_derivado_sobre_o_original_e_recusado(self):
        iid = nucleo.salvar_intervalo(self.con, self.fonte, 1, 3)
        with self.assertRaises(ValueError):
            nucleo.materializar_derivado(self.con, iid, self.video)
        self.assertEqual(nucleo.sha256_arquivo(self.video), self.con.execute(
            "SELECT sha256 FROM fontes WHERE id=?", (self.fonte,)).fetchone()[0])


if __name__ == "__main__":
    unittest.main()
