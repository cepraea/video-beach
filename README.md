# CEPRAEA — Análise de Vídeo (Parte 1: Player Real & Recorte de Jogo)

Projeto estruturado para abertura direta no **VS Code** e evolução por partes com **Claude Code** e **Codex**.

## Estrutura da Pasta
- `CLAUDE.md` / `AGENTS.md`: Regras de contenção para os agentes no VS Code.
- `docs/`: Especificação da Parte 1 e contratos de dados JSON.
- `src/`: Aplicação web local (`index.html`, `styles.css` e módulos JS em `src/js/`).
- `tests/`: Testes determinísticos executáveis via Node.js (`node --test`).

## Como Abrir e Usar no VS Code (Motor Local -> Google Drive G:\)
1. Descompacte esta pasta e abra no **VS Code** (*File > Open Folder...*).
2. Para baixar vídeos do YouTube direto para o Google Drive (1 jogo ou vários jogos de uma mesma live), instale uma única vez no Windows:
   ```powershell
   winget install yt-dlp ffmpeg
   ```
3. Inicie o **Motor Local** no terminal integrado do VS Code (`Ctrl + '`):
   ```bash
   python server.py
   ```
   O navegador abrirá automaticamente em `http://127.0.0.1:8765/` com suporte a fila de downloads salvando em `G:\Meu Drive\CEPRAEA\Videos` e streaming local dos arquivos do Drive.
4. Para rodar todos os testes automatizados:
   ```bash
   node --test tests/parte1.test.mjs
   python -m unittest tests/test_server.py -v
   ```
# video-beach
