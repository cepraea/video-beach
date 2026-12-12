import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractYoutubeVideoId,
  parseHMSToSeconds,
  formatSecondsShort,
  validateInterval,
  buildDownloadBatchPayload
} from '../src/js/utils.js';

test('Extrai ID do YouTube para links watch, youtu.be, live e shorts', () => {
  assert.equal(extractYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYoutubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=120'), 'dQw4w9WgXcQ');
  assert.equal(extractYoutubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ?feature=share'), 'dQw4w9WgXcQ');
  assert.equal(extractYoutubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYoutubeVideoId('https://example.com/video.mp4'), null);
});

test('Converte HH:MM:SS para segundos e formata de volta corretamente', () => {
  assert.equal(parseHMSToSeconds('00:42:15'), 2535);
  assert.equal(parseHMSToSeconds('01:18:30'), 4710);
  assert.equal(formatSecondsShort(2535), '00:42:15');
  assert.equal(formatSecondsShort(4710), '01:18:30');
});

test('Valida intervalo de jogo garantindo tempo final maior que inicial', () => {
  const ok = validateInterval(2535, 4710);
  assert.equal(ok.valid, true);
  assert.equal(ok.duration, 2175);

  const inv = validateInterval(500, 400);
  assert.equal(inv.valid, false);
});

test('Monta fila multi-jogos a partir de um único link do YouTube', () => {
  const res = buildDownloadBatchPayload(
    'https://www.youtube.com/live/-DtTuQnAEi8?is=123',
    'G:\Meu Drive\CEPRAEA\Videos',
    'multi',
    [
      { adversario: 'Niterói', periodo: 'JOGO_COMPLETO', start_hms: '00:15:00', end_hms: '00:55:00' },
      { adversario: 'Idelbras', periodo: 'JOGO_COMPLETO', start_hms: '02:10:00', end_hms: '02:50:00' }
    ]
  );
  assert.equal(res.valid, true);
  assert.equal(res.payload.items.length, 2);
  assert.equal(res.payload.items[0].full_video, false);
});
