# CLAUDE.md — Governança do Projeto CEPRAEA Análise de Vídeo

## 1. Regra de Autoridade

- **Davi Sermenho** é a única autoridade sobre regras do handebol de praia, taxonomias táticas, escopo e critérios de aceite.
- Agentes de código (Claude Code e Codex) não podem inventar regras esportivas, alterar contratos em `docs/DATA_CONTRACTS.md` ou adicionar dependências/APIs pagas sem autorização explícita.

## 2. Restrições Técnicas Inegociáveis

- **Custo Zero de APIs:** Proibido integrar chamadas a APIs pagas (OpenAI, Anthropic, Google Cloud paga, etc.).
- **Offline-First & Simplicidade:** O sistema roda no navegador localmente, sem backend pago e sem build complexo obrigatório para abrir a interface.
- **Imutabilidade do Vídeo:** Nunca modificar ou re-codificar arquivos de vídeo originais; todo recorte é apenas marcação temporal (`t_in`, `t_out`).

## 3. Escopo Atual (Parte 1 — Ingestão & Recorte de Jogo)

- Ler `[SPEC_PARTE1_INGESTÃO](/docs/SPEC_PARTE1_INGESTAO.md)` e `[DATA_CONTRACTS](/docs/DATA_CONTRACTS.md)` antes de editar qualquer arquivo em `src/`.
- Não implementar funcionalidades das Partes 2 ou 3 antes de validar a Parte 1 com Davi.
- [Epecificação Completa](/docs/SPEC_VIDEO.md)

## 4. Verificação Obrigatória

- Após qualquer alteração, rodar `node --test tests/parte1.test.mjs` no terminal e garantir 100% de aprovação antes de reportar conclusão.
