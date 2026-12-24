import http.client
import tempfile
import threading
import time
import unittest
import urllib.parse
from pathlib import Path

from unittest.mock import patch
from server import (
    CepraeaHandler,
    DownloadQueueManager,
    ThreadingTCPServer,
    build_ytdlp_command,
    normalize_drive_path,
    sanitize_filename,
)


class TestServerQueue(unittest.TestCase):
    def test_sanitize_filename_removes_invalid_chars(self):
        self.assertEqual(
            sanitize_filename('CEPRAEA vs Niterói: Set 1/2?'),
            'CEPRAEA_vs_Niterói_Set_1_2',
        )

    def test_build_ytdlp_command_full_vs_section(self):
        full_cmd = build_ytdlp_command(
            'https://www.youtube.com/live/-DtTuQnAEi8',
            'G:\\Meu Drive\\CEPRAEA\\Videos\\jogo.mp4',
            full_video=True,
        )
        self.assertNotIn('--download-sections', full_cmd)
        self.assertIn('--no-playlist', full_cmd)

        part_cmd = build_ytdlp_command(
            'https://www.youtube.com/live/-DtTuQnAEi8',
            'G:\\Meu Drive\\CEPRAEA\\Videos\\jogo1.mp4',
            start_hms='00:42:10',
            end_hms='01:15:30',
            full_video=False,
        )
        self.assertIn('--download-sections', part_cmd)
        self.assertIn('*00:42:10-01:15:30', part_cmd)
        self.assertIn('--force-keyframes-at-cuts', part_cmd)

    def test_enqueue_multiple_games_from_single_link_completes_all(self):
        executed = []

        def fake_runner(job):
            executed.append(job['label'])
            return True, None

        qm = DownloadQueueManager(runner=fake_runner)
        with tempfile.TemporaryDirectory() as tmp:
            jobs = qm.enqueue_batch(
                'https://www.youtube.com/live/-DtTuQnAEi8',
                tmp,
                [
                    {
                        'label': 'Jogo 1 CEPRAEA',
                        'adversario': 'Niterói',
                        'periodo': 'JOGO_COMPLETO',
                        'start_hms': '00:15:00',
                        'end_hms': '00:55:00',
                        'full_video': False,
                    },
                    {
                        'label': 'Jogo 2 CEPRAEA',
                        'adversario': 'Idelbras',
                        'periodo': 'JOGO_COMPLETO',
                        'start_hms': '02:10:00',
                        'end_hms': '02:50:00',
                        'full_video': False,
                    },
                ],
            )
            self.assertEqual(len(jobs), 2)
            for _ in range(40):
                current = qm.list_jobs()
                if all(j['status'] == 'completed' for j in current):
                    break
                time.sleep(0.05)

            final_jobs = qm.list_jobs()
            self.assertEqual([j['status'] for j in final_jobs], ['completed', 'completed'])
            self.assertEqual(executed, ['Jogo 1 CEPRAEA', 'Jogo 2 CEPRAEA'])


    def test_normalize_drive_path_in_wsl(self):
        with patch('server.is_wsl', return_value=True):
            self.assertEqual(
                normalize_drive_path(r'G:\Meu Drive\CEPRAEA\Videos'),
                '/mnt/g/Meu Drive/CEPRAEA/Videos',
            )

class TestVideoAllowlist(unittest.TestCase):
    """S01–S04 (ACT-1.1.1, GAP-G4, EV-04): /api/video só serve arquivo autorizado.

    Raiz permitida = server.DEFAULT_DRIVE_DIR (lida a cada requisição).
    Cada teste usa diretórios temporários; nenhum arquivo do sistema é lido.
    """

    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        base = Path(self._tmp.name)
        self.root = base / 'permitido'
        self.root.mkdir()
        self.outside = base / 'fora-da-allowlist.txt'
        self.outside.write_text('CEPRAEA_SENTINEL', encoding='utf-8')
        self.valid = self.root / 'jogo.mp4'
        self.valid.write_bytes(b'x' * 100)
        patcher = patch('server.DEFAULT_DRIVE_DIR', str(self.root))
        patcher.start()
        self.addCleanup(patcher.stop)
        self.httpd = ThreadingTCPServer(('127.0.0.1', 0), CepraeaHandler)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self._shutdown)

    def _shutdown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        self._tmp.cleanup()

    def _get(self, path):
        conn = http.client.HTTPConnection('127.0.0.1', self.httpd.server_address[1], timeout=3)
        try:
            conn.request('GET', '/api/video?path=' + urllib.parse.quote(str(path)))
            resp = conn.getresponse()
            return resp.status, resp.read()
        finally:
            conn.close()

    def test_s01_rejects_file_outside_allowlist(self):
        status, body = self._get(self.outside)
        self.assertIn(status, (403, 404))
        self.assertNotIn(b'CEPRAEA_SENTINEL', body)

    def test_s02_rejects_parent_traversal(self):
        traversal = str(self.root) + '/../' + self.outside.name
        status, body = self._get(traversal)
        self.assertIn(status, (403, 404))
        self.assertNotIn(b'CEPRAEA_SENTINEL', body)

    def test_s03_rejects_symlink_escaping_root(self):
        link = self.root / 'atalho.mp4'
        try:
            link.symlink_to(self.outside)
        except OSError as exc:
            self.skipTest(f'symlink indisponível: {exc}')
        status, body = self._get(link)
        self.assertIn(status, (403, 404))
        self.assertNotIn(b'CEPRAEA_SENTINEL', body)

    def test_s04_control_serves_allowed_file(self):
        status, body = self._get(self.valid)
        self.assertEqual(status, 200)
        self.assertEqual(len(body), 100)


if __name__ == '__main__':
    unittest.main()
