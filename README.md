# CEPRAEA — Análise de Vídeo (Parte 1: Player Real & Recorte de Jogo)

Projeto estruturado para abertura direta no **VS Code** e evolução por partes com **Claude Code** e **Codex**.

## Estrutura da Pasta
- `CLAUDE.md` / `AGENTS.md`: Regras de contenção para os agentes no VS Code.
- `docs/`: Especificação da Parte 1 e contratos de dados JSON.
- `src/`: Aplicação web local (`index.html`, `styles.css` e módulos JS em `src/js/`).
- `tests/`: Testes determinísticos executáveis via Node.js (`node --test`).

## Como Abrir e Usar no VS Code (WSL:Ubuntu -> Google Drive G:\)
1. Descompacte esta pasta e abra no **VS Code (WSL: Ubuntu)** (*File > Open Folder...*).
2. No terminal do VS Code (`Ctrl + '`), confira o que já está instalado:
   ```bash
   which ffmpeg yt-dlp
   ```
   Se faltar algum deles no Ubuntu/WSL, instale uma única vez:
   ```bash
   sudo apt update && sudo apt install -y ffmpeg yt-dlp
   ```
   *(Se o `yt-dlp` do `apt` estiver desatualizado para algum link novo do YouTube, atualize com `pipx install yt-dlp` ou `python3 -m pip install -U yt-dlp`.)*
3. Inicie o **Motor Local** no terminal do VS Code:
   ```bash
   python3 server.py
   ```
   - No WSL, o sistema abre automaticamente no **Google Chrome normal do Windows** em `http://127.0.0.1:8765/`.
   - Caminhos como `G:\Meu Drive\CEPRAEA\Videos` são convertidos automaticamente para `/mnt/g/Meu Drive/CEPRAEA/Videos`.
4. Para rodar todos os testes automatizados:
   ```bash
   node --test tests/parte1.test.mjs
   python3 -m unittest tests/test_server.py -v
   ```
