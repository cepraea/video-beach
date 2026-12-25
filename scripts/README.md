# Script Python — `buscar.py`

O script foi implementado em Python 3.10 ou superior, utilizando exclusivamente bibliotecas nativas. Não exige instalação de dependências adicionais, chaves de API ou serviços pagos.

## Modos de recuperação

| Parâmetro     | Comportamento                                                                   |
| :-----------: | ------------------------------------------------------------------------------- |
| `--secao`     | Recupera exclusivamente a seção H2 identificada e suas subseções.               |
| `--inline`    | Recupera exclusivamente os fragmentos marcados com `data-ref` associados ao ID. |
| `--todos`     | Recupera a seção H2 e todos os fragmentos inline associados ao ID.              |
| Sem parâmetro | Executa `--secao` como comportamento padrão.                                    |
| `--raiz`      | Permite especificar o diretório raiz da pesquisa.                               |

## Instruções de utilização no VS Code

1. Certifique-se de que o arquivo `buscar.py` está na raiz do repositório.
2. Abra o terminal integrado do VS Code e execute um dos comandos abaixo.

**Recuperação padrão:**

```bash
python buscar.py GEMN-RSPT-001
```

**Recuperação estrutural:**

```bash
python buscar.py GEMN-RSPT-001 --secao
```

**Recuperação inline:**

```bash
python buscar.py GEMN-RSPT-001 --inline
```

**Recuperação combinada:**

```bash
python buscar.py GEMN-RSPT-001 --todos
```

**Pesquisa em um diretório específico:**

```bash
python buscar.py GEMN-RSPT-001 --todos --raiz .
```

No WSL, utilize `python3` caso o comando `python` não esteja disponível.

## Marcações reconhecidas

O script reconhece as duas formas de declaração estrutural:

```markdown
## [GEMN-RSPT-001]
```

```markdown
## **[GEMN-RSPT-001]**
```

Também reconhece associações inline individuais:

```html
<span data-ref="GEMN-RSPT-001">
Conteúdo relacionado ao registro.
</span>
```

E associações inline múltiplas:

```html
<span data-ref="GEMN-RSPT-001 USER-PRPT-001">
Conteúdo relacionado aos dois registros.
</span>
```

Os identificadores não estão restritos aos prefixos `GEMN-RSPT` e `USER-PRPT`. O script aceita outros identificadores que sigam o mesmo padrão de segmentos alfanuméricos maiúsculos separados por hífen e terminados em uma sequência numérica.

## Fluxo de execução

```mermaid
flowchart TD
    A[Receber ID e parâmetro] --> B[Identificar raiz do repositório]
    B --> C[Pesquisar arquivos Markdown recursivamente]
    C --> D[Identificar declarações H2]
    D --> E{Existem IDs duplicados?}
    E -->|Sim| F[Bloquear e informar duplicidades]
    E -->|Não| G{ID solicitado existe?}
    G -->|Não| H[Informar ID inexistente]
    G -->|Sim| I{Modo solicitado}
    I -->|secao| J[Extrair seção H2 e subseções]
    I -->|inline| K[Extrair fragmentos data-ref]
    I -->|todos| L[Combinar seção e fragmentos]
    J --> M[Entregar conteúdo]
    K --> M
    L --> M
```

## Matriz de rastreabilidade da implementação

| Requisito | Mecanismo implementado | Estado |
| --------- | ---------------------------------------------------------- | -------------------- |
| REG-001   | Pesquisa recursiva dos arquivos `.md`.                     | Implementado         |
| REG-002   | Cadastro global das declarações encontradas.               | Implementado         |
| REG-003   | Reconhecimento de declarações em H2.                       | Implementado         |
| REG-004   | Delimitação por H1, H2 ou final do arquivo.                | Implementado         |
| REG-005   | Preservação das subseções H3 a H6.                         | Implementado         |
| REG-006   | Distinção entre declaração e referência textual.           | Implementado         |
| REG-007   | Exclusão de declarações em blocos de código convencionais. | Implementado         |
| REG-008   | Bloqueio diante de IDs duplicados.                         | Testado              |
| REG-009   | Identificação de ID inexistente.                           | Testado              |
| REG-010   | Entrega seletiva do conteúdo pela saída padrão do script.  | Testado parcialmente |

## Códigos de retorno

Os códigos de retorno permitem que Claude Code e Codex identifiquem programaticamente o resultado da execução, sem depender da interpretação de mensagens textuais.

| Código | Significado                                                  |
| :----: | ------------------------------------------------------------ |
| `0`    | Recuperação realizada com sucesso.                           |
| `2`    | ID inexistente, fragmento inexistente ou argumento inválido. |
| `3`    | Declaração duplicada encontrada no repositório.              |
| `4`    | Erro de leitura, acesso ou processamento.                    |

As mensagens de erro são encaminhadas separadamente do conteúdo recuperado, evitando contaminar o contexto entregue ao agente.

## Verificação realizada

O script foi executado em um repositório simulado, contendo arquivos Markdown distribuídos em diferentes diretórios.

| Teste                                                                                     | Resultado    |
| ----------------------------------------------------------------------------------------- | :----------: |
| Recuperação estrutural, preservando subseções e ignorando declarações em blocos de código | [VERIFICADO] |
| Recuperação inline com múltiplos IDs associados e exclusão de exemplos em código inline   | [VERIFICADO] |
| Recuperação combinada                                                                     | [VERIFICADO] |
| Tratamento de ID inexistente                                                              | [VERIFICADO] |
| Bloqueio de declarações duplicadas                                                        | [VERIFICADO] |

**Resultado: 5 de 5 verificações executadas com sucesso.**

## Decisões complementares e limitações

Foram adotadas as seguintes decisões de implementação não explicitamente especificadas:

- Normalização do cabeçalho recuperado para `## **[ID]**`, conforme sua saída esperada.
- Identificação automática da raiz do repositório Git.
- Bloqueio global da recuperação caso exista qualquer declaração duplicada.
- Exclusão de links simbólicos da pesquisa, para evitar leitura de arquivos externos ao repositório.
- Exigência de uma declaração H2 válida para recuperar fragmentos inline associados ao ID.

Ainda existem limitações:

- O reconhecimento estrutural utiliza expressões regulares, e não um analisador completo da especificação CommonMark. Estruturas Markdown complexas, como blocos aninhados, não foram integralmente verificadas.
- O script controla o conteúdo que entrega ao agente, mas não impede que o agente acesse outros arquivos diretamente.
- Os testes não foram executados no seu repositório real.
- A conformidade integral com todos os requisitos ainda não foi demonstrada por testes independentes.
