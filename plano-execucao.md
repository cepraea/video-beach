---
id_documento: "PLAN-EXEC-001"
titulo: "Plano de execução — Sistema de Análise Audiovisual CEPRAEA"
tipo: "Plano de execução"
versao: "1.0.0"
estado: "EXECUTAVEL"
derivado_de: "PLAN-001 v1.2.0 — plano-operacional.md"
responsavel: "Davi Sermenho"
atualizado_em: "2026-12-23"
---

# Plano de execução — Sistema de Análise Audiovisual CEPRAEA

Fonte completa: [plano-operacional.md](/plano-operacional.md).

>Este documento contém somente regras de execução, ações, verificações, validações e gates.

## 1. Regras obrigatórias

1. Executar as fases em ordem. Não iniciar Fases 3–6 antes do gate F2.
2. Não alterar `docs/DATA_CONTRACTS.md`, taxonomias, escopo esportivo ou dependências sem aprovação explícita de Davi.
3. Não adicionar API paga.
4. Preservar funcionamento offline para arquivos locais.
5. Nunca modificar ou recodificar o vídeo original.
6. Derivados devem ser distintos e possuir proveniência.
7. Manter código modular em `src/js/` e scripts operacionais em `scripts/`.
8. Após qualquer alteração, executar obrigatoriamente:

   ```bash
   node --test tests/parte1.test.mjs
   ```

9. Antes da correção, criar teste que falhe pelo defeito esperado. Depois da correção, executar o mesmo teste e a suíte completa.
10. Não marcar decisão, UAT ou assinatura como aprovada por execução automática.
11. Não sobrescrever alterações existentes do usuário.
12. Conferir `git status --short` antes de editar.
13. Não criar `scripts/gerar_css.mjs` antes de DEC-04 nem `scripts/migrar_parte1_v2.mjs` antes da aprovação do contrato V2.

## 2. Ciclo obrigatório por ação de código

Para cada ACT:

1. Confirmar que decisões e ações predecessoras estão concluídas.
2. Adicionar o teste e registrar a falha:

   ```bash
   node scripts/executar_com_evidencia.mjs \
     --act ACT-x.y.z --stage red --expect failure --write \
     -- <comando-do-teste>
   ```

3. Implementar somente o necessário para satisfazer o critério da ação.
4. Executar o teste corrigido e registrar:

   ```bash
   node scripts/executar_com_evidencia.mjs \
     --act ACT-x.y.z --stage green --expect success --write \
     -- <comando-do-teste>
   ```

5. Executar a verificação obrigatória da Parte 1.
6. Executar a suíte integrada:

   ```bash
   npm test
   ```

7. Reproduzir as EVs associadas, quando aplicável:

   ```bash
   node scripts/reproduzir_evidencias.mjs \
     --ev EV-nn --stage after --act ACT-x.y.z --write
   ```

8. Atualizar `docs/RASTREABILIDADE.json`; regenerar e verificar a visão:

   ```bash
   node scripts/gerar_rastreabilidade.mjs --write
   node scripts/gerar_rastreabilidade.mjs --check
   node scripts/verificar_rastreabilidade.mjs
   ```

9. Conferir `git diff --check`.
10. Registrar validação humana quando indicada na coluna **Validação**.

## 3. Gates e decisões bloqueantes

| Gate/decisão | Condição para liberar |
| --- | --- |
| `DEC-REQ-01` | Davi aprova RNF-SEG-001 (servidor só fornece arquivos autorizados) e RNF-SEG-002 (dados do usuário nunca são interpretados como HTML) |
| `DEC-01` | Davi decide se download yt-dlp/Drive permanece na Parte 1, migra para RF-059 ou é removido |
| `DEC-02` | Definir duração desconhecida; padrão recomendado no plano-fonte: `0` |
| `DEC-03` | Definir se YouTube em modo cronômetro pode salvar intervalo; LOCAL_FILE sem mídia deve permanecer bloqueado |
| `DEC-04` | Autorizar ou rejeitar Tailwind standalone CLI como dependência de desenvolvimento |
| `DEC-05` | Autorizar `identidades_fonte` em object store separado, DB v2 |
| `DEC-06` | Definir tratamento de `.avi`; até decisão, não ampliar formatos vigentes |
| F0 | `npm test` verde; plano e rastreabilidade conformes; decisões necessárias à Fase 1 registradas |
| F1 | ACT-1.1–1.15 concluídas; EVs depois registradas; relatório revisado por Davi |
| F2 | UAT da Parte 1 assinado como aceito por Davi |

Verificação inicial:

```bash
git status --short
node scripts/coletar_baseline.mjs --write
npm test
node scripts/verificar_plano.mjs
node scripts/verificar_rastreabilidade.mjs
```

## 4. Fase 1 — Endurecimento da Parte 1

Executar na ordem da tabela.

| ACT | Implementação | Verificação obrigatória | Validação |
| --- | --- | --- | --- |
| **1.1.1–1.1.4** | Criar S01–S04. Implementar `resolve_allowed_video_path(raw, roots, allowed_files)` com `Path.resolve(strict=True)`. Integrar em `_serve_video_range`. Autorizar somente arquivo explicitamente registrado ou sob raiz permitida. Jobs concluídos registram `output_file`. Responder 403/404 sem expor conteúdo. | Sentinela fora da allowlist, `..` e symlink rejeitados; arquivo permitido de 100 B servido. Reexecutar EV-04. | n/a |
| **1.2.1–1.2.4** | Criar S05–S08. Implementar `parse_range_header(header, size)`. Tratar range inválido, fora do tamanho, sufixo `-N` e ausência de header. Integrar em `_serve_video_range`. | Range inválido recebe resposta HTTP; fora do arquivo retorna 416 com `Content-Range: bytes */size`; ranges válidos mantêm 200/206; corpo tem `end-start+1`. Reexecutar EV-05/06. | Davi testa seek em vídeo grande no UAT |
| **1.3.1–1.3.2** | Criar S09–S10. Fazer `_read_json` rejeitar JSON inválido ou raiz não objeto. `do_POST` retorna 400 JSON. | `{nao-json` e `[1,2]` retornam 400; payload válido continua retornando 201. Reexecutar EV-07. | n/a |
| **1.4.1–1.4.6** | Criar `escapeHtml`. Criar `src/js/render.js` com `renderSourceButtonHtml`, `renderIntervaloCardHtml`, `renderDraftRowHtml`, `renderJobRowHtml`. Substituir templates inseguros em `app.js`. | U01–U05 e U42 verdes; nenhuma interpolação de dado do usuário fora do escape; acentos preservados. | Davi importa backup com `<b>x</b>` e confirma texto literal |
| **1.5.1–1.5.2** | Criar `DEFAULT_DRIVE_DIR_WIN = 'G:\\Meu Drive\\CEPRAEA\\Videos'`. Corrigir teste existente para afirmar `output_dir`. | U06 confirma caminho padrão e preservação de diretório informado. | n/a |
| **1.6.1–1.6.3** | Alterar `validateInterval(start, end, duracao)`. Rejeitar tempos não finitos, início negativo, `end <= start` e `end > duracao` quando conhecida. Para duração desconhecida, retornar `limiteSuperior: 'PENDENTE_DE_VALIDACAO'`. Atualizar chamadores. | U07–U13 conforme tabela abaixo; testes anteriores permanecem verdes; EV-02 corrigida. | Davi valida salvamento no UAT |
| **1.7.1–1.7.4** | Implementar `resolveDuracao(registrada, medida)`. Remover valores fictícios `7200`/`600`. Limitar seek somente se duração > 0. Persistir duração obtida de `loadedmetadata`/YouTube `onReady`. | U14–U16 e U43 verdes; fonte recarregada mantém duração medida. | Davi testa MP4 real |
| **1.8.1–1.8.3** | Implementar `validateImportPayload(data, estadoAtual)` com validação tudo-ou-nada de schema, arrays, enums, UUIDs, FKs e tempos. Integrar importação sem mutar estado se inválida. | U17–U24 verdes; arquivo inválido mantém `state` e IndexedDB intactos; toast lista erros. | Davi importa backup real |
| **1.9.1–1.9.5** | Criar fake IndexedDB. Migrar DB para v2 e adicionar store `identidades_fonte` sem alterar `VideoSource`. Implementar `buildFileIdentity(file, duracao)`. Gravar identidade ao adicionar arquivo local. | ST01–ST06 verdes; migração v1→v2 sem perda; remove/clear/fallback funcionam; chaves de `VideoSource` continuam iguais ao contrato. | Davi confirma abertura de backups anteriores |
| **1.10.1–1.10.4** | Implementar `compareFileIdentity` com `IGUAL`, `SUSPEITA`, `DIVERGENTE`, `SEM_REFERENCIA`. Solicitar relocalização; bloquear divergente; exigir confirmação para suspeita. | U25–U31 verdes; divergência bloqueia reprodução e preserva intervalos/metadados. | Davi executa SC-FON-001 |
| **1.11.0–1.11.3** | Após DEC-03, implementar `canSaveInterval`. Integrar guarda em `saveIntervaloDeJogo`. LOCAL_FILE sem mídia não salva. | U32–U35 verdes; tentativa bloqueada não grava intervalo e mostra aviso. | Davi valida a regra decidida |
| **1.12.0–1.12.5** | Após DEC-04, registrar screenshots antes. Criar O01. Gerar CSS local determinístico. Remover Tailwind CDN/config inline e referenciar CSS local. Manter YouTube IFrame API. | O01 verde; hash de duas gerações igual; recarga offline funciona; oito componentes visualmente equivalentes. | Davi compara screenshots antes/depois |
| **1.13.1–1.13.3** | Extrair `buildIntervalo(state, form, now)` e usar em `saveIntervaloDeJogo`. | U36–U37 verdes; objeto contém exatamente as chaves de `MatchSourceInterval`; comportamento visual inalterado. | n/a |
| **1.14.0–1.14.3** | Após DEC-06, implementar `classificarArquivoVideo(file)`. Aplicar no input e no drop. Aceitar `.mp4/.mov/.webm`; tratar `.avi` conforme decisão; rejeitar demais por arquivo. Atualizar `accept` e texto. | U38–U41 verdes; `.txt` não cria fonte; lote informa resultado individual. | Davi testa seleção e arrastar/soltar |
| **1.15.1–1.15.4** | Reexecutar todas as EVs. Produzir `docs/EVIDENCIAS/parte1-hardening.md`. Executar suíte e verificadores. | `npm test` retorna 0; rastreabilidade com zero violações; nenhuma EV-02…18 mantém o defeito correspondente. | Davi revisa e assina fechamento F1 |

### Casos obrigatórios de `validateInterval`

| TST | start | end | duração | Resultado esperado |
| --- | ---: | ---: | ---: | --- |
| U07 | 100 | 1300 | 1200 | inválido; mensagem contém `1200` |
| U08 | 100 | 1200 | 1200 | válido |
| U09 | 0 | 10 | 1200 | válido; duração 10 |
| U10 | -1 | 10 | 1200 | inválido |
| U11 | 10 | 10 | 1200 | inválido |
| U12 | 100 | 1300 | 0/null/undefined | válido com limite superior pendente |
| U13 | 100 | 1300 | 1200.4 | inválido sem arredondar o limite |

## 5. Fase 2 — UAT e aceite da Parte 1

| ACT | Execução | Verificação | Validação |
| --- | --- | --- | --- |
| **2.1.1–2.1.2** | Criar `docs/EVIDENCIAS/ADR-DOWNLOAD.md` com manter/migrar/remover. Registrar DEC-01. | Documento contém as três opções e impacto sobre RF-059. | Davi decide |
| **2.2.1–2.2.3** | Somente se DEC-01 = manter: criar S11–S13; implementar `write_provenance(job, tool_version, finished_at)`; chamar após job concluído. | Sidecar `<arquivo>.provenance.json` contém URL, intervalo, ferramenta e data; nunca é escrito para caminho diferente de `output_file`. | Davi abre um sidecar real |
| **2.3.1–2.3.3** | Mapear cada item da SPEC Parte 1 para caso de UAT. Criar `docs/UAT_PARTE1.md` com pré-condições, passos, esperado, observado e aprovado S/N. | 100% dos itens §1–§4 cobertos; `node scripts/validar_uat.mjs --file docs/UAT_PARTE1.md`. | Davi aprova o roteiro |
| **2.4.1–2.4.5** | Preparar 3 MP4 reais, 4 URLs YouTube e backup real. Executar UAT. Registrar cada caso. Abrir GAP/ACT para reprovações. | Todos os casos preenchidos; nenhuma reprovação sem ação rastreada. | Davi assina `Parte 1 ACEITA EM UAT` |
| **2.5.1–2.5.3** | Listar divergências do contrato. Produzir diff isolado de `DATA_CONTRACTS.md` sem aplicar. | Diff cobre schema de backup, duração desconhecida e store de identidade. | Davi decide se autoriza alteração |

**Gate F2:** não iniciar a Fase 3 sem assinatura de aceite da Parte 1.

## 6. Fase 3 — Preparação do sistema futuro

| ACT | Execução | Verificação | Validação |
| --- | --- | --- | --- |
| **3.1.1** | Registrar objetivos, escopo e taxonomias existentes como aprovados ou ajustados. | Todos os itens possuem estado. | Davi |
| **3.2.1** | Registrar CPU, RAM, SO, disco e navegador do equipamento de referência. | Ficha completa. | Davi |
| **3.3.1–3.3.5** | Definir protocolo de 100 marcações e SHA-256 do original. Construir PoC web local e PoC Python/Qt/SQLite com reprodução, persistência, marcação e derivado. Medir ambas. Produzir comparação. | Amostras brutas anexadas; `medir_requisitos.mjs latency` e `integrity` verdes; custo, risco e p95 comparados. | Davi escolhe a alternativa |
| **3.4.1** | Se Qt permanecer, avaliar licença, distribuição e manutenção do binding. | Documento identifica licença e obrigações. | Davi |
| **3.5.1–3.5.2** | Registrar ADR-002 como ACEITO/REJEITADO. Vincular funções-alvo reais das Fases 4–6 em `RASTREABILIDADE.json`. | Seis condições da SPEC §3.1 cobertas; zero TST sem função; visão regenerada. | Davi aprova ADR |
| **3.6.1–3.6.4** | Aprovar runner Gherkin. Executar `sincronizar_gherkin.mjs --write`. Conferir 15 cenários e tags. Executar runner inicialmente com todos indefinidos/pulados. | 15 cenários; tags iguais à SPEC; nenhum falso verde. | Davi aprova dependência |
| **3.7.1–3.7.2** | Criar rascunho `DATA_CONTRACTS_V2.md` para `Jogo`, `Marcador`, `Lance` e `Derivado`. Não definir taxonomias pendentes. | Campos cobrem marcador preliminar, revisão e proveniência. | Davi revisa |
| **3.8.1–3.8.2** | Após aprovação do contrato V2, criar teste com export real e script de migração idempotente. | Contagens e IDs preservados; segunda execução não altera saída. | Davi valida export migrado |

## 7. Fases 4–6 — Implementação do sistema futuro

Para cada ação `n.x`, executar quatro tarefas:

1. `n.x.a`: materializar cenário/teste e registrar red.
2. `n.x.b`: implementar o mínimo na stack aprovada e obter green.
3. `n.x.c`: executar suíte, cenário, evidência e rastreabilidade.
4. `n.x.d`: executar UAT quando indicado.

### Fase 4 — Estação de análise

| Ação | Implementar | Critério verificável | Validação |
| --- | --- | --- | --- |
| **4.1** | CRUD de `JOGO` | competição, fase, data, equipes e placar persistem — SC-JOG-001 | UAT |
| **4.2** | Registro de URL sem associação obrigatória a jogo | fonte criada com `jogo_id` ausente — SC-ING-001 | UAT |
| **4.3** | Ingestão local em lote | falha do segundo de três não impede primeiro/terceiro e aparece no relatório — SC-LOT-001 | UAT |
| **4.4** | Marcação rápida | marcador `PENDENTE_DE_INTERVALO` com fonte e timestamp 450 — SC-MAR-001 | UAT |
| **4.5** | Detalhamento do intervalo | `0 ≤ início < fim ≤ duração` — SC-INT-001 | UAT |
| **4.6** | Fonte ausente/divergente | reprodução bloqueada e metadados preservados — SC-FON-001 | UAT |
| **4.7** | Recuperação após desconexão | marcador recuperável e aviso apresentado — SC-CON-001 | UAT |
| **4.8** | Derivado via ffmpeg | original mantém SHA-256; derivado registra URL, intervalo, ferramenta e data — SC-MID-001/SC-AQU-001 | UAT |
| **4.9** | Operação offline local | reprodução, marcação, catálogo e backup funcionam sem rede | UAT |
| **4.10** | Restrição de taxonomias | `TAX-005/006/007` não implementadas enquanto pendentes | Davi |

### Fase 5 — Portal das Atletas

| Ação | Implementar | Critério verificável | Validação |
| --- | --- | --- | --- |
| **5.1** | ADR de hospedagem, identidade e transporte | funções essenciais com custo comprovado zero | Davi |
| **5.2** | Política negar por padrão | ausência de regra resulta em 403 | teste de política |
| **5.3** | Autenticação e isolamento | atleta A não acessa feedback exclusivo de B por UI ou requisição — SC-POR-001 | UAT |
| **5.4** | Reprodutor responsivo | fluxo funcional em viewport móvel | UAT/E2E |
| **5.5** | Cache offline | reproduz autorizado, mostra tamanho/data e remove localmente — SC-CAC-001 | UAT |
| **5.6** | Sincronização com conflito | conflito registrado sem sobrescrita silenciosa — SC-SYN-001 | UAT |
| **5.7** | Retenção e exclusão | política aprovada aplicada e operação auditada — SC-PRI-001 | Davi |

### Fase 6 — Qualidade e aceite final

| Ação | Executar | Critério verificável | Validação |
| --- | --- | --- | --- |
| **6.1** | Medir 100 marcações no equipamento aprovado | p95 ≤ 200 ms; máximo ≤ 500 ms — SC-DES-001 | Davi |
| **6.2** | Compactar e medir metadados de um jogo homologado | ≤ 50 MB, excluídas mídias/cache/logs; contagens registradas — SC-ARM-001 | Davi |
| **6.3** | Executar suíte completa e E2E | zero falhas | Engenharia |
| **6.4** | Fechar matriz de rastreabilidade | todo requisito em `PROPOSTO`, `IMPLEMENTADO`, `VERIFICADO` ou `ACEITO EM UAT`; nenhum órfão | Engenharia |
| **6.5** | Executar UAT final | roteiro completo e resultados registrados | Davi retira a SPEC de `EM_REVISAO` |

## 8. Checklist de encerramento

Uma ação somente está concluída quando:

- [ ] critérios observáveis atendidos;
- [ ] teste red registrado quando aplicável;
- [ ] teste green registrado;
- [ ] `node --test tests/parte1.test.mjs` retorna 0;
- [ ] `npm test` retorna 0;
- [ ] EV associada reexecutada;
- [ ] rastreabilidade atualizada e verificada;
- [ ] `git diff --check` retorna 0;
- [ ] evidências gravadas em `docs/EVIDENCIAS/ACT-*`;
- [ ] validação humana registrada quando exigida;
- [ ] gate da fase atendido antes de iniciar a fase seguinte.
