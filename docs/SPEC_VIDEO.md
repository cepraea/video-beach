---
titulo: "[SPEC-ANMS-001] — Sistema de Análise Audiovisual de Handebol de Praia"
id_documento: "SPEC-ANMS-001"
tipo: "Especificação-mestra do sistema futuro"
versao: "1.1.0"
estado: "EM_REVISAO"
identificacao_semantica: "Define finalidade, requisitos, arquitetura candidata e critérios de aceite do sistema futuro completo."
escopo_permitido:
  - "Ingestão e reprodução de fontes audiovisuais"
  - "Marcação temporal, catalogação e análise tática"
  - "Acervo local, sincronização e Portal das Atletas"
  - "Requisitos, arquitetura candidata, critérios de aceite e verificação"
escopo_proibido:
  - "Alteração ou recodificação da mídia original"
  - "Decisão tática autônoma por IA sem validação da autoridade de domínio"
  - "Dependência obrigatória de API paga"
  - "Implementação antecipada de taxonomias marcadas como PENDENTE"
como_usar: "Usar como especificação-mestra do sistema futuro. Para a Parte 1 implementada, prevalecem SPEC_PARTE1_INGESTAO.md e DATA_CONTRACTS.md até aprovação explícita de migração."
sistema_alvo: "Sistema de Análise Audiovisual de Handebol de Praia"
horizonte: "SISTEMA_FUTURO_COMPLETO"
responsavel: "Davi Sermenho"
data_ultima_atualizacao: "2026-12-20T08:54:39-03:00"
arquitetura_base: "STFB (Stable Top, Flexible Bottom)"
notacoes:
  - "BCP 14 — RFC 2119 e RFC 8174, com convenção normativa em português"
  - "EARS — Easy Approach to Requirements Syntax"
  - "Mermaid.js"
  - "Gherkin BDD em português"
relacoes:
  depende_de:
    - "../CLAUDE.md"
  consolida_e_expande:
    - "SPEC_PARTE1_INGESTAO.md"
    - "DATA_CONTRACTS.md"
  nao_substitui_sem_aprovacao:
    - "SPEC_PARTE1_INGESTAO.md"
    - "DATA_CONTRACTS.md"
---

# [SPEC-ANMS-001] — Sistema de Análise Audiovisual de Handebol de Praia

## 1. Fundação estável

### 1.1 Finalidade e autoridade

Este documento especifica o **sistema futuro completo**. Ele orienta evolução e validação, mas não autoriza, por si só, a implementação de funcionalidades posteriores à Parte 1.

Davi Sermenho é a autoridade sobre regras esportivas, taxonomias, escopo e aceite. Decisões técnicas podem ser elaboradas pela engenharia ou por agentes de IA, mas somente são promovidas a decisões aceitas quando acompanhadas das evidências definidas nesta especificação e aprovadas pela autoridade competente.

### 1.2 Contexto

O CEPRAEA (Centro de Estudos e Pesquisa do Handebol de Praia) necessita de um sistema de análise audiovisual especializado para apoiar o treinador solo, responsável pela Seleção Adulta Feminina de Handebol de Praia. Sem uma comissão técnica fixa para catalogação e edição, o treinador despende tempo elevado no recorte e na organização manual de gravações do YouTube, celulares e câmeras de quadra, em detrimento da análise tática e do desenvolvimento das atletas.

### 1.3 Problemas

- **[PROB-01] Fragmentação e carga manual:** as gravações chegam em formatos heterogêneos e arquivos longos; o recorte e a catalogação manuais são repetitivos.
- **[PROB-02] Acervo e comunicação dispersos:** vídeos e recortes ficam distribuídos entre computadores e celulares, sem busca tática estruturada nem canal assíncrono controlado para feedbacks.

### 1.4 Objetivos

- **[OBJ-01] Ingestão e catalogação não destrutivas:** registrar fontes locais ou remotas e marcar intervalos e lances sem escrever, substituir ou recodificar a mídia original.
- **[OBJ-02] Portal das Atletas:** disponibilizar feedbacks individuais, análises táticas e coleções em interface web responsiva, com controle de acesso.
- **[OBJ-03] Continuidade entre estação e portal:** transferir metadados e mídias derivadas autorizadas com versionamento, rastreabilidade e tratamento de falhas.

### 1.5 Escopo

#### 1.5.1 Incluído no sistema futuro

- Ingestão de MP4, MOV e WebM. AVI depende de validação do decodificador no ambiente-alvo.
- Registro e reprodução de URLs suportadas do YouTube.
- Marcação em duas passagens: captura rápida e detalhamento posterior.
- Taxonomias aprovadas de ataque, defesa, transição, preparação e análise de goleiras.
- Coleções, feedbacks individuais e coletivos e Portal das Atletas.
- Cache offline controlado, exportação ou sincronização e recuperação de falhas.

#### 1.5.2 Fora do escopo obrigatório

- Decisão tática autônoma por IA sem validação do treinador.
- Edição pesada, efeitos visuais, chroma key ou renderização gráfica avançada.
- Autenticação biométrica ou reconhecimento facial automático.
- Taxonomias ainda marcadas como `PENDENTE`.

#### 1.5.3 Relação com a Parte 1

A Parte 1 vigente continua sendo executada no navegador local, com JavaScript modular, IndexedDB e servidor Python auxiliar. A arquitetura futura descrita no Capítulo 3 é candidata e não constitui evidência de migração já realizada.

### 1.6 Restrições

- **[RES-01] Imutabilidade:** o Sistema **NÃO DEVE** escrever, substituir ou recodificar a mídia original. Arquivos derivados devem possuir identidade e proveniência distintas.
- **[RES-02] Operação offline:** sem conexão com a internet, o Sistema **DEVE** permitir reprodução de arquivos locais, marcação temporal, catalogação, consulta ao acervo local e exportação de backup, sem API paga.
- **[RES-03] Custo:** nenhuma função essencial **DEVE** exigir API paga.

### 1.7 Limitações e decisões pendentes

- **[LIM-01] Autoridade tática:** modelos de IA, se posteriormente aprovados, somente podem sugerir classificações e intervalos; Davi mantém a decisão final.
- **[LIM-02] Preservação de lacunas:** agentes **NÃO DEVEM** inventar taxonomias marcadas como `PENDENTE`.
- **[DEC-PEND-01] Binding Qt:** escolher entre PySide6, PyQt ou alternativa após avaliar licença, distribuição, manutenção e prova de conceito.
- **[DEC-PEND-02] Sincronização:** hospedagem, identidade e transporte entre estação e portal dependem de decisão arquitetural e de privacidade.
- **[DEC-PEND-03] Equipamento de referência:** Davi deve aprovar o equipamento dos ensaios de desempenho.

### 1.8 Glossário e mapeamento de contratos

| Conceito futuro | Contrato vigente da Parte 1 | Definição |
|---|---|---|
| `JOGO` | Não materializado como entidade própria | Partida entre duas equipes em uma competição. |
| `FONTE_DE_VIDEO` | `VideoSource` | Arquivo local ou URL remota que contém gravação total ou parcial. |
| `INTERVALO_DE_JOGO_NA_FONTE` | `MatchSourceInterval` | Intervalo contínuo associado a período, adversário e competição. |
| `LANCE_CANONICO` | Não materializado na Parte 1 | Intervalo de análise com significado tático e estado de revisão explícito. |

### 1.9 Convenção normativa

Os termos ingleses em maiúsculas `MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT` e `MAY` seguem a BCP 14, composta pelas RFC 2119 e RFC 8174. Nesta especificação, os termos portugueses em maiúsculas têm a seguinte convenção local:

- **`DEVE` / `NÃO DEVE`:** requisito obrigatório ou proibição obrigatória.
- **`RECOMENDADO` / `NÃO RECOMENDADO`:** orientação que somente pode ser afastada mediante justificativa registrada.
- **`PODE`:** opção permitida, não obrigatória.

Palavras equivalentes em minúsculas conservam apenas o sentido comum da língua e não têm força normativa especial.

### 1.10 Papéis mínimos

1. **Autoridade de domínio e aprovador UAT:** Davi Sermenho.
2. **Responsável de engenharia:** humano designado por Davi; mantém arquitetura, contratos e evidências técnicas.
3. **Agente de IA:** pode elaborar e verificar artefatos, mas não aprova taxonomias, arquitetura ou UAT.
4. **Atleta:** acessa somente conteúdo autorizado para sua identidade ou grupo.

## 2. Requisitos

### 2.1 Requisitos funcionais em EARS

#### 2.1.1 Ubíquos

- **[REQ-EARS-RF-001]:** O Sistema **DEVE** permitir cadastro e gestão de `JOGO`, incluindo competição, fase, data, equipes e placar.
- **[REQ-EARS-RF-030]:** O Sistema **DEVE** preservar a mídia original conforme `RES-01` e registrar a proveniência de qualquer arquivo derivado.
- **[REQ-EARS-RF-040]:** O Sistema **DEVE** disponibilizar o Portal das Atletas com reprodutor interativo para feedbacks e coleções autorizados.
- **[REQ-EARS-RF-041]:** O Sistema **DEVE** negar por padrão o acesso a feedbacks e liberar somente conteúdo autorizado para a identidade ou grupo autenticado.
- **[REQ-EARS-RF-042]:** O Sistema **DEVE** exportar ou sincronizar metadados com versão, origem, data e resultado da operação, sem substituir silenciosamente uma versão conflitante.
- **[REQ-EARS-RF-044]:** O Sistema **DEVE** permitir aplicar política configurada de retenção e exclusão aos dados e feedbacks das atletas, preservando somente registros de auditoria aprovados.

#### 2.1.2 Orientados a eventos

- **[REQ-EARS-RF-004]:** QUANDO Davi informar uma URL suportada e válida, o Sistema **DEVE** registrá-la como `FONTE_DE_VIDEO` sem exigir associação exclusiva e imediata a um `JOGO`.
- **[REQ-EARS-RF-012]:** QUANDO Davi acionar a marcação rápida durante a reprodução, o Sistema **DEVE** criar um marcador preliminar no estado `PENDENTE_DE_INTERVALO`, contendo fonte, timestamp e data de criação, sem classificá-lo como lance completo.
- **[REQ-EARS-RF-053]:** QUANDO Davi selecionar um ou mais arquivos locais, o Sistema **DEVE** processar cada arquivo como uma `FONTE_DE_VIDEO` individual e apresentar o resultado de cada item.
- **[REQ-EARS-RF-045]:** QUANDO a mídia referenciada estiver ausente ou tiver identidade divergente da registrada, o Sistema **DEVE** impedir reprodução incorreta, preservar os metadados e solicitar relocalização ou confirmação explícita.

#### 2.1.3 Orientados a estado

- **[REQ-EARS-RF-035]:** ENQUANTO o Portal estiver offline, o Sistema **DEVE** reproduzir somente conteúdos previamente autorizados e armazenados no dispositivo.
- **[REQ-EARS-RF-043]:** ENQUANTO existir conteúdo em cache, o Portal **DEVE** apresentar tamanho ocupado, data da última atualização e ação para remoção local.

#### 2.1.4 Comportamento indesejado

- **[REQ-EARS-RF-058]:** SE `tempo_inicio` ou `tempo_fim` for inválido ou exceder a duração conhecida, ENTÃO o Sistema **DEVE** rejeitar o salvamento e informar o intervalo permitido.
- **[REQ-EARS-RF-061]:** SE a conexão remota for interrompida durante a marcação, ENTÃO o Sistema **DEVE** preservar metadados confirmados, manter o marcador ainda não confirmado em estado recuperável e informar a desconexão.

#### 2.1.5 Recurso opcional

- **[REQ-EARS-RF-059]:** ONDE a aquisição remota com extração parcial estiver habilitada, o Sistema **DEVE** materializar somente os intervalos solicitados e registrar URL, intervalo, ferramenta e data de geração.

#### 2.1.6 Complexos

- **[REQ-EARS-RF-057]:** ENQUANTO a duração for conhecida, QUANDO Davi salvar um intervalo, o Sistema **DEVE** validar `0 ≤ tempo_inicio < tempo_fim ≤ duracao_fonte`; quando a duração for desconhecida, **DEVE** validar os tempos não negativos e marcar o limite superior como `PENDENTE_DE_VALIDACAO`.
- **[REQ-EARS-RF-060]:** ENQUANTO uma ingestão em lote estiver em execução, SE um arquivo falhar, ENTÃO o Sistema **DEVE** isolar a falha, continuar os demais itens e emitir relatório individualizado ao final.

### 2.2 Requisitos não funcionais

- **[RNF-001] Latência de marcação:** no equipamento de referência aprovado, com fonte local aberta e banco inicializado, o intervalo entre a captura do atalho e a confirmação visual de persistência **NÃO DEVE** exceder 200 ms no percentil 95 de 100 marcações consecutivas. Nenhuma amostra **DEVE** exceder 500 ms.
- **[RNF-005] Armazenamento de metadados:** após compactação normal do banco, registros, índices e relações de um `JOGO` homologado **NÃO DEVEM** exceder 50 MB, excluindo mídia original, derivados, cache audiovisual e logs. O ensaio **DEVE** registrar as quantidades de lances, feedbacks e coleções.
- **[RNF-010] Isolamento de acesso:** uma atleta autenticada **NÃO DEVE** conseguir consultar, por interface ou requisição direta, feedback individual destinado exclusivamente a outra atleta.

Uma exigência somente pode ser aceita quando sua necessidade, interpretação, viabilidade, critério de verificação e rastreabilidade estiverem demonstrados. Ausência de ambiguidade e verificabilidade são condições necessárias, mas não constituem isoladamente prova de validade.

## 3. Arquitetura candidata

### 3.1 Estado da decisão

Python + Qt + SQLite + FFmpeg para a estação local e React + Vite para o portal constituem uma **stack candidata**, não comprovada neste repositório. A Parte 1 atual comprova apenas JavaScript no navegador, IndexedDB e servidor Python auxiliar.

A stack candidata somente pode ser promovida a `ACEITA` após:

1. Protótipo da estação que reproduza mídia, persista metadados em SQLite, marque intervalos e gere derivado sem alterar o original.
2. Ensaio de `RNF-001` no equipamento de referência.
3. Protótipo do portal que demonstre autenticação, isolamento `RNF-010`, cache controlado e reprodução responsiva.
4. Prova integrada de exportação ou sincronização com conflito de versões.
5. Revisão de licenças e distribuição do binding Qt escolhido.
6. UAT de Davi com vídeos e jogos reais.

### 3.2 Convenção visual

Os diagramas usam `classDef` para facilitar leitura. A paleta é convenção documental, não requisito funcional do produto.

#### 3.2.1 Componentes futuros propostos

```mermaid
graph TD
    classDef entity fill:#f8cecc,stroke:#b85450,stroke-width:2px,color:#000;
    classDef usecase fill:#fff2cc,stroke:#d6b656,stroke-width:2px,color:#000;
    classDef adapter fill:#dae8fc,stroke:#6c8ebf,stroke-width:2px,color:#000;
    classDef framework fill:#d5e8d4,stroke:#82b366,stroke-width:2px,color:#000;

    subgraph Framework_Layer["Frameworks e Drivers — propostos"]
        DesktopUI["Estação Desktop — Python/Qt"]:::framework
        WebPortal["Portal — React/Vite/PWA"]:::framework
        FFmpegEngine["FFmpeg — derivados"]:::framework
        SQLiteDB[("SQLite local")]:::framework
        SyncService["Serviço de sincronização — PENDENTE"]:::framework
    end
    subgraph Adapter_Layer["Adaptadores"]
        IngestaoController["IngestaoController"]:::adapter
        LancePresenter["LancePresenter"]:::adapter
        VideoRepoImpl["VideoRepositorySQLite"]:::adapter
        SyncAdapter["SyncAdapter"]:::adapter
    end
    subgraph UseCase_Layer["Casos de uso"]
        IngerirMediaUC["IngerirMediaUseCase"]:::usecase
        SegmentarLanceUC["SegmentarLanceUseCase"]:::usecase
        GerarFeedbackUC["GerarFeedbackUseCase"]:::usecase
        SincronizarUC["SincronizarAcervoUseCase"]:::usecase
        IVideoRepository["IVideoRepository"]:::usecase
    end
    subgraph Entity_Layer["Entidades"]
        LanceEntity["Lance"]:::entity
        JogoEntity["Jogo"]:::entity
        FonteVideoEntity["FonteDeVideo"]:::entity
        AnaliseEntity["AnaliseTatica"]:::entity
    end
    DesktopUI --> IngestaoController
    WebPortal --> LancePresenter
    IngestaoController --> IngerirMediaUC
    IngestaoController --> SegmentarLanceUC
    LancePresenter --> GerarFeedbackUC
    SyncAdapter --> SincronizarUC
    IngerirMediaUC --> FonteVideoEntity
    SegmentarLanceUC --> LanceEntity
    SegmentarLanceUC --> JogoEntity
    SegmentarLanceUC --> IVideoRepository
    VideoRepoImpl -.-> IVideoRepository
    VideoRepoImpl --> SQLiteDB
    VideoRepoImpl --> FFmpegEngine
    SyncAdapter --> SyncService
```

#### 3.2.2 Classes essenciais propostas

```mermaid
classDiagram
    class Lance {
        +String id
        +String fonteId
        +Float tempoInicio
        +Float tempoFim
        +String estado
        +validarIntervalo() Boolean
    }
    class Jogo {
        +String id
        +String adversario
        +Date dataPartida
    }
    class IVideoRepository {
        <<interface>>
        +salvarLance(Lance lance) Void
        +buscarFonte(String id) FonteDeVideo
    }
    class SegmentarLanceUseCase {
        +execute(SegmentarCommand command) Lance
    }
    class VideoRepositorySQLite {
        +salvarLance(Lance lance) Void
        +buscarFonte(String id) FonteDeVideo
    }
    SegmentarLanceUseCase --> Lance
    SegmentarLanceUseCase --> Jogo
    SegmentarLanceUseCase --> IVideoRepository
    VideoRepositorySQLite ..|> IVideoRepository : implementa
```

### 3.3 Registros de decisão

#### ADR-001 — Mídia imutável e clipes virtuais

- **Status:** `ACEITO`.
- **Fundamento:** realiza `OBJ-01`, `RES-01` e a governança vigente.
- **Decisão:** representar lances por metadados temporais; qualquer trecho materializado é derivado com proveniência própria.
- **Risco:** a fonte pode ser movida, removida ou substituída; `REQ-EARS-RF-045` trata essa condição.

#### ADR-002 — Estação Python/Qt/SQLite e portal React/Vite

- **Status:** `PROPOSTO — NÃO COMPROVADO`.
- **Fundamento:** busca desempenho offline na estação e experiência web responsiva no portal.
- **Evidência disponível:** somente componentes isolados da Parte 1; não existe prova integrada dessa stack.
- **Critério de promoção:** atendimento integral aos seis itens da Seção 3.1.
- **Alternativas preservadas:** evolução da interface web local existente ou outra arquitetura gratuita que satisfaça os mesmos requisitos com menor custo total demonstrado.

## 4. Critérios de aceite e rastreabilidade

### 4.1 Cenários de aceite automatizáveis em Gherkin

Os cenários são especificações automatizáveis. Tornam-se testes executáveis somente após serem materializados em arquivos `.feature` e vinculados a definições de passos.

```gherkin
# language: pt
Funcionalidade: Ingestão, análise e disponibilização controlada de vídeos

  @REQ-EARS-RF-001
  Cenário: SC-JOG-001 — Cadastrar jogo
    Quando Davi cadastrar competição, fase, data, equipes e placar
    Então o Sistema deve criar um JOGO com esses dados

  @REQ-EARS-RF-004
  Cenário: SC-ING-001 — Registrar URL suportada
    Dado que Davi informa uma URL suportada e válida
    Quando o Sistema processar o registro
    Então deve cadastrar uma FONTE_DE_VIDEO
    E não deve exigir associação exclusiva e imediata a um JOGO

  @REQ-EARS-RF-012
  Cenário: SC-MAR-001 — Criar marcador preliminar
    Dado que uma fonte está em reprodução no segundo 450
    Quando Davi acionar a marcação rápida
    Então o Sistema deve criar um marcador no estado PENDENTE_DE_INTERVALO
    E deve registrar a fonte e o timestamp 450

  @REQ-EARS-RF-030
  Cenário: SC-MID-001 — Preservar mídia original
    Quando o Sistema materializar um intervalo
    Então deve criar um arquivo derivado distinto
    E o hash da mídia original deve permanecer inalterado

  @REQ-EARS-RF-035 @REQ-EARS-RF-043
  Cenário: SC-CAC-001 — Usar e remover cache offline
    Dado que existem conteúdos autorizados armazenados no dispositivo
    E o Portal está offline
    Então o Portal deve reproduzir esses conteúdos
    E deve informar tamanho e data do cache
    Quando a atleta solicitar a remoção local
    Então o Portal deve excluir o conteúdo audiovisual do dispositivo

  @REQ-EARS-RF-040 @REQ-EARS-RF-041 @RNF-010
  Cenário: SC-POR-001 — Isolar feedback individual
    Dado que a atleta A está autenticada
    Quando ela tentar acessar feedback exclusivo da atleta B
    Então o Portal deve negar o acesso

  @REQ-EARS-RF-042
  Cenário: SC-SYN-001 — Detectar conflito de sincronização
    Dado que estação e portal alteraram a mesma análise a partir da mesma versão
    Quando a sincronização for iniciada
    Então o Sistema deve registrar o conflito
    E não deve substituir silenciosamente nenhuma versão

  @REQ-EARS-RF-044
  Cenário: SC-PRI-001 — Aplicar exclusão autorizada
    Dado que existe uma política de retenção aprovada
    Quando um responsável autorizado solicitar a exclusão de um feedback
    Então o Sistema deve remover os dados alcançados pela política
    E deve registrar o resultado da operação

  @REQ-EARS-RF-045
  Cenário: SC-FON-001 — Detectar fonte divergente
    Dado que o arquivo localizado não corresponde à identidade registrada
    Quando Davi solicitar a reprodução
    Então o Sistema deve impedir a reprodução incorreta
    E deve preservar os metadados existentes

  @REQ-EARS-RF-053 @REQ-EARS-RF-060
  Cenário: SC-LOT-001 — Isolar falha em lote
    Dado que Davi selecionou três arquivos
    E o segundo arquivo não pode ser lido
    Quando a ingestão em lote terminar
    Então o primeiro e o terceiro arquivos devem estar registrados
    E o relatório deve identificar a falha do segundo arquivo

  @REQ-EARS-RF-057 @REQ-EARS-RF-058
  Cenário: SC-INT-001 — Rejeitar intervalo além da duração
    Dado que a fonte possui duração de 1200 segundos
    Quando Davi tentar salvar início 100 e fim 1300
    Então o Sistema deve rejeitar o intervalo
    E deve informar que o limite superior é 1200

  @REQ-EARS-RF-059
  Cenário: SC-AQU-001 — Registrar proveniência do trecho remoto
    Dado que a extração parcial está habilitada
    Quando Davi solicitar o intervalo de 100 a 200 segundos
    Então o Sistema deve materializar somente o intervalo solicitado
    E deve registrar URL, intervalo, ferramenta e data

  @REQ-EARS-RF-061
  Cenário: SC-CON-001 — Recuperar marcação após desconexão
    Dado que existe uma marcação ainda não confirmada
    Quando a conexão com a fonte remota for interrompida
    Então o Sistema deve manter a marcação em estado recuperável
    E deve informar a desconexão

  @RNF-001
  Cenário: SC-DES-001 — Medir latência de marcação
    Dado o equipamento de referência aprovado e uma fonte local aberta
    Quando forem realizadas 100 marcações consecutivas
    Então o percentil 95 deve ser de no máximo 200 milissegundos
    E nenhuma marcação deve exceder 500 milissegundos

  @RNF-005
  Cenário: SC-ARM-001 — Medir metadados por jogo
    Dado um JOGO homologado com suas análises concluídas
    Quando o banco for compactado e medido conforme o protocolo
    Então seus metadados devem ocupar no máximo 50 MB
    E o relatório deve registrar as quantidades de objetos medidos
```

### 4.2 Matriz de rastreabilidade

| Requisito | Origem | Critério de aceite | Evidência atual |
|---|---|---|---|
| RF-001 | OBJ-01 | SC-JOG-001 | Não implementado |
| RF-004 | OBJ-01 | SC-ING-001 | Parcial: teste de URL da Parte 1 |
| RF-012 | OBJ-01 | SC-MAR-001 | Não implementado |
| RF-030 | OBJ-01, RES-01 | SC-MID-001 | Restrição vigente; teste de hash pendente |
| RF-035, RF-043 | OBJ-02 | SC-CAC-001 | Não implementado |
| RF-040, RF-041, RNF-010 | OBJ-02 | SC-POR-001 | Não implementado |
| RF-042 | OBJ-03 | SC-SYN-001 | Não implementado |
| RF-044 | OBJ-02 | SC-PRI-001 | Não implementado; política pendente |
| RF-045 | OBJ-01 | SC-FON-001 | Não implementado |
| RF-053, RF-060 | OBJ-01 | SC-LOT-001 | Parcial: lote remoto testado; lote local pendente |
| RF-057, RF-058 | OBJ-01 | SC-INT-001 | Parcial: ordem temporal testada; limite superior pendente |
| RF-059 | OBJ-01 | SC-AQU-001 | Parcial: comando de trecho remoto testado |
| RF-061 | OBJ-01 | SC-CON-001 | Não implementado |
| RNF-001 | OBJ-01 | SC-DES-001 | Não medido |
| RNF-005 | OBJ-01 | SC-ARM-001 | Não medido |

## 5. Estratégia de verificação

### 5.1 Níveis e responsabilidades

| Nível | Responsável | Cobertura obrigatória | Ferramenta vigente ou candidata |
| --- | --- | --- | --- |
| Unidade — Parte 1 | Engenharia | Funções determinísticas existentes | `node:test` |
| Integração — motor atual | Engenharia | Fila, comandos e falhas | `unittest` do Python |
| Unidade — estação futura | Engenharia | Regras obrigatórias materializadas | `pytest`, se Python/Qt for aprovado |
| Unidade — portal futuro | Engenharia | Autorização, cache e apresentação | Ferramenta a selecionar com React |
| E2E | Engenharia | Cenários aplicáveis do Capítulo 4 | Playwright ou equivalente, após aprovação |
| UAT | Davi | Ingestão, análise, sincronização e portal | Roteiro manual registrado com vídeos reais |

“Cobertura obrigatória” significa que toda regra e cenário aplicável deve possuir ao menos um teste; uma porcentagem isolada de linhas não demonstra qualidade.

### 5.2 Política de execução e impacto

1. Toda alteração de código **DEVE** executar a suíte aplicável e registrar o resultado.
2. Toda alteração nos critérios de aceite ou testes **DEVE** passar por análise de impacto nos requisitos e na arquitetura.
3. A estabilidade dos capítulos superiores significa que eles somente mudam mediante necessidade demonstrada; não dispensa análise de impacto.
4. Falha em teste obrigatório impede promoção da versão afetada.

## 6. Meta-QA e estado das alegações

| Alegação | Estado | Evidência exigida |
| --- | --- | --- |
| Clean Architecture na estação futura | NÃO VERIFICADO | Código e teste demonstrando dependências orientadas para interfaces internas |
| Responsabilidade única da ingestão | NÃO VERIFICADO | Módulos implementados e revisão estrutural |
| Inversão via `IVideoRepository` | PROPOSTO | Interface, implementação e teste de substituição |
| Validação centralizada em `Lance` | PROPOSTO | Entidade e testes unitários |
| Ausência de abstrações para taxonomias pendentes | PARCIALMENTE SUSTENTADO | Busca no código e catálogo formal de pendências |
| Ausência de motor autônomo de IA | SUSTENTADO NO ESTADO ATUAL | Código atual e proibição em `CLAUDE.md` |
| TAX-005, TAX-006 e TAX-007 pendentes | NÃO VERIFICADO | Catálogo autorizado declarando essas pendências |

## 7. Condição de aprovação

Esta especificação pode sair de `EM_REVISAO` quando:

1. Davi aprovar objetivos, escopo, taxonomias existentes e decisões pendentes que afetem o produto.
2. Davi aprovar ou substituir a stack candidata com justificativa e plano de evidências.
3. Todos os requisitos obrigatórios possuírem critérios de aceite rastreáveis.
4. Não existirem contradições conhecidas com contratos vigentes sem regra explícita de migração.
5. As alegações distinguirem `PROPOSTO`, `IMPLEMENTADO`, `VERIFICADO` e `ACEITO EM UAT`.

## 8. Referências de verificação

- ISO/IEC/IEEE 29148:2018 — Engenharia de requisitos: <https://www.iso.org/standard/72089.html>.
- RFC 2119 — Palavras-chave normativas: <https://www.rfc-editor.org/rfc/rfc2119>.
- RFC 8174 — Regra de capitalização da BCP 14: <https://www.rfc-editor.org/rfc/rfc8174>.
- EARS — *Easy Approach to Requirements Syntax*: <https://doi.org/10.1109/RE.2009.9>.
- Gherkin — Referência oficial: <https://cucumber.io/docs/gherkin/reference/>.
- Mermaid — Diagramas de classe: <https://mermaid.js.org/syntax/classDiagram>.
- Qt for Python — Binding, licenças e implantação: <https://doc.qt.io/qtforpython-6/>.
- SQLite — Características oficiais: <https://www.sqlite.org/about.html>.
- React — Interface baseada em componentes: <https://react.dev/learn/describing-the-ui>.
- Vite — Ferramenta de construção recomendada para aplicações React sem framework: <https://react.dev/learn/build-a-react-app-from-scratch>.
