# Especificação — Parte 1: Ingestão de Mídia e Recorte de Intervalo de Jogo

Alinhado à especificação `v1.0.0` (ISO/IEC/IEEE 29148:2018).

## Escopo da Parte 1

1. **Ingestão de Fontes (`VideoSource`):**
   - **Arquivo Local (`LOCAL_FILE`):** Seleção ou arrastar/soltar de 1 ou mais vídeos (`.mp4`, `.mov`, `.webm`) gravados por celular (ex.: 1º Set, 2º Set, Shoot-out), reproduzidos localmente via `<video>` HTML5 sem upload para nuvem.
   - **YouTube (`YOUTUBE_STREAM`):** Extração determinística do `video_id` de URLs (`watch?v=`, `youtu.be/`, `live/`, `shorts/`) e reprodução real via YouTube IFrame Player API com leitura sincronizada de tempo.
2. **Player Unificado e Navegação Precisa:**
   - Controles de Play/Pause (`Espaço`/`K`), salto rápido (`-5s` `J`, `-1s` `←`, `+1s` `→`, `+5s` `L`), avanço/recuo de 1 frame (`0.04s`), velocidade (`0.25x` a `2.0x`) e salto direto por `HH:MM:SS`.
3. **Recorte de Intervalo de Jogo (`MatchSourceInterval`):**
   - Marcar Início (`[`) e Fim (`]`) do jogo/set dentro de um vídeo longo.
   - Associar o período (`SET_1`, `SET_2`, `GOLDEN_GOAL`, `SHOOT_OUT`, `JOGO_COMPLETO`), adversário e competição.
4. **Persistência e Backup Local:**
   - Gravação automática em `IndexedDB` local e botões de Exportar/Importar `.json`.

```bash
davis@Serrmenho:~/video-beach$ which ffmpeg yt-dlp
/usr/bin/ffmpeg
/home/davis/.local/bin/yt-dlp
```
