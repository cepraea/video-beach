import {
  generateUUID,
  formatSecondsToHMS,
  formatSecondsShort,
  parseHMSToSeconds,
  extractYoutubeVideoId,
  validateInterval,
  buildDownloadBatchPayload
} from './utils.js';
import { LocalArchive } from './storage.js';
import { loadYouTubeAPI } from './youtube.js';

const archive = new LocalArchive();

const state = {
  fontes: [],
  intervalos: [],
  activeFonteId: null,
  mode: 'SIMULATED', // 'LOCAL_VIDEO' | 'YOUTUBE' | 'SIMULATED'
  currentTimeSec: 0,
  durationSec: 7200,
  isPlaying: false,
  playbackRate: 1.0,
  gameStartMarkSec: 0,
  gameEndMarkSec: 600,
  ytPlayer: null,
  ytReady: false,
  pollTimer: null
};

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  const border =
    type === 'success'
      ? 'border-cepraea-lime'
      : type === 'warn'
        ? 'border-amber-400'
        : 'border-cepraea-purple';
  toast.className = `pointer-events-auto bg-cepraea-card/95 border-l-4 ${border} border border-cepraea-border px-4 py-3 rounded-xl shadow-2xl text-xs text-white transition-all`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

function updateClockUI() {
  document.getElementById('bigClockDisplay').textContent = formatSecondsToHMS(state.currentTimeSec);
  document.getElementById('bigSecondsDisplay').textContent = `${state.currentTimeSec.toFixed(1)}s`;
  document.getElementById('bigRateDisplay').textContent = `${state.playbackRate}x`;
  document.getElementById('currentTimeFormatted').textContent = formatSecondsShort(state.currentTimeSec);
  document.getElementById('durationFormatted').textContent = formatSecondsShort(state.durationSec);

  const slider = document.getElementById('timelineSlider');
  slider.max = state.durationSec || 7200;
  slider.value = state.currentTimeSec;
  document.getElementById('playPauseText').textContent = state.isPlaying ? '⏸ Pause' : '▶ Play';
}

function stopPolling() {
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

function setCurrentTime(seconds) {
  const clamped = Math.max(0, Math.min(state.durationSec || 7200, Number(seconds) || 0));
  state.currentTimeSec = Math.round(clamped * 100) / 100;

  if (state.mode === 'LOCAL_VIDEO') {
    const videoEl = document.getElementById('html5VideoPlayer');
    if (videoEl && Math.abs(videoEl.currentTime - state.currentTimeSec) > 0.12) {
      try {
        videoEl.currentTime = state.currentTimeSec;
      } catch (e) {}
    }
  } else if (state.mode === 'YOUTUBE' && state.ytPlayer && state.ytReady) {
    try {
      state.ytPlayer.seekTo(state.currentTimeSec, true);
    } catch (e) {}
  }

  updateClockUI();
}

function togglePlayPause() {
  if (state.mode === 'LOCAL_VIDEO') {
    const videoEl = document.getElementById('html5VideoPlayer');
    if (!videoEl) return;
    if (videoEl.paused) {
      videoEl.play().catch(() => {});
      state.isPlaying = true;
    } else {
      videoEl.pause();
      state.isPlaying = false;
    }
    updateClockUI();
    return;
  }

  if (state.mode === 'YOUTUBE' && state.ytPlayer && state.ytReady) {
    try {
      const ytState = state.ytPlayer.getPlayerState();
      if (ytState === 1) {
        state.ytPlayer.pauseVideo();
        state.isPlaying = false;
      } else {
        state.ytPlayer.playVideo();
        state.isPlaying = true;
      }
    } catch (e) {}
    updateClockUI();
    return;
  }

  // Fallback cronômetro simulado (ex.: offline ou sem arquivo carregado)
  if (state.isPlaying) {
    state.isPlaying = false;
    stopPolling();
  } else {
    state.isPlaying = true;
    stopPolling();
    state.pollTimer = setInterval(() => {
      if (state.currentTimeSec >= state.durationSec) {
        togglePlayPause();
        return;
      }
      setCurrentTime(state.currentTimeSec + 0.1 * state.playbackRate);
    }, 100);
  }
  updateClockUI();
}

async function mountYouTubePlayer(videoId) {
  const ytContainer = document.getElementById('youtubePlayerWrapper');
  const videoEl = document.getElementById('html5VideoPlayer');
  const overlayEl = document.getElementById('simulatedVideoOverlay');

  videoEl.pause();
  videoEl.classList.add('hidden');
  stopPolling();

  const apiLoaded = await loadYouTubeAPI();
  if (!apiLoaded || !window.YT || !window.YT.Player) {
    state.mode = 'SIMULATED';
    ytContainer.classList.add('hidden');
    overlayEl.classList.remove('hidden');
    document.getElementById('overlaySourceBadge').textContent = 'YOUTUBE (MODO CRONÔMETRO OFFLINE)';
    document.getElementById('overlaySourceDesc').textContent =
      'Player incorporado indisponível neste ambiente ou offline. Use o cronômetro de precisão ou um arquivo local .mp4.';
    showToast('YouTube API indisponível aqui; cronômetro de precisão ativado.', 'warn');
    return;
  }

  overlayEl.classList.add('hidden');
  ytContainer.classList.remove('hidden');
  state.mode = 'YOUTUBE';
  state.ytReady = false;

  if (state.ytPlayer && typeof state.ytPlayer.loadVideoById === 'function') {
    state.ytPlayer.loadVideoById(videoId);
    state.ytReady = true;
    startYouTubePoll();
    return;
  }

  const ytPlayerVars = {
    rel: 0,
    modestbranding: 1,
    playsinline: 1,
    enablejsapi: 1
  };
  if (window.location.protocol.startsWith('http') && window.location.origin && window.location.origin !== 'null') {
    ytPlayerVars.origin = window.location.origin;
  }

  state.ytPlayer = new window.YT.Player('youtubePlayerMount', {
    videoId: videoId,
    playerVars: ytPlayerVars,
    events: {
      onReady: (evt) => {
        state.ytReady = true;
        const dur = evt.target.getDuration();
        if (dur && Number.isFinite(dur)) {
          state.durationSec = Math.round(dur);
        }
        updateClockUI();
        startYouTubePoll();
      },
      onStateChange: (evt) => {
        state.isPlaying = evt.data === 1;
        updateClockUI();
      },
      onError: (evt) => {
        const code = evt && typeof evt.data !== 'undefined' ? evt.data : 'desconhecido';
        let motivo = `Código YouTube ${code}: este vídeo bloqueou reprodução incorporada.`;
        if (code === 153 || window.location.protocol === 'file:' || window.location.origin === 'null') {
          motivo = `Erro ${code} (bloqueio de origem/referrer): o YouTube exige http://localhost ou Live Server no VS Code (não roda em file:// nem dentro do iframe do Canvas).`;
        } else if (code === 101 || code === 150) {
          motivo = `Erro ${code}: o dono do canal desativou a incorporação deste vídeo fora do YouTube.`;
        } else if (code === 100) {
          motivo = `Erro 100: vídeo não encontrado, privado ou removido.`;
        }
        state.mode = 'SIMULATED';
        ytContainer.classList.add('hidden');
        overlayEl.classList.remove('hidden');
        document.getElementById('overlaySourceBadge').textContent = `YOUTUBE BLOQUEADO (ERRO ${code})`;
        document.getElementById('overlaySourceDesc').textContent = motivo;
        showToast(`YouTube bloqueou incorporação (erro ${code}).`, 'warn');
      }
    }
  });
}

function startYouTubePoll() {
  stopPolling();
  state.pollTimer = setInterval(() => {
    if (state.mode !== 'YOUTUBE' || !state.ytPlayer || !state.ytReady) return;
    try {
      const t = state.ytPlayer.getCurrentTime();
      const dur = state.ytPlayer.getDuration();
      if (Number.isFinite(dur) && dur > 0) state.durationSec = Math.round(dur);
      if (Number.isFinite(t)) {
        state.currentTimeSec = Math.round(t * 100) / 100;
        updateClockUI();
      }
    } catch (e) {}
  }, 200);
}

async function addYoutubeSource(rawUrl) {
  const url = (rawUrl || '').trim();
  const videoId = extractYoutubeVideoId(url);
  if (!videoId) {
    showToast('URL do YouTube inválida. Cole um link válido (ex.: watch?v=... ou youtu.be/...).', 'warn');
    return null;
  }

  const novaFonte = {
    id: generateUUID(),
    tipo: 'YOUTUBE_STREAM',
    identificador_origem: url,
    youtube_video_id: videoId,
    periodo_sugerido: 'JOGO_COMPLETO',
    duracao_total_segundos: 7200,
    criado_em: new Date().toISOString()
  };

  state.fontes.push(novaFonte);
  await archive.put('fontes', novaFonte);
  archive.saveFallback(state);
  await activateSource(novaFonte.id);
  showToast('Fonte YouTube adicionada e conectada ao player!', 'success');
  return novaFonte;
}

async function addLocalFileSources(fileList) {
  if (!fileList || fileList.length === 0) return [];
  const periodosPadrao = ['SET_1', 'SET_2', 'SHOOT_OUT'];
  const created = [];

  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    let blobUrl = null;
    try {
      if (file instanceof Blob) {
        blobUrl = URL.createObjectURL(file);
      }
    } catch (e) {}

    const novaFonte = {
      id: generateUUID(),
      tipo: 'LOCAL_FILE',
      identificador_origem: file.name || `video_local_${i + 1}.mp4`,
      youtube_video_id: null,
      periodo_sugerido: periodosPadrao[i] || 'JOGO_COMPLETO',
      duracao_total_segundos: 600,
      criado_em: new Date().toISOString(),
      blobUrl: blobUrl
    };
    state.fontes.push(novaFonte);
    created.push(novaFonte);
    await archive.put('fontes', novaFonte);
  }

  archive.saveFallback(state);
  if (created.length > 0) {
    await activateSource(created[0].id);
  }
  showToast(`${created.length} arquivo(s) local(is) carregado(s)!`, 'success');
  return created;
}

async function activateSource(fonteId) {
  state.activeFonteId = fonteId;
  const fonte = state.fontes.find((f) => f.id === fonteId);
  if (!fonte) return;

  const videoEl = document.getElementById('html5VideoPlayer');
  const ytContainer = document.getElementById('youtubePlayerWrapper');
  const overlayEl = document.getElementById('simulatedVideoOverlay');

  if (fonte.periodo_sugerido) {
    document.getElementById('selectIntervalPeriodo').value = fonte.periodo_sugerido;
  }

  stopPolling();
  state.isPlaying = false;

  if (fonte.tipo === 'LOCAL_FILE' && fonte.blobUrl) {
    state.mode = 'LOCAL_VIDEO';
    ytContainer.classList.add('hidden');
    overlayEl.classList.add('hidden');
    videoEl.classList.remove('hidden');
    videoEl.src = fonte.blobUrl;
    state.currentTimeSec = 0;
  } else if (fonte.tipo === 'YOUTUBE_STREAM' && fonte.youtube_video_id) {
    await mountYouTubePlayer(fonte.youtube_video_id);
  } else {
    state.mode = 'SIMULATED';
    videoEl.pause();
    videoEl.classList.add('hidden');
    ytContainer.classList.add('hidden');
    overlayEl.classList.remove('hidden');
    document.getElementById('overlaySourceBadge').textContent = `${fonte.tipo} • REABRA O ARQUIVO LOCAL`;
    document.getElementById('overlaySourceDesc').textContent =
      `Metadados salvos para "${fonte.identificador_origem}". Por segurança do navegador, selecione o arquivo do disco novamente para reproduzir o vídeo.`;
  }

  renderAll();
  updateClockUI();
}

function markGameStart(sec = state.currentTimeSec) {
  state.gameStartMarkSec = Math.round(sec * 10) / 10;
  document.getElementById('labelGameStartSec').textContent = `${state.gameStartMarkSec}s (${formatSecondsShort(state.gameStartMarkSec)})`;
  showToast(`Início do jogo marcado em ${formatSecondsShort(state.gameStartMarkSec)}`, 'info');
}

function markGameEnd(sec = state.currentTimeSec) {
  state.gameEndMarkSec = Math.round(sec * 10) / 10;
  document.getElementById('labelGameEndSec').textContent = `${state.gameEndMarkSec}s (${formatSecondsShort(state.gameEndMarkSec)})`;
  showToast(`Fim do jogo marcado em ${formatSecondsShort(state.gameEndMarkSec)}`, 'info');
}

async function saveIntervaloDeJogo() {
  if (!state.activeFonteId) {
    showToast('Carregue uma fonte de vídeo (YouTube ou arquivo local) primeiro.', 'warn');
    return null;
  }

  const check = validateInterval(state.gameStartMarkSec, state.gameEndMarkSec);
  if (!check.valid) {
    showToast(check.reason, 'warn');
    return null;
  }

  const novoIntervalo = {
    id: generateUUID(),
    fonte_id: state.activeFonteId,
    periodo: document.getElementById('selectIntervalPeriodo').value,
    tempo_inicio_segundos: Number(state.gameStartMarkSec),
    tempo_fim_segundos: Number(state.gameEndMarkSec),
    equipe_referencia: 'CEPRAEA',
    adversario: document.getElementById('inputIntervalAdversario').value.trim() || 'Adversário',
    competicao: document.getElementById('inputIntervalCompeticao').value.trim() || 'Competição Oficial',
    criado_em: new Date().toISOString()
  };

  state.intervalos.push(novoIntervalo);
  await archive.put('intervalos', novoIntervalo);
  archive.saveFallback(state);
  renderAll();
  showToast(`Intervalo salvo (${formatSecondsShort(novoIntervalo.tempo_inicio_segundos)} → ${formatSecondsShort(novoIntervalo.tempo_fim_segundos)})!`, 'success');
  return novoIntervalo;
}

async function deleteIntervalo(id) {
  state.intervalos = state.intervalos.filter((i) => i.id !== id);
  await archive.remove('intervalos', id);
  archive.saveFallback(state);
  renderAll();
  showToast('Intervalo removido.', 'info');
}

function renderAll() {
  document.getElementById('countFontes').textContent = state.fontes.length;
  document.getElementById('countIntervalos').textContent = state.intervalos.length;

  const sourcesEl = document.getElementById('sourcesListContainer');
  sourcesEl.innerHTML = '';
  if (state.fontes.length === 0) {
    sourcesEl.innerHTML =
      '<span class="text-xs text-gray-500 italic">Nenhuma mídia carregada. Cole um link do YouTube ou selecione arquivos .mp4/.mov do celular.</span>';
    document.getElementById('activeSourceLabel').textContent = 'Nenhuma fonte selecionada';
  } else {
    state.fontes.forEach((f) => {
      const active = f.id === state.activeFonteId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 border transition ${
        active
          ? 'bg-cepraea-purple text-white border-cepraea-lime shadow'
          : 'bg-cepraea-surface text-gray-300 border-cepraea-border hover:border-gray-500'
      }`;
      const label = f.identificador_origem.length > 32 ? '...' + f.identificador_origem.slice(-29) : f.identificador_origem;
      btn.innerHTML = `<span class="text-cepraea-lime font-bold">[${f.periodo_sugerido}]</span> <span>${label}</span>`;
      btn.addEventListener('click', () => activateSource(f.id));
      sourcesEl.appendChild(btn);

      if (active) {
        document.getElementById('activeSourceLabel').textContent = `${f.tipo}: ${f.identificador_origem}`;
      }
    });
  }

  const intervalosEl = document.getElementById('intervalosListContainer');
  intervalosEl.innerHTML = '';
  if (state.intervalos.length === 0) {
    intervalosEl.innerHTML =
      '<div class="p-4 text-center border border-dashed border-cepraea-border rounded-xl text-xs text-gray-400">Nenhum intervalo recortado ainda. Use os botões "Marcar Início Jogo" e "Marcar Fim Jogo" e clique em Salvar.</div>';
  } else {
    state.intervalos.forEach((inter) => {
      const dur = Math.round((inter.tempo_fim_segundos - inter.tempo_inicio_segundos) * 10) / 10;
      const card = document.createElement('div');
      card.className = 'bg-cepraea-surface border border-cepraea-border rounded-xl p-3 flex flex-wrap items-center justify-between gap-2';
      card.innerHTML = `
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-cepraea-purple/40 border border-cepraea-purple text-cepraea-lime font-mono text-[11px] font-bold">${inter.periodo}</span>
            <strong class="text-xs text-white">CEPRAEA x ${inter.adversario}</strong>
            <span class="text-[11px] text-gray-400">(${inter.competicao})</span>
          </div>
          <p class="text-xs font-mono text-gray-300 mt-1">
            ${formatSecondsShort(inter.tempo_inicio_segundos)} → ${formatSecondsShort(inter.tempo_fim_segundos)} <span class="text-cepraea-lime">(${dur}s)</span>
          </p>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" data-jump="${inter.tempo_inicio_segundos}" data-fonte="${inter.fonte_id}" class="btn-jump-int px-2.5 py-1 rounded-lg bg-cepraea-emerald/40 hover:bg-cepraea-emerald text-white text-xs font-mono">▶ Ir ao Início</button>
          <button type="button" data-del="${inter.id}" class="btn-del-int px-2.5 py-1 rounded-lg bg-red-950/70 hover:bg-red-800 text-red-200 text-xs font-mono">✕</button>
        </div>
      `;
      intervalosEl.appendChild(card);
    });

    intervalosEl.querySelectorAll('.btn-jump-int').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const fonteId = btn.getAttribute('data-fonte');
        const sec = parseFloat(btn.getAttribute('data-jump')) || 0;
        if (fonteId !== state.activeFonteId) {
          await activateSource(fonteId);
        }
        setCurrentTime(sec);
      });
    });

    intervalosEl.querySelectorAll('.btn-del-int').forEach((btn) => {
      btn.addEventListener('click', () => deleteIntervalo(btn.getAttribute('data-del')));
    });
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  await archive.init();
  const loaded = await archive.loadAll();
  state.fontes = loaded.fontes;
  state.intervalos = loaded.intervalos;
  if (state.fontes.length > 0) {
    await activateSource(state.fontes[0].id);
  } else {
    renderAll();
    updateClockUI();
  }

  document.getElementById('btnAddYoutube').addEventListener('click', () => {
    addYoutubeSource(document.getElementById('inputYoutubeUrl').value);
  });

  const fileInput = document.getElementById('inputLocalFiles');
  document.getElementById('btnTriggerLocalFile').addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });
  document.getElementById('dropZoneLocal').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => addLocalFileSources(e.target.files));

  const dropZone = document.getElementById('dropZoneLocal');
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('border-cepraea-lime');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('border-cepraea-lime'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('border-cepraea-lime');
    if (e.dataTransfer && e.dataTransfer.files) {
      addLocalFileSources(e.dataTransfer.files);
    }
  });

  const videoEl = document.getElementById('html5VideoPlayer');
  videoEl.addEventListener('loadedmetadata', () => {
    if (videoEl.duration && Number.isFinite(videoEl.duration)) {
      state.durationSec = Math.round(videoEl.duration);
      updateClockUI();
    }
  });
  videoEl.addEventListener('timeupdate', () => {
    if (state.mode === 'LOCAL_VIDEO') {
      state.currentTimeSec = Math.round(videoEl.currentTime * 100) / 100;
      updateClockUI();
    }
  });
  videoEl.addEventListener('play', () => {
    state.isPlaying = true;
    updateClockUI();
  });
  videoEl.addEventListener('pause', () => {
    state.isPlaying = false;
    updateClockUI();
  });

  document.getElementById('btnPlayPause').addEventListener('click', togglePlayPause);
  document.getElementById('btnSeekBack5').addEventListener('click', () => setCurrentTime(state.currentTimeSec - 5));
  document.getElementById('btnSeekBack1').addEventListener('click', () => setCurrentTime(state.currentTimeSec - 1));
  document.getElementById('btnSeekFwd1').addEventListener('click', () => setCurrentTime(state.currentTimeSec + 1));
  document.getElementById('btnSeekFwd5').addEventListener('click', () => setCurrentTime(state.currentTimeSec + 5));
  document.getElementById('btnFrameBack').addEventListener('click', () => setCurrentTime(state.currentTimeSec - 0.04));
  document.getElementById('btnFrameFwd').addEventListener('click', () => setCurrentTime(state.currentTimeSec + 0.04));

  document.getElementById('timelineSlider').addEventListener('input', (e) => {
    setCurrentTime(parseFloat(e.target.value));
  });

  document.getElementById('btnJumpTime').addEventListener('click', () => {
    const sec = parseHMSToSeconds(document.getElementById('inputJumpTime').value);
    setCurrentTime(sec);
  });

  document.getElementById('selectPlaybackRate').addEventListener('change', (e) => {
    state.playbackRate = parseFloat(e.target.value) || 1.0;
    if (state.mode === 'LOCAL_VIDEO') {
      videoEl.playbackRate = state.playbackRate;
    } else if (state.mode === 'YOUTUBE' && state.ytPlayer && state.ytReady) {
      try {
        state.ytPlayer.setPlaybackRate(state.playbackRate);
      } catch (err) {}
    }
    updateClockUI();
  });

  document.getElementById('btnMarkGameStart').addEventListener('click', () => markGameStart(state.currentTimeSec));
  document.getElementById('btnMarkGameEnd').addEventListener('click', () => markGameEnd(state.currentTimeSec));
  document.getElementById('btnSaveIntervaloJogo').addEventListener('click', saveIntervaloDeJogo);

  document.getElementById('btnExportJson').addEventListener('click', () => {
    const payload = {
      schema: 'CEPRAEA_PARTE1_v1.0',
      exportado_em: new Date().toISOString(),
      fontes: state.fontes.map((f) => ({ ...f, blobUrl: undefined })),
      intervalos: state.intervalos
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cepraea_parte1_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exportado!', 'success');
  });

  document.getElementById('btnImportJson').addEventListener('click', () => {
    document.getElementById('inputImportJson').click();
  });

  document.getElementById('inputImportJson').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (Array.isArray(data.fontes)) {
        for (const f of data.fontes) {
          if (!state.fontes.some((x) => x.id === f.id)) {
            state.fontes.push(f);
            await archive.put('fontes', f);
          }
        }
      }
      if (Array.isArray(data.intervalos)) {
        for (const i of data.intervalos) {
          if (!state.intervalos.some((x) => x.id === i.id)) {
            state.intervalos.push(i);
            await archive.put('intervalos', i);
          }
        }
      }
      archive.saveFallback(state);
      renderAll();
      showToast('Backup JSON importado com sucesso!', 'success');
    } catch (err) {
      showToast('Erro ao ler arquivo JSON de backup.', 'warn');
    }
  });

  document.getElementById('btnClearAll').addEventListener('click', async () => {
    state.fontes = [];
    state.intervalos = [];
    state.activeFonteId = null;
    await archive.clearAll();
    renderAll();
    showToast('Dados locais limpos.', 'warn');
  });

  // --- Motor Local (server.py) -> Google Drive G:\ ---
  const driveDirInput = document.getElementById('inputDriveDir');
  const savedDir = localStorage.getItem('cepraea_drive_dir');
  if (savedDir) driveDirInput.value = savedDir;
  driveDirInput.addEventListener('change', () => {
    localStorage.setItem('cepraea_drive_dir', driveDirInput.value.trim());
  });

  const modeSelect = document.getElementById('ytDownloadMode');
  const draftControls = document.getElementById('ytQueueDraftControls');
  const draftGames = [];

  function hasLocalBackend() {
    return (
      typeof window !== 'undefined' &&
      window.location.protocol.startsWith('http') &&
      window.location.origin !== 'null'
    );
  }

  function renderDraftQueue() {
    const el = document.getElementById('draftQueueList');
    if (draftGames.length === 0) {
      el.innerHTML = '<span class="text-[11px] text-gray-500">Nenhum trecho adicionado ainda para este link.</span>';
      return;
    }
    el.innerHTML = draftGames.map((g, idx) => `
      <div class="flex items-center justify-between bg-cepraea-surface px-2.5 py-1 rounded border border-cepraea-border">
        <span class="font-mono text-gray-200">#${idx + 1} • ${g.start_hms}-${g.end_hms} • ${g.periodo} ${g.adversario ? 'vs ' + g.adversario : ''}</span>
        <button type="button" data-remove-draft="${idx}" class="text-red-400 hover:text-red-300 text-[11px] font-semibold">Remover</button>
      </div>
    `).join('');
    el.querySelectorAll('[data-remove-draft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftGames.splice(Number(btn.getAttribute('data-remove-draft')), 1);
        renderDraftQueue();
      });
    });
  }

  modeSelect.addEventListener('change', () => {
    if (modeSelect.value === 'full') {
      draftControls.classList.add('hidden');
    } else {
      draftControls.classList.remove('hidden');
      renderDraftQueue();
    }
  });

  document.getElementById('btnAddToQueue').addEventListener('click', () => {
    const start_hms = document.getElementById('dlStartHMS').value.trim();
    const end_hms = document.getElementById('dlEndHMS').value.trim();
    const periodo = document.getElementById('dlGamePeriodo').value;
    const adversario = document.getElementById('dlGameAdv').value.trim();
    const competicao = document.getElementById('dlGameComp').value.trim();
    const check = validateInterval(parseHMSToSeconds(start_hms), parseHMSToSeconds(end_hms));
    if (!check.valid) {
      showToast(check.reason, 'warn');
      return;
    }
    draftGames.push({
      label: `${periodo}${adversario ? ' vs ' + adversario : ''} (${start_hms}-${end_hms})`,
      start_hms,
      end_hms,
      periodo,
      adversario,
      competicao
    });
    document.getElementById('dlStartHMS').value = '';
    document.getElementById('dlEndHMS').value = '';
    renderDraftQueue();
    showToast('Jogo adicionado à fila deste link!', 'success');
  });

  async function refreshLocalHealthAndQueue() {
    const badge = document.getElementById('localEngineBadge');
    if (!hasLocalBackend()) {
      badge.textContent = 'Modo Navegador/Canvas (rode python server.py no VS Code)';
      return;
    }
    try {
      const res = await fetch('/api/health');
      if (!res.ok) throw new Error('offline');
      const h = await res.json();
      if (h.ytdlp && h.ffmpeg) {
        badge.textContent = 'Motor Local Ativo • yt-dlp + ffmpeg OK';
        badge.className = 'text-[11px] font-mono px-2.5 py-1 rounded-full bg-cepraea-emerald/30 border border-cepraea-emerald text-cepraea-lime';
      } else {
        badge.textContent = `Motor Ativo (falta: ${!h.ytdlp ? 'yt-dlp ' : ''}${!h.ffmpeg ? 'ffmpeg' : ''})`;
        badge.className = 'text-[11px] font-mono px-2.5 py-1 rounded-full bg-amber-900/40 border border-amber-500 text-amber-200';
      }
      await pollDownloadQueue();
    } catch (e) {
      badge.textContent = 'Modo Estático (inicie python server.py para baixar no Drive)';
    }
  }

  async function pollDownloadQueue() {
    if (!hasLocalBackend()) return;
    try {
      const res = await fetch('/api/downloads');
      if (!res.ok) return;
      const data = await res.json();
      renderServerQueue(data.jobs || []);
    } catch (e) {}
  }

  function renderServerQueue(jobs) {
    const container = document.getElementById('downloadQueueList');
    if (!jobs || jobs.length === 0) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = jobs.map((j) => {
      const color = j.status === 'completed'
        ? 'border-cepraea-emerald text-cepraea-lime'
        : j.status === 'error'
          ? 'border-red-700 text-red-300'
          : 'border-cepraea-purple text-amber-200';
      const actionBtn = j.status === 'completed'
        ? `<button type="button" data-open-downloaded="${encodeURIComponent(j.output_file)}" data-open-label="${j.label}" class="px-2 py-0.5 rounded bg-cepraea-emerald text-white text-[11px] font-semibold">Abrir no Player</button>`
        : j.status === 'error'
          ? `<button type="button" data-retry-job="${j.id}" class="px-2 py-0.5 rounded bg-red-800 text-white text-[11px] font-semibold">Tentar novamente</button>`
          : '';
      return `
        <div class="flex flex-wrap items-center justify-between gap-2 bg-cepraea-card px-2.5 py-1.5 rounded-lg border ${color} text-xs">
          <div class="min-w-0">
            <span class="font-semibold">${j.label}</span>
            <span class="ml-2 font-mono text-[10px] uppercase">[${j.status}]</span>
            ${j.error ? `<div class="text-[10px] text-red-300 truncate max-w-md">${j.error}</div>` : ''}
          </div>
          <div class="flex items-center gap-1.5">${actionBtn}</div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-open-downloaded]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const filePath = decodeURIComponent(btn.getAttribute('data-open-downloaded'));
        const label = btn.getAttribute('data-open-label') || 'Vídeo Drive';
        const novaFonte = {
          id: generateUUID(),
          tipo: 'LOCAL_FILE',
          identificador_origem: filePath,
          youtube_video_id: null,
          periodo_sugerido: 'JOGO_COMPLETO',
          duracao_total_segundos: 0,
          blobUrl: `/api/video?path=${encodeURIComponent(filePath)}`,
          criado_em: new Date().toISOString()
        };
        state.fontes.push(novaFonte);
        await archive.put('fontes', novaFonte);
        await activateSource(novaFonte.id);
        showToast(`${label} carregado direto do Google Drive!`, 'success');
      });
    });

    container.querySelectorAll('[data-retry-job]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-retry-job');
        await fetch(`/api/downloads/${id}/retry`, { method: 'POST' });
        await pollDownloadQueue();
      });
    });
  }

  document.getElementById('btnStartDriveDownloads').addEventListener('click', async () => {
    if (!hasLocalBackend()) {
      showToast('Abra via "python server.py" no VS Code para baixar direto para o Drive.', 'warn');
      return;
    }
    const url = document.getElementById('inputYoutubeUrl').value.trim();
    const res = buildDownloadBatchPayload(url, driveDirInput.value.trim(), modeSelect.value, draftGames);
    if (!res.valid) {
      showToast(res.reason, 'warn');
      return;
    }
    try {
      const resp = await fetch('/api/downloads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(res.payload)
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'Falha ao iniciar fila.', 'warn');
        return;
      }
      draftGames.length = 0;
      renderDraftQueue();
      showToast(`${data.jobs.length} download(s) adicionado(s) à fila do Drive!`, 'success');
      await pollDownloadQueue();
    } catch (e) {
      showToast('Erro de comunicação com o motor local (server.py).', 'warn');
    }
  });

  refreshLocalHealthAndQueue();
  setInterval(pollDownloadQueue, 2000);

  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
      e.preventDefault();
      togglePlayPause();
    } else if (e.key.toLowerCase() === 'j') {
      e.preventDefault();
      setCurrentTime(state.currentTimeSec - 5);
    } else if (e.key.toLowerCase() === 'l') {
      e.preventDefault();
      setCurrentTime(state.currentTimeSec + 5);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setCurrentTime(state.currentTimeSec - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setCurrentTime(state.currentTimeSec + 1);
    } else if (e.key === '[') {
      e.preventDefault();
      markGameStart(state.currentTimeSec);
    } else if (e.key === ']') {
      e.preventDefault();
      markGameEnd(state.currentTimeSec);
    }
  });
});
