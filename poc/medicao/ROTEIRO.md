# Roteiro — medição de RNF-001 (SC-DES-001) no equipamento de referência

Escopo: ACT-0.9.4 / 0.9.5. Executor: Davi. Resultado alimenta o ADR-002 (ACT-0.9.6).

**Definição normativa (SPEC_VIDEO RNF-001):** com fonte local aberta e banco inicializado, o intervalo entre a captura do atalho e a confirmação visual de persistência não deve exceder 200 ms no percentil 95 de 100 marcações consecutivas; nenhuma amostra deve exceder 500 ms.

**O que os coletores medem:** da entrada do tratador da tecla M até a confirmação visual depois de gravar com commit (Qt: SQLite + `repaint`; web: IndexedDB `durability: strict` + dois `requestAnimationFrame`). O início não é o instante físico da tecla, então a medida é um limite inferior da latência percebida. Os dois coletores têm a mesma definição.

## 0. Antes de medir (registre cada item no campo `observacoes` do relatório)

1. Equipamento ligado na tomada, plano de energia "Alto desempenho" ou equivalente.
2. Sistema operacional, versão, disco (tipo e livre) e navegador — itens que faltam em DEC-PEND-03.
3. Memória livre antes de começar (a captura de referência mostrou 856 MB livres de 8 GB). Feche aplicativos não essenciais e anote o valor.
4. Um vídeo local real do projeto (MP4). Anote o nome e o tamanho.
5. Copie o original antes da medição, para provar a integridade depois: `cp jogo.mp4 jogo.antes.mp4`.

## 1. Coletor web (PoC A)

1. Abra `poc/medicao/web_medicao.html` no navegador (arquivo local; não precisa de rede).
2. Opcional, para checar o encanamento: botão "Ensaio sintético". Ele gera `AUTO_ENSAIO`, que **não vale como medição**.
3. Escolha o vídeo, clique na página e pressione **M** 100 vezes seguidas, sem descartar nenhuma.
4. O navegador baixa `amostras-web.json`.

## 2. Coletor Qt (PoC B)

Requer Python 3.12+ e `pip install PySide6-Essentials PySide6-Addons` (dependência de desenvolvimento autorizada em 2026-12-24).

```bash
python poc/medicao/qt_medicao.py --video jogo.mp4 --saida amostras-qt.json
```

Pressione **M** 100 vezes na janela. O programa grava o JSON e imprime p95 e máximo. `--auto` faz o ensaio sintético e também **não vale como medição**.

## 3. Veredito (determinístico)

```bash
node scripts/medir_requisitos.mjs latency --input amostras-web.json
node scripts/medir_requisitos.mjs latency --input amostras-qt.json
node scripts/medir_requisitos.mjs integrity --before jogo.antes.mp4 --after jogo.mp4
```

- `latency`: `ok: true` e código de saída 0 só se houver exatamente 100 amostras, p95 ≤ 200 ms e máximo ≤ 500 ms.
- `integrity`: `ok: true` se o hash do original não mudou.

## 4. Como interpretar

| Resultado | Significado |
| --- | --- |
| `ok: true` nas duas stacks | RNF-001 não diferencia as stacks; decidir por custo e risco |
| `ok: true` em uma só | a outra falha o requisito no equipamento; registrar p95 e máximo das duas |
| `ok: false` nas duas | requisito ou equipamento a rever; decisão sua, não do agente |
| `valido_para_aceite: false` no JSON | ensaio sintético; descartar para o ADR |

**Regras anti-viés:** a primeira execução de 100 marcações é a medição. Repetições são registradas como novas execuções (guardar todos os JSON); não se escolhe a melhor. Nenhuma amostra é descartada.

## 5. O que entregar

Os JSON de amostras e a saída dos comandos do item 3, mais o item 0 preenchido. Com isso a ACT-0.9.5 fica registrada e o ADR-002 (0.9.6) pode ser decidido por você.
