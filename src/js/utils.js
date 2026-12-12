export function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function formatSecondsToHMS(totalSec) {
  const secNum = Math.max(0, Number(totalSec) || 0);
  const hours = Math.floor(secNum / 3600);
  const minutes = Math.floor((secNum % 3600) / 60);
  const seconds = Math.floor(secNum % 60);
  const tenths = Math.floor((secNum % 1) * 10);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export function formatSecondsShort(totalSec) {
  const secNum = Math.max(0, Number(totalSec) || 0);
  const hours = Math.floor(secNum / 3600);
  const minutes = Math.floor((secNum % 3600) / 60);
  const seconds = Math.floor(secNum % 60);
  return [hours, minutes, seconds].map((v) => String(v).padStart(2, '0')).join(':');
}

export function parseHMSToSeconds(hmsStr) {
  if (hmsStr === null || hmsStr === undefined) return 0;
  const clean = String(hmsStr).trim();
  if (!clean) return 0;
  if (/^\d+(\.\d+)?$/.test(clean)) return parseFloat(clean);
  const parts = clean.split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

export function extractYoutubeVideoId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const segments = url.pathname.split('/').filter(Boolean);
      if (segments.length >= 2 && ['live', 'shorts', 'embed', 'v'].includes(segments[0])) {
        return /^[a-zA-Z0-9_-]{11}$/.test(segments[1]) ? segments[1] : null;
      }
    }
  } catch (e) {
    return null;
  }
  return null;
}

export function validateInterval(startSec, endSec) {
  const start = Number(startSec);
  const end = Number(endSec);
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return { valid: false, reason: 'Tempos inválidos.' };
  }
  if (start < 0) {
    return { valid: false, reason: 'Tempo inicial não pode ser negativo.' };
  }
  if (end <= start) {
    return { valid: false, reason: 'O fim do intervalo deve ser maior que o início.' };
  }
  return { valid: true, duration: Math.round((end - start) * 100) / 100 };
}

export function buildDownloadBatchPayload(rawUrl, outputDir, mode, draftGames) {
  const videoId = extractYoutubeVideoId(rawUrl);
  if (!videoId) {
    return { valid: false, reason: 'URL do YouTube inválida.' };
  }
  const dir = String(outputDir || '').trim() || 'G:\Meu Drive\CEPRAEA\Videos';
  if (mode === 'full') {
    return {
      valid: true,
      payload: {
        url: rawUrl.trim(),
        output_dir: dir,
        items: [
          {
            label: 'Jogo CEPRAEA (vídeo completo)',
            adversario: (draftGames && draftGames[0] && draftGames[0].adversario) || '',
            competicao: (draftGames && draftGames[0] && draftGames[0].competicao) || '',
            periodo: (draftGames && draftGames[0] && draftGames[0].periodo) || 'JOGO_COMPLETO',
            full_video: true,
            start_hms: '',
            end_hms: ''
          }
        ]
      }
    };
  }
  if (!Array.isArray(draftGames) || draftGames.length === 0) {
    return { valid: false, reason: 'Adicione pelo menos 1 jogo/intervalo à fila.' };
  }
  const items = [];
  for (let i = 0; i < draftGames.length; i++) {
    const g = draftGames[i];
    const s = parseHMSToSeconds(g.start_hms);
    const e = parseHMSToSeconds(g.end_hms);
    const check = validateInterval(s, e);
    if (!check.valid) {
      return { valid: false, reason: `Item ${i + 1}: ${check.reason}` };
    }
    items.push({
      label: g.label || `Jogo ${i + 1} (${g.start_hms}-${g.end_hms})`,
      adversario: g.adversario || '',
      competicao: g.competicao || '',
      periodo: g.periodo || 'JOGO_COMPLETO',
      full_video: false,
      start_hms: g.start_hms,
      end_hms: g.end_hms
    });
  }
  return {
    valid: true,
    payload: {
      url: rawUrl.trim(),
      output_dir: dir,
      items
    }
  };
}
