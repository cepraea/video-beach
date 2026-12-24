---
id_documento: "PLAN-001"
titulo: "Planejamento operacional v2 — Sistema de Análise Audiovisual (CEPRAEA)"
tipo: "Plano operacional"
versao: "1.3.0"
estado: "APROVADO"
responsavel: "Davi Sermenho"
criado_em: "2026-12-22"
atualizado_em: "2026-12-24"
escopo: "Fases 0–6: rastreabilidade, endurecimento e UAT da Parte 1; sistema futuro condicionado ao gate F2."
objetivo: "Executar, verificar e validar o sistema de análise de vídeo com cada ação rastreável: norma → evidência → teste → commit."
descricao: "Decompõe SPEC_VIDEO em tarefas atômicas com escopo, contexto, critérios de aceitação, verificação e validação, sem alterar contratos nem antecipar as Partes 2 e 3."
relacoes:
  depende_de:
    - "CLAUDE.md — governança: autoridade de Davi, restrições técnicas e comando de verificação obrigatório"
    - "docs/SPEC_PARTE1_INGESTAO.md — escopo vigente da Parte 1 (itens do UAT e do endurecimento)"
    - "docs/DATA_CONTRACTS.md — contratos VideoSource/MatchSourceInterval usados como oráculo"
    - "docs/SPEC_VIDEO.md — requisitos RF/RNF, cenários SC-* e matriz §4.2 que originam as tarefas"
  obedece:
    - "CLAUDE.md — sem Partes 2/3 antes do UAT, sem alterar contratos nem dependências sem autorização"
    - "docs/SPEC_PARTE1_INGESTAO.md — prevalece sobre SPEC_VIDEO até migração aprovada"
    - "docs/DATA_CONTRACTS.md — nenhuma tarefa o altera sem aprovação (ACT-2.5)"
  exemplifica:
    - "docs/SPEC_VIDEO.md — concretiza os cenários SC-* e a matriz §4.2 em tarefas executáveis"
  orienta:
    - "src/js/utils.js, src/js/app.js, src/js/storage.js, src/index.html — alvos do endurecimento (Fase 1)"
    - "server.py — alvo de ACT-1.1 a 1.3 e ACT-2.2"
    - "tests/parte1.test.mjs, tests/test_server.py — suítes estendidas red→green"
    - "README.md — comandos de teste e abertura a manter coerentes"
  modifica:
    - "package.json — script test unificado (ACT-0.5)"
    - "src/js/utils.js, src/js/app.js, src/js/storage.js, src/index.html, server.py — correções G1–G12"
    - "tests/parte1.test.mjs — corrige o literal do Drive (ACT-1.5)"
  altera:
    - "CLAUDE.md — só com aprovação de Davi (ACT-0.6)"
    - "AGENTS.md — só com aprovação de Davi (ACT-0.6)"
    - "docs/DATA_CONTRACTS.md — somente se Davi aprovar o diff de ACT-2.5"
  cria:
    - "docs/RASTREABILIDADE.json, docs/RASTREABILIDADE.md, docs/CATALOGO_PENDENCIAS.md, docs/UAT_PARTE1.md"
    - "docs/EVIDENCIAS/ — REGISTRO.md, ADRs e logs red/green por ação"
    - "scripts/ — verificadores do plano/projeto/rastreabilidade, execução com evidência, baseline, sondas, UAT, Gherkin e métricas"
    - "src/js/render.js, src/tailwind.css, tests/{storage,offline}.test.mjs, tests/helpers/fake-idb.mjs (a cobertura do verificador de rastreabilidade já está em tests/scripts.test.mjs)"
---

# [PLAN-001] Planejamento operacional v2 — Sistema de Análise Audiovisual (CEPRAEA)

## 0. Contexto e regras de precedência

- [docs/SPEC_VIDEO.md](/docs/SPEC_VIDEO.md) (SPEC-ANMS-001 v1.1.0) descreve o sistema futuro.
- [SPEC_PARTE1_INGESTAO.md](/docs/SPEC_PARTE1_INGESTAO.md) + [DATA_CONTRACTS.md](/docs/DATA_CONTRACTS.md) governam a Parte 1 já implementada e prevalecem até migração aprovada.
- [CLAUDE.md](/CLAUDE.md) exige:
  - (a) não iniciar Partes 2/3 antes de Davi validar a Parte 1 ([§3](/CLAUDE.md));
  - (b) não alterar `docs/DATA_CONTRACTS.md` nem adicionar dependências sem autorização ([§1](/CLAUDE.md));
  - (c) `node --test tests/parte1.test.mjs` a 100% após qualquer alteração ([§4](/CLAUDE.md)).

Estrutura: **Fase 0** (rastreabilidade, automação, baseline e governança) → **Fase 1** (endurecer a Parte 1) → **Fase 2** (UAT da Parte 1 com Davi) → **Fases 3–6** (sistema futuro, só após o gate F2). A observação original de EV-20 ocorreu antes do commit `1090956`; o estado corrente deve ser sempre coletado por `scripts/coletar_baseline.mjs`, sem fixar um `HEAD` histórico como oráculo futuro.

## 1. Método: como o plano é auditável

### 1.1 Cadeia de rastreabilidade (cada elo tem ID e é verificável por máquina)

```text
Fonte normativa (REQ/RES/OBJ/Parte1§)    ─┐
Evidência observada (EV-nn, reproduzível) ├─► GAP-Gn ─► ACT-f.n ─► TST-xnn ─► função sob teste (arquivo:linha) ─► artefato de evidência ─► commit
Decisão de Davi (DEC-nn)                 ─┘   ▲ registrado em docs/EVIDENCIAS/REGISTRO.md
```

- **Ida (por quê → o quê):** REQ/EV/DEC → GAP → ACT → TST → função → evidência (matriz §4).
- **Volta (o quê → por quê):** commit (`ACT-1.6.2 | GAP-G1 | TST-U07 | …`) → entrada no `REGISTRO.md` → ACT → GAP/EV/REQ (matriz reversa §5).
- **Fonte canônica:** `docs/RASTREABILIDADE.json` contém relações e modos de execução; `docs/RASTREABILIDADE.md` é gerado por script e não é editado manualmente.
- **Impedimento de órfãos (ACT-0.3):** `scripts/verificar_rastreabilidade.mjs` falha se: ACT automática sem script; script sem necessidade/ACT; função rastreada ausente; teste ou evidência desconhecidos; GAP sem ACT/evidência. O verificador roda em `npm test`; **nenhuma ação de código começa antes de ele estar verde** (gate F0).

### 1.2 Ficha-padrão de tarefa atômica (todos os campos são obrigatórios)

**Tarefa atômica = 1 resultado verificável = 1 commit** (`ACT-x.y.n | GAP-Gx | TST-xnn — resumo`).

| Campo | Conteúdo exigido |
| :---: | --- |
| **Escopo** | O que muda, o que NÃO muda, arquivos, dependências |
| **Contexto** | Por quê: IDs de GAP/EV/REQ/DEC; dependências e restrições do CLAUDE.md |
| **CA** | Critérios de aceitação: condições observáveis e binárias |
| **V** | Verificação objetiva: comando, função sob teste, oráculo (entrada → saída esperada) |
| **Val** | Validação: quem confirma que atende à necessidade (Davi/UAT) ou “n/a” justificado |

### 1.3 Regras de interpretação de testes (valem para todo TST)

1. **Sensibilidade (red antes de green):** o teste é executado *antes* da correção e DEVE falhar pelo motivo descrito (log em `docs/EVIDENCIAS/<ACT>/red.log`). Se passar antes da correção, o teste é inválido (não detecta o defeito) e a ação não avança.
2. **Suficiência (green):** após a correção, o mesmo teste passa (`green.log` + `green.json`) e a suíte completa continua 100%.
3. **Controle de sensibilidade:** o `red.log` registra revisão, comando, código de saída e hashes. Não se reverte código na árvore de trabalho; a falha anterior vinculada ao hash é a evidência de que o teste detectava o defeito.
4. **Leitura do resultado:** FALHA = comportamento atual diverge do oráculo (cita-se a asserção); PASSA = oráculo satisfeito *naquele conjunto de entradas*; não prova ausência de outros defeitos — por isso cada TST lista os casos-limite.

### 1.4 Definição de DONE (global)

O perfil de evidência depende da natureza da ação: **código/script** exige red, green, suíte e manifesto; **documento** exige verificação estrutural e revisão; **decisão/UAT** exige registro e aprovação humana; **medição** exige dados brutos, algoritmo, resultado e hashes. Em todos os perfis: (1) CA atendidos; (2) commit com ACT/GAP/TST quando aplicável; (3) registro de evidência; (4) rastreabilidade verde; (5) Val registrada quando exigida.

### 1.5 Operacionalização por scripts

Requisitos locais: **REQ-AUT-001** (toda ação classificada), **REQ-AUT-002** (execução repetitiva por script sem dependência paga), **REQ-AUT-003** (script/função com justificativa, teste e evidência bidirecional) e **REQ-AUT-004** (nenhum script aprova decisões humanas ou escreve fora dos destinos declarados).

Modos, resolvidos deterministicamente por `docs/RASTREABILIDADE.json`:

- **AUTOMATICA:** o script executa e verifica integralmente.
- **ASSISTIDA:** humano/agente produz a mudança; script verifica e registra. É o modo padrão.
- **HUMANA:** decisão, UAT, assinatura ou julgamento visual que não pode ser delegado ao script.
- **CONDICIONAL:** bloqueada por decisão, contrato ou stack ainda não aprovada.

Todos os IDs explícitos das Fases 0–3 e as ações das Fases 4–6, expandidas como `.a/.b/.c/.d`, são classificados por `node scripts/verificar_plano.mjs`. Nas Fases 4–6: `.a` e `.b` são ASSISTIDAS, `.c` é AUTOMATICA e `.d` é HUMANA, salvo bloqueio condicional explícito.

| Finalidade | Comando | Resultado e efeito |
| --- | --- | --- |
| Verificar plano | `node scripts/verificar_plano.mjs` | exit 0; somente leitura |
| Gerar/verificar visão da rastreabilidade | `node scripts/gerar_rastreabilidade.mjs --write` / `--check` | escreve somente `docs/RASTREABILIDADE.md` com `--write` |
| Verificar ida/volta | `node scripts/verificar_rastreabilidade.mjs` | exit 0; somente leitura |
| Executar com evidência | `node scripts/executar_com_evidencia.mjs --act ACT-x.y.z --stage red\|green\|verify --expect success\|failure --write -- comando args...` | grava somente em `docs/EVIDENCIAS/ACT-x.y.z/` |
| Coletar baseline | `node scripts/coletar_baseline.mjs --write` | snapshot atual, sem exigir HEAD fixo |
| Reproduzir EV | `node scripts/reproduzir_evidencias.mjs --ev EV-04 --stage before\|after --act ACT-x.y.z --write` | sonda segura; EV-04 usa sentinela temporária |
| Verificar projeto | `node scripts/verificar_projeto.mjs` ou `npm test` | executa primeiro o comando obrigatório da Parte 1 |
| Validar estrutura do UAT | `node scripts/validar_uat.mjs --file docs/UAT_PARTE1.md` | não autentica nem concede aceite |
| Sincronizar Gherkin | `node scripts/sincronizar_gherkin.mjs --check\|--write` | criação condicionada à Fase 3; fonte = SPEC §4.1 |
| Medir requisitos | `node scripts/medir_requisitos.mjs latency\|storage\|integrity ...` | JSON objetivo com limites e hashes |

`scripts/gerar_css.mjs` permanece bloqueado por DEC-04; `scripts/migrar_parte1_v2.mjs`, pela aprovação do contrato V2. Não criar stubs que antecipem essas decisões.

## 2. Evidências coletadas (necessidade das ações)

Cada EV pode ser reproduzido na raiz do repositório.

| EV | Comando reprodutor | Resultado observado | Conclusão e ação sustentada |
| :---: | --- | --- | --- |
| EV-01 | `node --test tests/parte1.test.mjs` ; `python3 -m unittest tests/test_server.py -v` | ambos exit 0; no Node 24 o primeiro comando reporta o arquivo isolado como 1 subteste, embora o arquivo contenha 4 casos | Baseline verde → ACT-0.1; avaliar sucesso por exit code, sem fixar texto de contagem |
| EV-02 | `node -e "import('./src/js/utils.js').then(u=>console.log(u.validateInterval(100,1300)))"` | `{"valid":true,"duration":1200}` (aceita fim > duração) | SC-INT-001 exige rejeição quando duração = 1200 → GAP-G1 → ACT-1.6 |
| EV-03 | `grep -n "7200\|duracao_total_segundos" src/js/app.js` | `app.js:21,58,71` usam 7200; `:249` grava 7200 (YouTube), `:281` grava 600 (local), `:768` grava 0 | Duração fictícia é persistida e usada para limitar seek → GAP-G1 → ACT-1.7 |
| EV-04 | servidor in-process + `GET /api/video?path=<sentinela-temporária-fora-da-allowlist>` | HTTP 200 e conteúdo sentinela exposto | Leitura arbitrária de arquivo local demonstrada sem acessar arquivo sensível → GAP-G4 → ACT-1.1 |
| EV-05 | mesmo servidor, `Range: bytes=abc-` | `ValueError: invalid literal for int()` em `server.py:378`; conexão encerrada sem resposta | Erro não tratado → GAP-G4 → ACT-1.2 |
| EV-06 | `Range: bytes=500-600` em arquivo de 100 B | HTTP 206, corpo vazio (length = −400 calculado em `:383`) | Range inválido deveria ser 416 → ACT-1.2 |
| EV-07 | `POST /api/downloads` com corpo `{nao-json` | `JSONDecodeError` em `server.py:286`; conexão encerrada | Deveria ser 400 → ACT-1.3 |
| EV-08 | `buildDownloadBatchPayload(url,'', 'full', [])` | `output_dir = "G:Meu DriveCEPRAEAVideos"` (barras de escape perdidas, `utils.js:83`; mesmo literal em `parte1.test.mjs:38`) | Caminho padrão inválido; teste atual não percebe porque não afirma `output_dir` → GAP-G6 → ACT-1.5 |
| EV-09 | `grep -n "cdn\." src/index.html` | `index.html:7` carrega `https://cdn.tailwindcss.com/3.4.17`; `youtube.js:15` carrega `iframe_api` (esperado: YouTube é online) | UI depende de rede → RES-02 / CLAUDE.md §2 → GAP-G3 → ACT-1.12 |
| EV-10 | `grep -n innerHTML src/js/app.js` ; `grep -n escape src/js/*.js` | 10 usos de `innerHTML`; `:411,431,648,735` interpolam `adversario/competicao/label/error/periodo_sugerido`; nenhuma função de escape existe | Texto digitado/importado é interpretado como HTML → GAP-G5 → ACT-1.4 |
| EV-11 | leitura `storage.js:58-60`, `app.js:314-332` | `put()` remove `blobUrl`; só `identificador_origem` (nome) é salvo; sem tamanho/mtime/hash; ao recarregar cai no ramo `SIMULATED` | Impossível detectar fonte divergente (RF-045) → GAP-G2 → ACT-1.9/1.10 |
| EV-12 | leitura `app.js:562, 583-611`; `grep CEPRAEA_PARTE1 -r docs` | schema `CEPRAEA_PARTE1_v1.0` só existe no código; import faz `push` sem validar tipo/enum/UUID/FK | Contrato do backup não documentado; dados inválidos entram no estado → GAP-G8 → ACT-1.8 |
| EV-13 | `grep -i "yt-dlp\|download\|drive" docs/SPEC_PARTE1_INGESTAO.md CLAUDE.md` | nenhuma ocorrência; `server.py` (420 linhas) e `app.js:622-820` implementam fila de download | Funcionalidade fora da SPEC da Parte 1; só decisão de Davi resolve → GAP-G7 → ACT-2.1 |
| EV-14 | `grep -n "state.mode\|saveIntervaloDeJogo" src/js/app.js` | `mode` inicia `'SIMULATED'` (`:19`); `saveIntervaloDeJogo` (`:350`) só exige `activeFonteId` | Pode salvar intervalo a partir de relógio fictício → GAP-G9 → ACT-1.11 |
| EV-15 | `grep -n SPEC_VIDEO CLAUDE.md AGENTS.md README.md` | `CLAUDE.md:18` linka (texto “Epecificação Completa”, sem regra de precedência); `AGENTS.md` e `README.md`: 0 | Governança incompleta → GAP-G10 → ACT-0.6 |
| EV-16 | `git ls-files \| grep -c "\.feature$"` ; `git ls-files \| grep -c pycache` | 0 e 0 | Aceite Gherkin não executável (GAP-G11 → ACT-3.6); `__pycache__` não é rastreado (nada a remover) |
| EV-17 | leitura SPEC_VIDEO §4.2 | 15 linhas de matriz: 8 “Não implementado”, 2 “Não medido”, 1 “Restrição vigente; teste de hash pendente”, 4 “Parcial” | Define quais REQ entram em cada fase → matriz §4 |
| EV-18 | `grep -n "accept=\|dataTransfer" src/index.html src/js/app.js` ; leitura `app.js:261-296,497-502,398` | input local usa `accept="video/*"` (`index.html:87`); o drop-zone (`app.js:497-502`) chama `addLocalFileSources` sem filtrar tipo/extensão; texto da UI cita só `.mp4/.mov` (`app.js:398`) | Parte 1 §1 define `.mp4/.mov/.webm`; AVI/MKV/`.txt` viram fonte → GAP-G12 → ACT-1.14 |
| EV-19 | `node scripts/reproduzir_evidencias.mjs --ev EV-19` | 15 cenários; §4.2 = matriz; §5.2 = política de execução e impacto | Correções F-04/F-05/F-06 → GAP-G13 → ACT-0.0 |
| EV-20 | `git show --stat 1090956` ; `git status --short` | a modificação observada originalmente em `CLAUDE.md` foi incorporada por Davi no commit `1090956`; o estado atual deve ser coletado, não presumido | Evidência histórica preservada; ACT-0.6.1 verifica o estado corrente sem sobrescrever trabalho |
| EV-21 | `node scripts/verificar_plano.mjs --json` | antes da operacionalização não existiam scripts nem classificação executável de todas as ações | GAP-G14 → ACT-0.8.1–0.8.12 |

## 3. Lacunas (GAP) e decisões pendentes

| GAP | Descrição | EV | Norma violada ou risco |
| --- | --- | --- | --- |
| G1 | Duração fictícia e intervalo sem limite superior | 02, 03 | RF-057/058, SC-INT-001 |
| G2 | Fonte local sem identidade; perde o arquivo ao recarregar | 11 | RF-045, SC-FON-001, ADR-001 (risco declarado) |
| G3 | Interface depende de CDN | 09 | RES-02, CLAUDE.md §2 |
| G4 | `/api/video` lê qualquer arquivo; Range/JSON inválidos derrubam a requisição | 04–07 | **Sem requisito formal** → proposta DEC-REQ-01 |
| G5 | HTML injetável via dados do usuário/import | 10 | **Sem requisito formal** → proposta DEC-REQ-01 |
| G6 | Caminho padrão do Drive corrompido | 08 | README/CLAUDE: pasta padrão `G:\Meu Drive\CEPRAEA\Videos` |
| G7 | Download yt-dlp/Drive fora da SPEC da Parte 1; sem proveniência | 13 | CLAUDE.md §3; RF-059 (futuro) exige URL, intervalo, ferramenta, data |
| G8 | Import sem validação; schema de backup não documentado | 12 | Parte 1 §4 (backup); DATA_CONTRACTS |
| G9 | Intervalo salvável sem mídia real | 14 | OBJ-01 (marcação rastreável à fonte) |
| G10 | Governança incompleta (AGENTS.md sem SPEC_VIDEO; `CLAUDE.md` com edição pendente de commit na coleta original, incorporada em `1090956`); testes só em `utils.js`/fila | 01, 15, 20 | SPEC_VIDEO §4.2 (matriz) e §5.2 (análise de impacto) |
| G11 | Cenários Gherkin não materializados | 16 | SPEC §4.1 (15 cenários) |
| G12 | Arquivo local sem filtro de formato (input `video/*`; drop sem filtro) | 18 | Parte 1 §1 (`.mp4/.mov/.webm`); SPEC_VIDEO §1.5.1 (AVI condicionado) |
| G13 | Este plano continha referências e comandos incorretos (F-01…F-15) | 19, 20 | Conformidade do plano com o repositório |
| G14 | Ações sem modo operacional por script e scripts sem rastreabilidade como artefatos de primeira classe | 21 | REQ-AUT-001…004 |

**Decisões de Davi (bloqueantes):**

- **DEC-REQ-01:** aprovar dois requisitos novos de segurança local — *RNF-SEG-001* (o servidor só serve arquivos autorizados) e *RNF-SEG-002* (dados do usuário nunca são interpretados como HTML). Sem eles G4/G5 ficam sem origem normativa.
- **DEC-01 (G7):** download yt-dlp/Drive permanece na Parte 1, migra para RF-059 (futuro) ou é removido?
- **DEC-02 (G1):** duração desconhecida = `0` (já usado em `app.js:768`, compatível com o tipo numérico do contrato, **sem alterar** `DATA_CONTRACTS.md`) ou `null` (exige mudança de contrato)? *Recomendação: `0`.*
- **DEC-03 (G9):** intervalo em fonte YouTube no modo cronômetro é permitido (com aviso)? *Recomendação: permitir YouTube, bloquear LOCAL_FILE sem mídia.*
- **DEC-04 (G3):** autorizar Tailwind standalone CLI (binário gratuito, só para regenerar CSS; o CSS gerado é versionado) como dependência de desenvolvimento.
- **DEC-05 (G2):** guardar identidade da fonte em *object store separado* (`identidades_fonte`, DB v2) em vez de novos campos em `VideoSource`. *Recomendação: store separado — preserva o contrato.*
- **DEC-06 (G12):** `.avi` é aceito, rejeitado ou condicionado à validação do decodificador? *Recomendação: rejeitar com aviso até validar, conforme SPEC_VIDEO §1.5.1.*

## 4. Matriz de rastreabilidade — IDA (norma/evidência → ação → teste → função)

| Origem normativa | GAP | EV | ACT | TST | Função sob teste (arquivo) |
| --- | --- | --- | --- | --- | --- |
| Conformidade do plano | G13 | 19, 20 | 0.0 | verificações da §10 | `grep`/script de IDs (descartável) |
| Baseline / CLAUDE.md §4 | G10 | 01, 20 | 0.1 | TST-B01 | suítes existentes (`utils.js`, `server.py`) |
| SPEC §4.2 (matriz) e §5.2 (impacto) | G10, G11 | 15, 16, 17 | 0.2, 0.3, 0.4 | TST-R01–R06 | `verificarRastreabilidade()` (`scripts/`) |
| CLAUDE.md §4 | G10 | 01, 19 | 0.5 | TST-B02 | `npm test` (script) |
| CLAUDE.md §1/§3 | G10 | 15, 20 | 0.6 | TST-R07 | `verificarRastreabilidade()` |
| SPEC §1.7 (LIM-02, TAX pendentes) | G10 | 17 | 0.7 | — (Val) | — |
| REQ-AUT-001…004 | G14 | 21 | 0.8 | TST-AUT-01…10 | funções exportadas em `scripts/` |
| DEC-REQ-01 (RNF-SEG-001) | G4 | 04 | 1.1 | TST-S01–S04 | `resolve_allowed_video_path()` / `_serve_video_range` (`server.py:363`) |
| DEC-REQ-01 | G4 | 05, 06 | 1.2 | TST-S05–S08 | `parse_range_header()` (novo) / `_serve_video_range` |
| DEC-REQ-01 | G4 | 07 | 1.3 | TST-S09–S10 | `_read_json` (`server.py:283`) |
| DEC-REQ-01 (RNF-SEG-002) | G5 | 10 | 1.4 | TST-U01–U05, U42 | `escapeHtml()` e `render*Html()` (`utils.js`/`render.js`) |
| README / default Drive | G6 | 08 | 1.5 | TST-U06 | `buildDownloadBatchPayload` (`utils.js:78`) |
| RF-057, RF-058, SC-INT-001 | G1 | 02 | 1.6 | TST-U07–U13 | `validateInterval` (`utils.js:63`) |
| RF-057, OBJ-01 | G1 | 03 | 1.7 | TST-U14–U16, U43 | `resolveDuracao()` (novo) |
| Parte 1 §4; DATA_CONTRACTS | G8 | 12 | 1.8 | TST-U17–U24 | `validateImportPayload()` (novo) |
| RF-045, SC-FON-001, ADR-001 | G2 | 11 | 1.9 | TST-ST01–ST06, U36 | `LocalArchive` (`storage.js`), `buildFileIdentity()` |
| RF-045, SC-FON-001 | G2 | 11 | 1.10 | TST-U25–U31 | `compareFileIdentity()` (novo) |
| OBJ-01, DEC-03 | G9 | 14 | 1.11 | TST-U32–U35 | `canSaveInterval()` (novo) |
| RES-02, CLAUDE.md §2 | G3 | 09 | 1.12 | TST-O01, TST-M01 | `findExternalAssets()` (helper de teste) |
| Contrato `MatchSourceInterval` | G10 | 01 | 1.13 | TST-U36–U37 | `buildIntervalo()` (novo) |
| Parte 1 §1; SPEC §1.5.1 | G12 | 18 | 1.14 | TST-U38–U41 | `classificarArquivoVideo()` (novo) |
| Gate F1 | G1–G12 | 01–20 | 1.15 | TST-B03 | suíte completa |
| CLAUDE.md §3 | G7 | 13 | 2.1, 2.2 | TST-S11–S13 | `write_provenance()` (novo), `build_ytdlp_command` |
| CLAUDE.md §3 | G7, G10 | 13 | 2.3, 2.4, 2.5 | TST-M02 (UAT) | roteiro manual |
| SPEC §3.1/§7 | G11 | 16 | 3.x–6.x | SC-* | ver §9 |

## 5. Matriz de rastreabilidade — VOLTA (ação → por quê)

| ACT | Título | GAP | EV | Norma / Decisão | Commit esperado (prefixo) |
| --- | --- | --- | --- | --- | --- |
| 0.0 | Conformar o plano ao repositório | G13 | 19, 20 | validação F-01…F-15 | `ACT-0.0.n \| GAP-G13` |
| 0.1 | Baseline reproduzível | G10 | 01, 20 | CLAUDE.md §4 | `ACT-0.1.n \| GAP-G10 \| TST-B01` |
| 0.2 | Matriz materializada | G10, G11 | 15–17 | SPEC §4.2/§5.2 | `ACT-0.2.n` |
| 0.3 | Verificador de rastreabilidade | G10 | 15–17 | SPEC §4.2/§5.2 | `ACT-0.3.n \| TST-R01..R06` |
| 0.4 | Registro de auditoria | G10 | 17 | §1.1 deste plano | `ACT-0.4.n` |
| 0.5 | `npm test` unificado | G10 | 01, 19 | CLAUDE.md §4 | `ACT-0.5.1 \| TST-B02` |
| 0.6 | Governança docs | G10 | 15, 20 | CLAUDE.md §1/§3 | `ACT-0.6.n \| TST-R07` |
| 0.7 | Catálogo de pendências | G10 | 17 | SPEC LIM-02, DEC-PEND-01..03 | `ACT-0.7.n` |
| 0.8 | Operacionalização determinística | G14 | 21 | REQ-AUT-001…004 | `ACT-0.8.n \| GAP-G14 \| TST-AUT-nn` |
| 0.9 | ADR-002 antecipado (PoC mínimo e decisão de stack) | — | — | SPEC §3.1/ADR-002; decisão de Davi em 2026-12-24 | `ACT-0.9.n` |
| 1.1 | Allowlist `/api/video` | G4 | 04 | DEC-REQ-01 | `ACT-1.1.n \| GAP-G4 \| TST-S01..S04` |
| 1.2 | Range seguro | G4 | 05, 06 | DEC-REQ-01 | `ACT-1.2.n \| TST-S05..S08` |
| 1.3 | Corpo JSON válido | G4 | 07 | DEC-REQ-01 | `ACT-1.3.n \| TST-S09..S10` |
| 1.4 | Escape HTML | G5 | 10 | DEC-REQ-01 | `ACT-1.4.n \| TST-U01..U05,U42` |
| 1.5 | Literal do Drive | G6 | 08 | README | `ACT-1.5.n \| TST-U06` |
| 1.6 | Intervalo com duração | G1 | 02 | RF-057/058 | `ACT-1.6.n \| TST-U07..U13` |
| 1.7 | Duração real | G1 | 03 | RF-057, DEC-02 | `ACT-1.7.n \| TST-U14..U16,U43` |
| 1.8 | Validação de import | G8 | 12 | Parte 1 §4 | `ACT-1.8.n \| TST-U17..U24` |
| 1.9 | Identidade de fonte (store) | G2 | 11 | RF-045, DEC-05 | `ACT-1.9.n \| TST-ST01..ST06` |
| 1.10 | Relocalização/divergência | G2 | 11 | RF-045 | `ACT-1.10.n \| TST-U25..U31` |
| 1.11 | Guarda de salvar | G9 | 14 | OBJ-01, DEC-03 | `ACT-1.11.n \| TST-U32..U35` |
| 1.12 | Tailwind local | G3 | 09 | RES-02, DEC-04 | `ACT-1.12.n \| TST-O01,M01` |
| 1.13 | `buildIntervalo` (contrato) | G10 | 01 | CLAUDE.md §4 | `ACT-1.13.n \| TST-U36..U37` |
| 1.14 | Filtro de formato de vídeo | G12 | 18 | Parte 1 §1, DEC-06 | `ACT-1.14.n \| TST-U38..U41` |
| 1.15 | Fechamento F1 | G1–G12 | 01–20 | Gate F1 | `ACT-1.15.n \| TST-B03` |
| 2.1–2.5 | UAT Parte 1 | G7, G10 | 13 | CLAUDE.md §3 | `ACT-2.x.n` |
| 3.x–6.x | Sistema futuro | G11 | 16, 17 | SPEC | `ACT-n.x.y` |

---

## 6. FASE 0 — Rastreabilidade, baseline e governança (pré-requisito de tudo)

Colunas: **Escopo** · **Contexto** · **CA** · **V** (verificação) · **Val** (validação).

| ID | Escopo | Contexto | CA | V | Val |
| --- | --- | --- | --- | --- | --- |
| **0.0.1** | Editar frontmatter do plano | G13 / F-01 | YAML válido; chaves = convenção SPEC_VIDEO; sem campo vazio | `python3 -c "import yaml…"` (PyYAML 6.0.1 disponível) | Davi lê |
| **0.0.2** | Corrigir links, referências à SPEC, contagens e comandos incorretos no corpo | G13 / F-02…F-10, F-13, F-14 | nenhum dos trechos incorretos listados em F-02…F-14 permanece fora desta linha | `grep -nE "ver §8\|16 cenários\|node --test tests/ &&\|index.html:9-27\|U04b\|U16b\|plano anterior" plano-operacional.md \| grep -v '\*\*0.0.2\*\*'` vazio | — |
| **0.0.3** | Inserir G12–G14, EV-18…21, DEC-06; renumerar 1.14/1.15 | F-11, EV-20, EV-21 | todo ID novo aparece em §2, §3, §4 e §5 | `node scripts/verificar_plano.mjs` | — |
| **0.1.1** | `docs/EVIDENCIAS/ACT-0.1/baseline.json`: HEAD/status corrente e versões node/python/ffmpeg/yt-dlp | EV-01, EV-20 | schema válido; revisão e hashes registrados sem valor fixo | `node scripts/coletar_baseline.mjs --write` | n/a |
| **0.1.2** | Mesmo baseline: saída do comando obrigatório JS e descoberta Python | EV-01 | exit 0 nos dois; sem interpretar contagem textual do Node | `node scripts/coletar_baseline.mjs` | n/a |
| **0.1.3** | `scripts/reproduzir_evidencias.mjs`: reexecuta EV-01…EV-21, seletivamente ou em lote | §1.3 exige comparação antes/depois | saída JSON normalizada; EV-04 usa sentinela temporária e não lê arquivo do sistema | `node scripts/reproduzir_evidencias.mjs --all` | n/a |
| **0.2.1** | `docs/RASTREABILIDADE.json` canônico + Markdown gerado | F-07, REQ-AUT-003 | JSON válido; `--check` sem divergência | `node scripts/gerar_rastreabilidade.mjs --check` | n/a |
| **0.2.2** | Transcrever `gaps` (G1–G14) | §3 | 14 entradas, cada uma com ≥1 `acoes` e ≥1 `evidencias` | verificador (0.3) | n/a |
| **0.2.3** | Transcrever `evidencias` (EV-01…21) com comando e saída esperada | §2 | 21 entradas | verificador | n/a |
| **0.2.4** | Transcrever `acoes` + origens (volta) | §5 | cada ACT com ≥1 origem | verificador | n/a |
| **0.2.5** | Transcrever `testes` (ida): `funcao_alvo`, `arquivo`, `comando`, `oraculo` | §4 | todo TST com função-alvo | verificador (R03) | n/a |
| **0.2.6** | Transcrever `requisitos` normativos (SPEC §4.2: 15 linhas; RES/OBJ/LIM; Parte 1 §1–§4) com fase-alvo | SPEC §4.2 | 15 linhas da matriz presentes | contagem = 15 | Davi aprova DEC-REQ-01 e DEC-01…06 |
| **0.3.1** | `tests/scripts.test.mjs` (caso TST-AUT-03) + `tests/fixtures/`: casos R01–R06 do verificador | EV-17, EV-19 | 6 testes presentes | **red**: falha por import inexistente | n/a |
| **0.3.2** | `scripts/verificar_rastreabilidade.mjs`: leitura do JSON canônico + regras R01 (ACT automática sem script), R02 (GAP sem ACT), R03 (função sem teste/evidência) | §1.1 | R01–R03 verdes | `node --test` R01–R03 | n/a |
| **0.3.3** | Regras R04 (DONE sem commit no `git log`), R05 (DONE sem `red.log`/`green.log`), R06 (controle positivo) | §1.4 | R04–R06 verdes | `node --test tests/scripts.test.mjs` | n/a |
| **0.3.4** | CLI: exit ≠ 0 com violações + execução sobre `docs/RASTREABILIDADE.json` real (fonte canônica; o `.md` é só visão gerada) | gate F0 | 0 violações | `node scripts/verificar_rastreabilidade.mjs; echo $?` = 0 | n/a |
| **0.4.1** | `docs/EVIDENCIAS/REGISTRO.md`: modelo de entrada | “o que/como/por quê” | modelo com 8 campos | leitura | n/a |
| **0.4.2** | Convenção de commit `ACT-x.y.n \| GAP-Gx \| TST-xnn — resumo` + rodapé de atribuição; entrada-exemplo de 0.1.x | R04 | `git log --grep "ACT-0.1"` retorna ≥1 commit | comando | n/a |
| **0.5.1** | `package.json` delega `npm test` a `scripts/verificar_projeto.mjs` e preserva `test:parte1` literal | F-06 / EV-19; CLAUDE.md §4 | o comando obrigatório executa primeiro; Node completo, Python, plano e rastreabilidade retornam 0 | `npm test` | n/a |
| **0.6.1** | Verificar o tratamento da antiga modificação de `CLAUDE.md` incorporada no commit `1090956`; preservar qualquer nova edição | F-09, EV-20 | estado corrente registrado; nenhum trabalho sobrescrito | `git status --short` + baseline | Davi |
| **0.6.2** | Diff proposto em `CLAUDE.md`: “Epecificação”→“Especificação” + regra de precedência da Parte 1 | EV-15 | frase presente; nenhuma outra linha alterada | `git diff` só nessas linhas | Davi aprova |
| **0.6.3** | Diff proposto em `AGENTS.md`: citar `docs/SPEC_VIDEO.md` e a precedência | EV-15 | `grep -c SPEC_VIDEO AGENTS.md` ≥ 1 | grep | Davi aprova |
| **0.6.4** | Regra R07 no verificador: `CLAUDE.md` e `AGENTS.md` linkam `SPEC_VIDEO.md` (TST-R07) | gate F0 | R07 verde | `node --test` | n/a |
| **0.7.1** | `docs/CATALOGO_PENDENCIAS.md`: DEC-PEND-01…03 (texto da SPEC §1.7) | LIM-02 | 3 itens, `PENDENTE`, responsável Davi | `grep -c "DEC-PEND-0"` = 3 | Davi |
| **0.7.2** | Mesmo catálogo: TAX-005/006/007 apenas como *citadas na SPEC §6, “NÃO VERIFICADO”*, sem descrição | LIM-02 | nenhuma descrição inventada | revisão por diff | Davi confirma existência/definição |
| **0.8.1** | Classificar todas as ações em AUTOMATICA/ASSISTIDA/HUMANA/CONDICIONAL | G14 / EV-21 | nenhuma ação sem modo ou com modos conflitantes | `node scripts/verificar_plano.mjs` | n/a |
| **0.8.2** | `scripts/verificar_plano.mjs` | REQ-AUT-001 | frontmatter, links, IDs, modos e scripts verificados | TST-AUT-01 | n/a |
| **0.8.3** | `scripts/gerar_rastreabilidade.mjs` | REQ-AUT-003 | saída idempotente; `--check` detecta divergência | TST-AUT-02 | n/a |
| **0.8.4** | Ampliar `scripts/verificar_rastreabilidade.mjs` para scripts/funções | REQ-AUT-003 | relações nos dois sentidos; fixtures órfãs falham | TST-AUT-03 | n/a |
| **0.8.5** | `scripts/executar_com_evidencia.mjs` sem shell e com escrita opt-in | REQ-AUT-002/004 | captura exit/stdout/stderr/hashes; bloqueia path traversal | TST-AUT-04 | n/a |
| **0.8.6** | `scripts/coletar_baseline.mjs` | REQ-AUT-002 | coleta estado corrente e comando obrigatório | TST-AUT-05 | n/a |
| **0.8.7** | `scripts/reproduzir_evidencias.mjs` | REQ-AUT-002/004 | EV-01…21 listadas; sondas normalizadas | TST-AUT-06 | n/a |
| **0.8.8** | `scripts/verificar_projeto.mjs` | CLAUDE.md §4 | comando obrigatório é o primeiro; falha agregada retorna 1 | TST-AUT-07 | n/a |
| **0.8.9** | `scripts/validar_uat.mjs` | REQ-AUT-004 | completude verificada sem conceder aceite | TST-AUT-08 | Davi mantém autoridade |
| **0.8.10** | `scripts/sincronizar_gherkin.mjs` | G11 | extrai 15 cenários/tags; escrita só com `--write` | TST-AUT-09 | n/a |
| **0.8.11** | `scripts/medir_requisitos.mjs` | RNF-001/RNF-005/RES-01 | p95 nearest-rank, armazenamento e SHA-256 testados | TST-AUT-10 | n/a |
| **0.8.12** | Integrar scripts ao plano, package e rastreabilidade bidirecional | G14 | `npm test`, verificadores e `git diff --check` verdes | suíte completa | n/a |
| **0.8.13** | Registro de execução em `docs/RASTREABILIDADE.json` (`execucao`): ação, commit e evidências; regras R04 (commit existe) e R05 (evidência existe) | G14 / REQ-AUT-003 | ação concluída sem commit ou sem evidência reprodutível falha o verificador | TST-AUT-02/03 | n/a |
| **0.9.1** | `poc/nucleo.py` + `poc/test_nucleo.py`: núcleo SQLite + FFmpeg sem GUI (validar intervalo, persistir, derivado, hash do original) | ADR-002; SPEC §3.1 it.1; SC-INT-001, SC-MID-001; antecipação decidida por Davi em 2026-12-24 | 5 testes verdes; mutações (sem limite superior, sem proteção do original, `inicio==fim`) detectadas | `python3 -m unittest` em `poc/` | n/a |
| **0.9.2** | Smoke de reprodução Qt (PySide6 6.12.1 em venv externo, dependência de desenvolvimento autorizada por Davi): duração e quadros | SPEC §3.1 it.1; DEC-PEND-01 | duração 5000 ms; quadros > 0 | `executar_com_evidencia.mjs` (`poc/qt_smoke.py`) | n/a |
| **0.9.3** | PoC A (web local): mesmo oráculo de 0.9.1 via HTTP/JS; registra linhas de código e dependências | ADR-002; alternativa preservada pela SPEC §3 | SC-INT-001 e SC-MID-001 verdes; custo registrado | `node --test` + comparação | n/a |
| **0.9.4** | Roteiro e comando das 100 marcações para o equipamento de referência (`medir_requisitos.mjs latency`/`integrity`) | RNF-001, SC-DES-001, DEC-PEND-03 | roteiro reproduzível; amostras brutas gravadas | rodar 2× | n/a |
| **0.9.5** | Medição no equipamento de referência (i7-11800H, 8 GB, Intel UHD informados por Davi; SO, disco e navegador a confirmar) | RNF-001; DEC-PEND-03 | 100 amostras; p95 ≤ 200 ms; máximo ≤ 500 ms | `medir_requisitos.mjs latency` | Davi executa |
| **0.9.6** | Decisão preliminar de stack para liberar as ações em espera da Fase 1 (a promoção a `ACEITA` segue exigindo os seis itens da §3.1, ACT-3.5.1) | ADR-002 | relatório comparativo (custo, risco, p95); decisão registrada | leitura | Davi |

**Gate F0:** 0.0.x–0.9.x DONE; `npm test` verde; verificadores com 0 violações; Davi decide DEC-REQ-01, DEC-01…06.

---

## 7. FASE 1 — Endurecer a Parte 1 (cada defeito: red → green → reexecutar EV; evidência por `executar_com_evidencia.mjs`)

> **Em espera até a ACT-0.9.6 (modo CONDICIONAL):** 1.4.1–1.4.5, 1.9.1–1.9.5, 1.10.1–1.10.4, 1.12.2–1.12.4, 1.13.* e 1.14.1–1.14.3 alteram o front-end (`app.js`, `storage.js`, `index.html`), que pode ser substituído conforme o ADR-002. Seguem sem espera: 1.1–1.3 (servidor), 1.5 e 1.6–1.8 (regras puras cujos casos U07–U24 valem como oráculo em qualquer stack; o código JS pode ser reescrito).

> Vale §1.3 e §1.4 para toda tarefa. Execução: `npm test`. “**red**” = o teste falha antes pelo motivo descrito.

| ID | Escopo | Contexto | CA | V (função / teste) | Val |
| --- | --- | --- | --- | --- | --- |
| **1.1.1** | `tests/test_server.py`: S01–S03 (rejeitar sentinela temporária fora da allowlist, `..`, symlink) + S04 (controle: arquivo válido 100 B) | G4 / EV-04 | 4 testes | **red**: S01–S03 falham (hoje 200) | n/a |
| **1.1.2** | `server.py`: função pura `resolve_allowed_video_path(raw, roots, allowed_files)` com `Path.resolve(strict=True)` | RNF-SEG-001 (DEC-REQ-01) | S01–S03 passam na função | `unittest` da função | n/a |
| **1.1.3** | Integrar em `_serve_video_range` (403/404); jobs `completed` registram `output_file` como permitido; raiz = `DEFAULT_DRIVE_DIR` | EV-04 | S04 passa via HTTP; front-end intacto | `unittest` S01–S04 | n/a |
| **1.1.4** | Reexecutar EV-04 por `reproduzir_evidencias.mjs` | §1.3(3) | sentinela fora da allowlist não retorna 200/conteúdo | manifesto `after` | n/a |
| **1.2.1** | Testes S05–S08 sobre `parse_range_header` | G4 / EV-05, 06 | 4 testes | **red** | n/a |
| **1.2.2** | `parse_range_header(header, size)` pura (inválido→erro; fora→416; sufixo `-N`; sem header→None) | EV-05 | S05–S08 verdes | `unittest` | n/a |
| **1.2.3** | `_serve_video_range` usa a função: 400/416 com `Content-Range: bytes */size`; elimina comprimento negativo | EV-06 | S07/S08 mantêm 206/200 corretos | teste HTTP + corpo `len == end-start+1` | n/a |
| **1.2.4** | Reexecutar EV-05/06 | EV-05, 06 | resposta HTTP em vez de conexão encerrada | `green.log` + `green.json` (manifesto com exit code e hashes) | Davi no UAT (seek em vídeo grande) |
| **1.3.1** | Testes S09 (`{nao-json`→400), S10 (`[1,2]`→400), controle (válido→201) | EV-07 | 3 testes | **red** | n/a |
| **1.3.2** | `_read_json` com erro de domínio; `do_POST` responde 400 `{"error":…}` | EV-07 | S09–S10 verdes; controle verde | `unittest` + EV-07 | n/a |
| **1.4.1** | Testes U01–U02 de `escapeHtml` | G5 / EV-10 | 2 testes | **red** (função inexistente) | n/a |
| **1.4.2** | `utils.js`: `escapeHtml(value)` | RNF-SEG-002 | U01–U02 verdes | `node --test` | n/a |
| **1.4.3** | Testes U03–U05 de `render*Html` (script/atributos/acentos) | EV-10 | 3 testes | **red** | n/a |
| **1.4.4** | `src/js/render.js`: `renderSourceButtonHtml`, `renderIntervaloCardHtml`, `renderDraftRowHtml`, `renderJobRowHtml` (usam `escapeHtml`; atributos `data-*` incluídos) | EV-10 | U03–U05 verdes | `node --test` | n/a |
| **1.4.5** | `app.js`: substituir os templates de `:411,431,648,735` pelas funções (comportamento visual idêntico) | EV-10 | nenhuma interpolação de dado fora de `escapeHtml` | **TST-U42** (varredura estática de `render.js`) | n/a |
| **1.4.6** | Item de UAT: importar backup com `<b>x</b>` no adversário e ver texto literal | RNF-SEG-002 | texto literal na tela | roteiro manual (alimenta 2.3) | Davi |
| **1.5.1** | Teste U06: `output_dir` padrão == `G:\\Meu Drive\\CEPRAEA\\Videos`; dir informado preservado | G6 / EV-08 | 2 asserções | **red** (`"G:Meu DriveCEPRAEAVideos"`) | n/a |
| **1.5.2** | Corrigir `utils.js:83` (constante `DEFAULT_DRIVE_DIR_WIN`) e `parte1.test.mjs:38` | EV-08 | U06 verde; sem outras mudanças | `node --test tests/parte1.test.mjs` | n/a |
| **1.6.1** | Testes U07–U13 (tabela abaixo) de `validateInterval(start,end,duracao)` | G1 / EV-02 | 7 casos | **red** em U07 e U12 | n/a |
| **1.6.2** | `validateInterval` com limite superior; duração `0/null/undef/NaN` ⇒ `limiteSuperior:'PENDENTE_DE_VALIDACAO'` | RF-057/058, DEC-02 | U07–U13 verdes | `node --test` | n/a |
| **1.6.3** | Chamadores: `app.js:356` passa `durationSec`; `utils.js:112` passa `0` (duração desconhecida no download) | RF-057 | 4 testes antigos continuam verdes | `node --test` + EV-02 | Davi no UAT |
| **1.7.1** | Testes U14–U16 de `resolveDuracao(registrada, medida)` | G1 / EV-03 | 3 testes | **red** | n/a |
| **1.7.2** | Implementar `resolveDuracao` | DEC-02 (=0) | U14–U16 verdes | `node --test` | n/a |
| **1.7.3** | `app.js`: remover `7200`/`600` (`:21,58,71,249,281`); limites de seek só quando duração > 0 | EV-03 | `grep "7200\|: 600" app.js` vazio | **TST-U43** (teste de varredura) | n/a |
| **1.7.4** | Persistir duração medida em `loadedmetadata`/`onReady` (`archive.put`) | EV-03 | fonte recarregada mantém duração | teste de `resolveDuracao` + manual | Davi no UAT (.mp4 real) |
| **1.8.1** | Testes U17–U24 de `validateImportPayload` | G8 / EV-12 | 8 testes | **red** | n/a |
| **1.8.2** | Implementar `validateImportPayload(data, estadoAtual)` (tudo-ou-nada; enums/UUID/FK/tempos do contrato) | Parte 1 §4 | U17–U24 verdes | `node --test` | n/a |
| **1.8.3** | `app.js:583-611` usa a função; toast lista erros; estado/IndexedDB intactos se inválido | EV-12 | arquivo corrompido não altera `state` | teste manual + U24 | Davi importa backup real |
| **1.9.1** | `tests/helpers/fake-idb.mjs` (stub mínimo; sem dependência) | CLAUDE.md §1 | suporta `open/upgrade/transaction/getAll/put/delete/clear` | uso nos testes ST | n/a |
| **1.9.2** | Testes ST01–ST06 (v2, migração v1→v2, remove, clearAll, `blobUrl`, fallback) | G2 / EV-11 | 6 testes | **red** | n/a |
| **1.9.3** | `storage.js`: `DB_VERSION 2`, store `identidades_fonte`, migração sem perda | DEC-05 | ST01–ST05 verdes; **ST02 crítico** | `node --test tests/storage.test.mjs` | n/a |
| **1.9.4** | `utils.js`: `buildFileIdentity(file, duracao)` + teste | RF-045 | `{fonte_id,nome,tamanho,ultima_modificacao,duracao}` | `node --test` | n/a |
| **1.9.5** | `addLocalFileSources` grava identidade; `VideoSource` não ganha campos | DEC-05 | registro da fonte idêntico ao contrato | teste U36 (chaves) | Davi: backups antigos abrem |
| **1.10.1** | Testes U25–U30 de `compareFileIdentity` | RF-045 / SC-FON-001 | 6 testes | **red** | n/a |
| **1.10.2** | Implementar `compareFileIdentity` (`IGUAL/SUSPEITA/DIVERGENTE/SEM_REFERENCIA`) | RF-045 | U25–U30 verdes | `node --test` | n/a |
| **1.10.3** | Teste U31 (`DIVERGENTE` ⇒ `canPlay()` falso; intervalos preservados) | RF-045 | 1 teste | **red** | n/a |
| **1.10.4** | `app.js:314-332`: pedido de relocalização; `DIVERGENTE` bloqueia; `SUSPEITA` exige confirmação | RF-045 | U31 verde; metadados preservados | `node --test` + manual SC-FON-001 | Davi (UAT 2.4) |
| **1.11.0** | **Portão DEC-03** (permitir intervalo em YouTube/cronômetro?) | G9 / EV-14 | decisão registrada | REGISTRO | Davi |
| **1.11.1** | Testes U32–U35 de `canSaveInterval` | G9 | 4 testes | **red** | n/a |
| **1.11.2** | Implementar `canSaveInterval` conforme DEC-03 | OBJ-01 | U32–U35 verdes | `node --test` | n/a |
| **1.11.3** | `saveIntervaloDeJogo` (`app.js:350`) usa a guarda; toast com `aviso` | EV-14 | local sem mídia não salva | manual | Davi |
| **1.12.0** | **Portão DEC-04** (Tailwind standalone CLI como dev-dep) | CLAUDE.md §1 | decisão registrada | REGISTRO | Davi |
| **1.12.1** | Screenshots “antes” (online) dos 8 componentes | TST-M01 | 8 imagens em `docs/EVIDENCIAS/ACT-1.12/` | listagem | n/a |
| **1.12.2** | Teste O01 `findExternalAssets(html)` (origens externas proibidas; lista vazia) | G3 / EV-09 | 1 teste | **red** (acha `cdn.tailwindcss.com`) | n/a |
| **1.12.3** | Gerar `src/tailwind.css` com a config de `index.html:9-26` | RES-02 | arquivo gerado e versionado; abrir não exige build | regeneração determinística (hash) | n/a |
| **1.12.4** | `index.html`: remover l.7 e bloco l.8-27; linkar `tailwind.css` | EV-09 | O01 verde; `iframe_api` mantido | `node --test` | n/a |
| **1.12.5** | M01: Network “Offline” + recarregar; screenshots “depois” | RES-02 | 8/8 equivalentes | comparação visual | Davi |
| **1.13.1** | Testes U36–U37 de `buildIntervalo` (chaves = `MatchSourceInterval`; padrões `Adversário`/`Competição Oficial`) | contrato | 2 testes | **red** | n/a |
| **1.13.2** | Extrair `buildIntervalo(state, form, now)` de `app.js:362-372` | contrato | U36–U37 verdes | `node --test` | n/a |
| **1.13.3** | `saveIntervaloDeJogo` usa `buildIntervalo` (sem mudança visual) | contrato | objeto salvo idêntico ao anterior | U36 | n/a |
| **1.14.0** | **Portão DEC-06** (AVI) | G12 | decisão registrada | REGISTRO | Davi |
| **1.14.1** | Testes U38–U41 de `classificarArquivoVideo(file)` (extensão primária; MIME auxiliar; `.mp4/.mov/.webm` ok; `.avi` conforme DEC-06; `.txt` rejeita) | G12 / EV-18 | 4 testes | **red** | n/a |
| **1.14.2** | Implementar `classificarArquivoVideo` | Parte 1 §1 | U38–U41 verdes | `node --test` | n/a |
| **1.14.3** | `app.js`: aplicar no input **e** no drop; resultado por arquivo (RF-053); `accept` e texto da UI listam `.mp4/.mov/.webm` | EV-18 | arquivo inválido não vira fonte | manual (arrastar `.txt`) | Davi |
| **1.15.1** | Rodar `reproduzir_evidencias.mjs --all --stage after` | gate F1 | nenhuma EV reproduz o defeito; fatos normalizados em JSON | diff antes/depois | n/a |
| **1.15.2** | `docs/EVIDENCIAS/parte1-hardening.md`: por GAP, EV antes→depois, TST, commit | auditoria | G1–G12 com status | verificador | n/a |
| **1.15.3** | `npm test` + verificador (0 violações) | gate F1 | exit 0 | comando | n/a |
| **1.15.4** | Revisão do relatório | gate F1 | assinatura | — | Davi |

**Casos de ACT-1.6.1 (função `validateInterval`):**

| TST | start | end | duracao | Esperado |
| --- | --- | --- | --- | --- |
| U07 | 100 | 1300 | 1200 | `valid:false`, reason contém `1200` (SC-INT-001) |
| U08 | 100 | 1200 | 1200 | `valid:true` (fim = duração permitido) |
| U09 | 0 | 10 | 1200 | `valid:true`, `duration:10` |
| U10 | -1 | 10 | 1200 | `valid:false` (início negativo) |
| U11 | 10 | 10 | 1200 | `valid:false` (início < fim estrito) |
| U12 | 100 | 1300 | 0 / null / undefined | `valid:true` + `limiteSuperior:'PENDENTE_DE_VALIDACAO'` |
| U13 | 100 | 1300 | 1200.4 | rejeita só se `end > duracao` (sem arredondamento que aceite 1200.5) |

**Gate F1:** ACT-1.1.1–1.15.4 DONE.

---

## 8. FASE 2 — Validação da Parte 1 (gate exigido por CLAUDE.md §3)

| ID | Escopo | Contexto | CA | V | Val |
| --- | --- | --- | --- | --- | --- |
| **2.1.1** | `docs/EVIDENCIAS/ADR-DOWNLOAD.md` com 3 opções e consequências | G7 / EV-13 | opções + impacto em RF-059 | leitura | n/a |
| **2.1.2** | Registrar decisão de DEC-01 | G7 | data + texto | REGISTRO | Davi |
| **2.2.1** | (se DEC-01 = manter) testes S11–S13 de `write_provenance` | RF-059 / SC-AQU-001 | 3 testes | **red** | n/a |
| **2.2.2** | Implementar `write_provenance(job, tool_version, finished_at)` → `<arquivo>.provenance.json` | RF-059 | S11–S12 verdes | `unittest` | n/a |
| **2.2.3** | Chamar após job `completed`; S13 garante escrita só no `output_file` | RF-059 | S13 verde | `unittest` | Davi abre um sidecar |
| **2.3.1** | Tabela item de `SPEC_PARTE1_INGESTAO.md` §1–§4 ↔ caso de UAT | CLAUDE.md §3 | 100% dos itens cobertos | contagem | n/a |
| **2.3.2** | `docs/UAT_PARTE1.md`: pré-condição, passos, esperado, “Observado”, “Aprovado S/N” | CLAUDE.md §3 | todos os casos preenchíveis | leitura | n/a |
| **2.3.3** | Revisão do roteiro | CLAUDE.md §3 | aprovado | — | Davi |
| **2.4.1** | Preparar insumos (3 .mp4 reais, 4 URLs YouTube, backup real) | CLAUDE.md §3 | lista conferida | checklist | Davi |
| **2.4.2** | Executar UAT | CLAUDE.md §3 | todos os casos com S/N | — | Davi |
| **2.4.3** | Registrar resultados no `REGISTRO.md` | auditoria | 1 linha por caso | verificador | n/a |
| **2.4.4** | Reprovações → novos GAP/ACT | auditoria | rastreados | verificador | n/a |
| **2.4.5** | Assinatura “Parte 1 ACEITA EM UAT” | gate F2 | documento assinado | — | Davi |
| **2.5.1** | Listar divergências do contrato (schema `CEPRAEA_PARTE1_v1.0`, duração `0`, store de identidade) | EV-12 | lista | leitura | n/a |
| **2.5.2** | Redigir diff de `DATA_CONTRACTS.md` (**não aplicar**) | CLAUDE.md §1 | diff isolado | `git diff --no-index` | n/a |
| **2.5.3** | Decisão | CLAUDE.md §1 | registrada | REGISTRO | Davi |

**Gate F2:** Parte 1 `ACEITA EM UAT`. **Sem isso as Fases 3–6 não iniciam.**

---

## 9. FASES 3–6 — Sistema futuro (somente após o gate F2)

> Dependem da stack (ADR-002 ainda `PROPOSTO — NÃO COMPROVADO`). A “função sob teste” é o passo Gherkin→regra de domínio; o nome do arquivo/função é vinculado em `RASTREABILIDADE.json` na tarefa 3.5.2.

### Fase 3 — Decisões e preparação

| ID | Escopo | Contexto | CA | V | Val |
| --- | --- | --- | --- | --- | --- |
| **3.1.1** | Ata de aprovação de objetivos/escopo/taxonomias existentes | SPEC §7 it.1 | cada item “aprovado/ajustado” | leitura | Davi |
| **3.2.1** | Ficha do equipamento de referência | DEC-PEND-03 | CPU, RAM, SO, disco, navegador | leitura | Davi |
| **3.3.1** | Protocolo e script de medição (100 marcações; sha256 do original) — antecipado por 0.9.1–0.9.6; esta ação só completa o que 0.9 não cobrir | SPEC §3.1 it.1-2 | script reproduzível | rodar 2× | n/a |
| **3.3.2** | PoC A: web local (reprodução, persistência, marcação, derivado) | ADR-002 | roda no equipamento | script 3.3.1 | n/a |
| **3.3.3** | PoC B: Python/Qt/SQLite (idem) | ADR-002 | roda no equipamento | script 3.3.1 | n/a |
| **3.3.4** | Medir SC-DES-001 e SC-MID-001 nas duas | RNF-001 | amostras brutas anexadas | planilha | n/a |
| **3.3.5** | Relatório comparativo (custo, risco, p95) | ADR-002 | recomendação fundamentada | leitura | Davi |
| **3.4.1** | Avaliação de licença do binding Qt (só se Qt sobreviver) | DEC-PEND-01 | documento | leitura | Davi |
| **3.5.1** | ADR-002 → ACEITO/REJEITADO com os 6 itens de §3.1 | SPEC §3.1 | cada item com evidência | verificador | Davi |
| **3.5.2** | Vincular funções-alvo reais às fichas das Fases 4–6 em `RASTREABILIDADE.json` (regenerar o `.md` com `gerar_rastreabilidade.mjs --write`) | rastreabilidade | 0 TST sem função | verificador | n/a |
| **3.6.1** | Escolher runner Gherkin (dependência) | CLAUDE.md §1 | decisão registrada | REGISTRO | Davi |
| **3.6.2** | Transcrever os **15** cenários da SPEC §4.1 em `features/*.feature` | G11 / EV-16 | 15 `Cenário:` | `grep -c` = 15 | n/a |
| **3.6.3** | Tags `@REQ-…`/`@RNF-…` idênticas às da SPEC | SPEC §4.1 | tags conferidas | diff | n/a |
| **3.6.4** | Executar runner: 15 “indefinidos/pulados”, nenhum verde | SPEC §4.1 | 0 falsos verdes | log | n/a |
| **3.7.1** | `DATA_CONTRACTS_V2.md` (rascunho): `Jogo`, `Marcador` (`PENDENTE_DE_INTERVALO`) | SPEC §1.8 | sem taxonomias PENDENTE | revisão | Davi |
| **3.7.2** | Idem: `Lance` (estado de revisão), `Derivado` (proveniência) | SPEC §1.8 | campos de RF-030/059 | revisão | Davi |
| **3.8.1** | Teste de migração com export real da Parte 1 | SPEC §1.5.3 | contagens e ids iguais | teste | n/a |
| **3.8.2** | Script de migração idempotente | SPEC §1.5.3 | 2ª execução sem efeito | teste | Davi |

### Fases 4, 5 e 6 — regra de decomposição

Cada ação abaixo se decompõe sempre em quatro tarefas atômicas, na ordem: **n.x.a** transcrever o cenário em passos executáveis (**red**); **n.x.b** implementação mínima na stack aprovada em 3.5.1 (**green**); **n.x.c** verificação (suíte + EV/cenário reexecutado, entrada no REGISTRO); **n.x.d** validação (UAT/Davi, quando indicado). Colunas: **Escopo** · **Contexto** · **CA** · **V** (cenário/oráculo) · **Val**.

| Ação | Escopo | Contexto | CA | V | Val |
| --- | --- | --- | --- | --- | --- |
| 4.1 | CRUD de `JOGO` | RF-001 | todos os campos persistem | SC-JOG-001 | UAT |
| 4.2 | URL válida → fonte sem `JOGO` | RF-004 | fonte criada com `jogo_id` ausente | SC-ING-001 | UAT |
| 4.3 | Ingestão local em lote | RF-053/060 | falha do 2º de 3 isolada e relatada | SC-LOT-001 | UAT |
| 4.4 | Marcação rápida | RF-012 | estado `PENDENTE_DE_INTERVALO` com fonte/timestamp 450 | SC-MAR-001 | UAT |
| 4.5 | Detalhamento do intervalo | RF-057/058 | `0≤ini<fim≤dur` | SC-INT-001 (reuso 1.6) | UAT |
| 4.6 | Fonte ausente/divergente | RF-045 | reprodução bloqueada, metadados preservados | SC-FON-001 (reuso 1.10) | UAT |
| 4.7 | Marcador recuperável após queda | RF-061 | estado recuperável + aviso | SC-CON-001 | UAT |
| 4.8 | Derivado via ffmpeg + proveniência | RF-030/059 | sha256 original inalterado; URL, intervalo, ferramenta, data | SC-MID-001, SC-AQU-001 | UAT |
| 4.9 | Operação offline | RES-02 | fluxo local completo sem rede | execução com rede desligada | UAT |
| 4.10 | Só taxonomias liberadas | LIM-02 | nenhum `TAX-005/006/007` implementado | varredura de código | Davi |
| 5.1 | ADR hospedagem/identidade/transporte | DEC-PEND-02, RES-03 | custo comprovado = 0 | revisão | Davi |
| 5.2 | Negar por padrão | RF-041 | sem regra → 403 | teste de política | — |
| 5.3 | Autenticação e isolamento | RF-040, RNF-010 | atleta A não lê feedback de B (UI e API) | SC-POR-001 | UAT |
| 5.4 | Reprodutor responsivo | RF-040 | viewport móvel funcional | E2E + checklist | UAT |
| 5.5 | Cache offline | RF-035/043 | reproduz offline; mostra tamanho/data; remove | SC-CAC-001 | UAT |
| 5.6 | Sincronização com conflito | RF-042 | conflito registrado, sem sobrescrita | SC-SYN-001 | UAT |
| 5.7 | Retenção/exclusão | RF-044 | exclusão + auditoria (política aprovada) | SC-PRI-001 | Davi |
| 6.1 | Latência de marcação | RNF-001 | p95 ≤ 200 ms; máx ≤ 500 ms; 100 amostras | SC-DES-001 | Davi |
| 6.2 | Armazenamento por jogo | RNF-005 | ≤ 50 MB + contagens | SC-ARM-001 | Davi |
| 6.3 | Suíte completa | SPEC §5 | 0 falhas | `npm test` + E2E | — |
| 6.4 | Fechar matriz | SPEC §7 it.5 | todo REQ com estado `PROPOSTO/IMPLEMENTADO/VERIFICADO/ACEITO EM UAT` | verificador | — |
| 6.5 | UAT final | SPEC §7 | roteiro completo | — | Davi tira a SPEC de EM_REVISAO |

## 10. Verificação do próprio plano (antes de executar)

1. **Completude da ida:** todo GAP (G1–G14) aparece em §4 com ≥1 ACT; todo EV (01–21) aparece em ≥1 GAP/ACT; toda ação automática possui script. Verificação por `verificar_plano.mjs` e `verificar_rastreabilidade.mjs`.
2. **Completude da volta:** todo ACT das §6–§9 aparece em §5 com origem.
3. **Gate de precedência:** nenhuma ação das Fases 3–6 inicia sem F2; nenhuma ação toca `DATA_CONTRACTS.md` sem aprovação; nenhuma dependência nova sem DEC-04/3.6.1.
4. **Sem inventar regra esportiva:** nenhuma ação define taxonomia; PENDENTES só catalogadas (ACT-0.7).
5. **Validação contra o repositório (v1.2.0):** 15 cenários; comando obrigatório da Parte 1 com exit 0; descoberta Node/Python com exit 0; plano, visão gerada e rastreabilidade conformes; nenhuma interpretação depende da contagem textual do runner.

## 11. Arquivos críticos

Existentes: `src/js/utils.js` (validação, identidade, escape, import), `src/js/app.js` (estado, render, import/export, atalhos), `src/js/storage.js` (DB v2), `src/index.html` (CDN), `server.py` (`_serve_video_range:363`, `_read_json:283`, `do_POST:303`), `tests/parte1.test.mjs`, `tests/test_server.py`, `package.json`, `CLAUDE.md`, `AGENTS.md`.
Novos imediatos: `scripts/*.mjs`, `scripts/lib/core.mjs`, `tests/scripts.test.mjs`, `docs/RASTREABILIDADE.json`, visão gerada `docs/RASTREABILIDADE.md` e evidências em `docs/EVIDENCIAS/`. Novos posteriores: `src/js/render.js`, `src/tailwind.css`, `tests/{storage,offline}.test.mjs`, `tests/helpers/fake-idb.mjs`, `docs/{CATALOGO_PENDENCIAS,UAT_PARTE1}.md`.

## 12. Histórico de versões

- **1.3.0 (2026-12-24):** execução iniciada: `execucao` em `RASTREABILIDADE.json` com regras R04/R05 (ACT-0.8.13); ADR-002 antecipado como ACT-0.9.1–0.9.6 por decisão de Davi; ações de front-end da Fase 1 em modo CONDICIONAL até 0.9.6; auditoria de modos sem reclassificação para AUTOMATICA (ver relatório).
- **1.2.1 (2026-12-23):** correção de coerência textual: G10 reflete o commit `1090956`; ACT-0.3.4, 3.5.2 e §9 apontam para `RASTREABILIDADE.json` (canônico); cabeçalho da Fase 1 e 1.2.4 alinhados ao §1.3 (`green.log` + `green.json`, sem “controle negativo”); testes do verificador em `tests/scripts.test.mjs` (removida a referência a `tests/rastreabilidade.test.mjs`, inexistente).

- **1.2.0 (2026-12-22):** operacionalização por scripts; classificação de todas as ações; REQ-AUT-001…004, G14 e EV-21; rastreabilidade JSON canônica e Markdown gerado; baseline sem HEAD fixo; sonda segura para EV-04; perfis de evidência por natureza da ação.
- **1.1.0 (2026-12-22):** conformação ao repositório (F-01…F-15: frontmatter, links, referências à SPEC, contagem de cenários, comando de teste, formato JSON do verificador, baseline com árvore suja); inclusão de G12/G13, EV-18…20, DEC-06; decomposição atômica das Fases 0–6.
- **1.0.0 (2026-12-22):** versão inicial.
