# Análise de Vídeo

Projeto estruturado para abertura direta no **VS Code** e evolução por partes com **Claude Code** e **Codex**.

## Estrutura da Pasta

- `CLAUDE.md` / `AGENTS.md`: Regras de contenção para os agentes no VS Code.
- `docs/`: Especificação da Parte 1 e contratos de dados JSON.
- `src/`: Aplicação web local (`index.html`, `styles.css` e módulos JS em `src/js/`).
- `tests/`: Testes determinísticos executáveis via Node.js (`node --test`).
- `scripts/`: Scripts

1. Inicie o **Motor Local** no terminal do VS Code:

   ```bash
   python3 server.py
   ```

   - No WSL, o sistema abre automaticamente no **Google Chrome normal do Windows** em `http://127.0.0.1:8765/`.
   - Caminhos como `G:\Meu Drive\CEPRAEA\Videos` são convertidos automaticamente para `/mnt/g/Meu Drive/CEPRAEA/Videos`.

2. Para rodar todos os testes automatizados:

   ```bash
   node --test tests/parte1.test.mjs
   python3 -m unittest tests/test_server.py -v
   ```

## Glossário

| Sigla | Significado | Função |
| :---: | --- | --- |
| **UAT** | *User Acceptance Testing* — Teste de Aceitação pelo Usuário | Confirma que o sistema atende à necessidade real do usuário e pode ser aceito para uso. |
| **ACT** | Ação | Identifica uma atividade executável do plano, como `ACT-1.3`. |
| **PLAN** | Plano | Identifica formalmente um plano versionado, como `PLAN-001`. |
| **GAP** | Lacuna | Diferença comprovada entre o estado necessário e o estado observado. |
| **EV** | Evidência | Registro verificável e reproduzível que comprova uma observação, execução ou resultado. |
| **REQ** | Requisito | Condição ou capacidade que a solução deve satisfazer. |
| **DEC** | Decisão | Escolha humana registrada que influencia requisitos, implementação ou critérios de aceitação. |
| **TST** | Teste | Caso ou procedimento de verificação que demonstra se determinado requisito ou ação foi atendido. |
| **CA** | Critério de Aceitação | Condição objetiva que precisa ser satisfeita para que um requisito, ação ou entrega seja considerado aceito. |

**A relação principal é**:

```text
REQ + EV + DEC → GAP → ACT → TST → CA → evidência → commit
```

1. Um requisito (**REQ**), uma evidência observada (**EV**) ou uma decisão (**DEC**) demonstra uma lacuna (**GAP**).
2. Uma ação (**ACT**) é criada para eliminar essa lacuna.
3. Um teste (**TST**) verifica o resultado da ação.
4. O critério de aceitação (**CA**) estabelece o resultado esperado.
5. A evidência registra o resultado obtido.
6. O commit identifica a alteração efetivamente versionada.
7. Quando a aceitação depende do usuário, aplica-se um **UAT**.
