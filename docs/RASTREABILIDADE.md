# Rastreabilidade operacional

> Arquivo gerado por `node scripts/gerar_rastreabilidade.mjs --write` a partir de `docs/RASTREABILIDADE.json`. Não editar manualmente.

- Schema: `1.0.0`
- Documento: `PLAN-001`

## Requisitos de automação

| ID | Necessidade | Origem | Ações |
| --- | --- | --- | --- |
| REQ-AUT-001 | Toda ação do plano deve ter modo de execução determinístico e verificável. | Solicitação do usuário de operacionalização por scripts | ACT-0.8.1, ACT-0.8.12 |
| REQ-AUT-002 | Execuções repetitivas devem usar scripts sem dependências pagas e sem shell implícito. | Redução de tokens e de interpretação da IA | ACT-0.8.2, ACT-0.8.11 |
| REQ-AUT-003 | Cada script e função deve possuir justificativa, teste e evidência bidirecional. | Exigência de evidência verificável por script | ACT-0.8.3, ACT-0.8.4, ACT-0.8.12 |
| REQ-AUT-004 | Scripts não podem aprovar decisões humanas nem escrever fora de destinos declarados. | Autoridade definida em CLAUDE.md e segurança operacional | ACT-0.8.5, ACT-0.8.9 |

## Lacunas e evidências

| GAP | Descrição | Evidências | Ações |
| --- | --- | --- | --- |
| G14 | O plano não classificava todas as ações por modo de execução nem rastreava scripts como artefatos de primeira classe. | EV-21 | ACT-0.8.1, ACT-0.8.12 |

## Scripts

| ID | Arquivo | Necessidade | Funções | Ações | Testes | Evidências |
| --- | --- | --- | --- | --- | --- | --- |
| SCR-PLAN | `scripts/verificar_plano.mjs` | Validar estrutura, referências e cobertura operacional do plano sem greps descartáveis. | `extractPlanActions`, `classifyAction`, `verifyPlan` | 0.0.*, 0.6.*, 0.7.*, 0.8.*, 6.4.c | TST-AUT-01 | EV-21 |
| SCR-TRACE-GEN | `scripts/gerar_rastreabilidade.mjs` | Gerar visualização humana sem duplicar a fonte canônica. | `renderTraceability`, `checkOrWriteTraceability` | 0.2.*, 0.4.*, 0.8.3, 1.15.2, 2.4.3, 6.4.c | TST-AUT-02 | EV-21 |
| SCR-TRACE-CHECK | `scripts/verificar_rastreabilidade.mjs` | Detectar relações órfãs e funções sem teste ou evidência. | `verifyTraceability` | 0.3.*, 0.8.4, 1.15.3, 3.5.2, 6.4.c | TST-AUT-03 | EV-21 |
| SCR-EVIDENCE | `scripts/executar_com_evidencia.mjs` | Executar comandos e registrar saída, revisão e hash de forma uniforme. | `executeWithEvidence` | 0.8.5, 1.*, 2.2.*, 3.8.1, 4.*.c, 5.*.c, 6.*.c | TST-AUT-04 | EV-21 |
| SCR-BASELINE | `scripts/coletar_baseline.mjs` | Capturar o estado real sem fixar HEAD ou árvore histórica como oráculo futuro. | `collectBaseline` | 0.1.1, 0.1.2, 0.8.6 | TST-AUT-05 | EV-01, EV-20, EV-21 |
| SCR-EV | `scripts/reproduzir_evidencias.mjs` | Reproduzir fatos do repositório com sondas normalizadas e seguras. | `listEvidenceIds`, `runEvidenceProbe` | 0.1.3, 0.8.7, 1.1.4, 1.2.4, 1.15.1 | TST-AUT-06 | EV-01, EV-21 |
| SCR-PROJECT | `scripts/verificar_projeto.mjs` | Executar em ordem a verificação obrigatória e as verificações ampliadas. | `verifyProject` | 0.5.1, 0.8.8, 1.*, 2.2.*, 4.*.c, 5.*.c, 6.3.c | TST-AUT-07 | EV-01, EV-21 |
| SCR-UAT | `scripts/validar_uat.mjs` | Verificar completude do UAT sem aprová-lo em nome da autoridade humana. | `validateUatDocument` | 0.8.9, 1.4.6, 1.12.5, 2.3.*, 2.4.*, 4.*.d, 5.*.d, 6.*.d | TST-AUT-08 | EV-21 |
| SCR-GHERKIN | `scripts/sincronizar_gherkin.mjs` | Evitar transcrição divergente dos cenários normativos. | `extractGherkin`, `synchronizeGherkin` | 0.8.10, 3.6.2, 3.6.3 | TST-AUT-09 | EV-16, EV-21 |
| SCR-METRICS | `scripts/medir_requisitos.mjs` | Calcular métricas e integridade por algoritmo explícito e reproduzível. | `measureLatency`, `measureStorage`, `measureIntegrity` | 0.8.11, 3.3.1, 3.3.4, 4.8.c, 6.1.c, 6.2.c | TST-AUT-10 | EV-21 |

## Política de execução

Modo padrão: **ASSISTIDA**.

- **AUTOMATICAS**: `0.1.1`, `0.1.2`, `0.1.3`, `0.3.4`, `0.5.1`, `1.1.4`, `1.2.4`, `1.15.1`, `1.15.3`, `3.3.4`, `3.6.2`, `3.6.3`, `4.*.c`, `5.*.c`, `6.*.c`
- **HUMANAS**: `0.6.1`, `1.4.6`, `1.11.0`, `1.12.0`, `1.12.1`, `1.12.5`, `1.14.0`, `1.15.4`, `2.1.2`, `2.3.3`, `2.4.1`, `2.4.2`, `2.4.5`, `2.5.3`, `3.1.1`, `3.2.1`, `3.3.5`, `3.4.1`, `3.5.1`, `3.6.1`, `4.*.d`, `5.*.d`, `6.*.d`, `0.9.5`, `0.9.6`
- **CONDICIONAIS**: `1.12.3`, `1.12.4`, `2.2.1`, `2.2.2`, `2.2.3`, `3.6.4`, `3.8.1`, `3.8.2`, `1.4.1`, `1.4.2`, `1.4.3`, `1.4.4`, `1.4.5`, `1.9.1`, `1.9.2`, `1.9.3`, `1.9.4`, `1.9.5`, `1.10.1`, `1.10.2`, `1.10.3`, `1.10.4`, `1.12.2`, `1.13.*`, `1.14.1`, `1.14.2`, `1.14.3`

## Execução registrada

| Ação | Estado | Commit | Evidências |
| --- | --- | --- | --- |
| 0.1.1 | CONCLUIDA | `218a6c1` | `docs/EVIDENCIAS/ACT-0.1/baseline.json` |
| 0.1.2 | CONCLUIDA | `218a6c1` | `docs/EVIDENCIAS/ACT-0.1/baseline.json` |
| 0.1.3 | CONCLUIDA | `cdefb41` | `docs/EVIDENCIAS/ACT-0.1.3/evidencias-before.json` |
| 0.8.13 | CONCLUIDA | `c521010` | `docs/EVIDENCIAS/ACT-0.8.13/red.json`, `docs/EVIDENCIAS/ACT-0.8.13/green.json` |
| 0.9.1 | CONCLUIDA | `355e932` | `poc/nucleo.py`, `poc/test_nucleo.py` |
| 0.9.2 | CONCLUIDA | `d69f96b` | `docs/EVIDENCIAS/ACT-0.9.2/green.json`, `docs/EVIDENCIAS/ACT-0.9.2/green.log` |
| 1.1.1 | CONCLUIDA | `53e9cc2` | `docs/EVIDENCIAS/ACT-1.1.1/red.json`, `docs/EVIDENCIAS/ACT-1.1.1/red.log` |
| 1.1.2 | CONCLUIDA | `a8f6b11` | `docs/EVIDENCIAS/ACT-1.1.2/green.json`, `docs/EVIDENCIAS/ACT-1.1.2/green.log` |
| 1.1.3 | CONCLUIDA | `a8f6b11` | `docs/EVIDENCIAS/ACT-1.1.3/evidencias-after.json` |
| 0.9.4 | CONCLUIDA_PARCIAL | `e6df595` | `docs/EVIDENCIAS/ACT-0.9.4/red.json`, `docs/EVIDENCIAS/ACT-0.9.4/green.json`, `poc/medicao/ROTEIRO.md` |

## Scripts condicionais

| Arquivo | Gate | Estado |
| --- | --- | --- |
| `scripts/gerar_css.mjs` | DEC-04 | NAO_CRIAR_ANTES_DA_DECISAO |
| `scripts/migrar_parte1_v2.mjs` | DATA_CONTRACTS_V2 aprovado | NAO_CRIAR_ANTES_DO_CONTRATO |
