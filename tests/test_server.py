import tempfile
import time
import unittest
from pathlib import Path

from unittest.mock import patch
from server import DownloadQueueManager, build_ytdlp_command, normalize_drive_path, sanitize_filename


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

if __name__ == '__main__':
    unittest.main()
