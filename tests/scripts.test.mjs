import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { stableStringify, sha256, ensureInside } from '../scripts/lib/core.mjs';
import { extractPlanActions, classifyAction, verifyPlan } from '../scripts/verificar_plano.mjs';
import { renderTraceability, checkOrWriteTraceability } from '../scripts/gerar_rastreabilidade.mjs';
import { verifyTraceability } from '../scripts/verificar_rastreabilidade.mjs';
import { executeWithEvidence } from '../scripts/executar_com_evidencia.mjs';
import { collectBaseline } from '../scripts/coletar_baseline.mjs';
import { listEvidenceIds, runEvidenceProbe } from '../scripts/reproduzir_evidencias.mjs';
import { verifyProject } from '../scripts/verificar_projeto.mjs';
import { validateUatDocument } from '../scripts/validar_uat.mjs';
import { extractGherkin, synchronizeGherkin } from '../scripts/sincronizar_gherkin.mjs';
import { measureLatency, measureStorage, measureIntegrity } from '../scripts/medir_requisitos.mjs';

test('core gera JSON e hashes determinísticos e bloqueia path traversal', () => {
  assert.equal(stableStringify({ b: 1, a: 2 }), '{\n  "a": 2,\n  "b": 1\n}\n');
  assert.equal(sha256('x'), sha256('x'));
  assert.throws(() => ensureInside('/tmp/permitido', '/tmp/fora'), /fora da raiz/);
});

test('extrai tarefas explícitas e expande ações futuras a/b/c/d', () => {
  const actions = extractPlanActions('| **0.1.1** | x |\n| 4.1 | x |');
  assert.deepEqual(actions, ['0.1.1', '4.1.a', '4.1.b', '4.1.c', '4.1.d']);
  const policy = { modo_padrao: 'ASSISTIDA', automaticas: ['4.*.c'], humanas: ['4.*.d'], condicionais: [] };
  assert.equal(classifyAction('4.1.a', policy), 'ASSISTIDA');
  assert.equal(classifyAction('4.1.c', policy), 'AUTOMATICA');
  assert.equal(classifyAction('4.1.d', policy), 'HUMANA');
  assert.throws(() => classifyAction('4.1.c', { ...policy, humanas: ['4.1.c'] }), /conflitantes/);
});

test('verificador do plano classifica todas as ações reais sem lacunas', async () => {
  const result = await verifyPlan();
  assert.equal(result.ok, true);
  assert.equal(result.actionCount, 224);
  assert.equal(Object.values(result.modes).filter((mode) => mode === 'AUTOMATICA').length, 34);
});

test('gerador de rastreabilidade é determinístico e detecta divergência', async () => {
  const temporary = await mkdtemp(path.join(os.tmpdir(), 'cepraea-trace-'));
  const tracePath = path.join(temporary, 'trace.json');
  const outputPath = path.join(temporary, 'trace.md');
  const trace = {
    schema_version: '1', documento: 'P', requisitos_automacao: [], gaps: [], scripts: [],
    politica_modos: { modo_padrao: 'ASSISTIDA', automaticas: [], humanas: [], condicionais: [] }, scripts_condicionais: []
  };
  await writeFile(tracePath, JSON.stringify(trace));
  assert.match(renderTraceability(trace), /Rastreabilidade operacional/);
  assert.equal((await checkOrWriteTraceability({ tracePath, outputPath })).ok, false);
  await checkOrWriteTraceability({ tracePath, outputPath, write: true });
  assert.equal((await checkOrWriteTraceability({ tracePath, outputPath })).ok, true);
});

test('verificador de rastreabilidade aceita o grafo real e rejeita ação órfã', async () => {
  const valid = await verifyTraceability();
  assert.equal(valid.ok, true);
  const temporary = await mkdtemp(path.join(os.tmpdir(), 'cepraea-orphan-'));
  const original = JSON.parse(await readFile(new URL('../docs/RASTREABILIDADE.json', import.meta.url), 'utf8'));
  original.requisitos_automacao[0].acoes = ['ACT-9.9.9'];
  const tracePath = path.join(temporary, 'trace.json');
  await writeFile(tracePath, JSON.stringify(original));
  const invalid = await verifyTraceability({ tracePath });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.violations.some((violation) => violation.includes('ação desconhecida')));
});

test('executor registra falha esperada e hashes sem usar shell', async () => {
  const temporary = await mkdtemp(path.join(os.tmpdir(), 'cepraea-evidence-'));
  const runner = async (command) => command === 'git'
    ? { exitCode: 0, stdout: 'abc\n', stderr: '', durationMs: 1 }
    : { exitCode: 7, stdout: 'out', stderr: 'err', durationMs: 2 };
  const result = await executeWithEvidence({
    act: 'ACT-1.1.1', stage: 'red', command: 'node', args: ['x'], expect: 'failure', write: true,
    evidenceRoot: temporary, runner
  });
  assert.equal(result.matched, true);
  const manifest = JSON.parse(await readFile(path.join(temporary, 'ACT-1.1.1/red.json'), 'utf8'));
  assert.equal(manifest.exit_code, 7);
  assert.equal(manifest.stdout_sha256, sha256('out'));
});

test('baseline coleta todos os comandos e usa saída real, não HEAD fixo', async () => {
  const calls = [];
  const runner = async (command, args) => {
    calls.push([command, ...args]);
    const joined = `${command} ${args.join(' ')}`;
    let stdout = `${joined}\n`;
    if (joined.includes('--test tests/parte1.test.mjs')) stdout = '✔ pass 4\n';
    if (joined.includes('unittest')) stdout = 'OK\n';
    return { exitCode: 0, stdout, stderr: '', durationMs: 1 };
  };
  const baseline = await collectBaseline({ runner });
  assert.equal(baseline.ok, true);
  assert.ok(calls.some((call) => call.join(' ') === 'node --test tests/parte1.test.mjs'));
  assert.ok(baseline.commands.git_head.output.startsWith('git rev-parse'));
});

test('registro de evidências contém EV-01 a EV-21 e sonda cenários da SPEC', async () => {
  assert.equal(listEvidenceIds().length, 21);
  const result = await runEvidenceProbe('EV-19');
  assert.equal(result.scenarios, 15);
  assert.equal(result.section_4_2, true);
});

test('verificação integrada sempre invoca primeiro o comando obrigatório', async () => {
  const calls = [];
  const runner = async (command, args) => {
    calls.push([command, ...args]);
    const joined = [command, ...args].join(' ');
    let stdout = '✔ pass';
    if (joined.includes('unittest')) stdout = 'OK';
    if (joined.includes('verificar_plano')) stdout = 'Plano conforme';
    if (joined.includes('gerar_rastreabilidade')) stdout = 'Rastreabilidade sincronizada';
    if (joined.includes('verificar_rastreabilidade')) stdout = 'Rastreabilidade conforme';
    return { exitCode: 0, stdout, stderr: '', durationMs: 1 };
  };
  const result = await verifyProject({ runner });
  assert.equal(result.ok, true);
  assert.deepEqual(calls[0], ['node', '--test', 'tests/parte1.test.mjs']);
});

test('validador UAT não confunde completude estrutural com autoridade', () => {
  const base = {
    casos: [{ id: 'UAT-1', requisito: 'R1', precondicao: 'p', passos: ['x'], esperado: 'y', observado: 'ok', aprovado: 'S' }]
  };
  const unsigned = validateUatDocument(base, { requiredCaseIds: ['UAT-1'] });
  assert.equal(unsigned.state, 'PRONTO_PARA_ASSINATURA');
  assert.match(unsigned.authority_note, /não autentica/);
  const signed = validateUatDocument({ ...base, assinatura: { responsavel: 'Davi Sermenho' } });
  assert.equal(signed.state, 'ESTRUTURALMENTE_ASSINADO');
  assert.equal(validateUatDocument({ casos: [] }, { requiredCaseIds: ['UAT-1'] }).ok, false);
});

test('sincronização Gherkin extrai exatamente os cenários normativos e é idempotente', async () => {
  const extracted = extractGherkin('x\n```gherkin\n# language: pt\n@R1\nCenário: Um\n```\n');
  assert.equal(extracted.scenarios, 1);
  assert.deepEqual(extracted.tags, ['@R1']);
  const temporary = await mkdtemp(path.join(os.tmpdir(), 'cepraea-gherkin-'));
  const specPath = path.join(temporary, 'spec.md');
  const outputPath = path.join(temporary, 'a.feature');
  await writeFile(specPath, '```gherkin\n# language: pt\nCenário: Um\n```\n');
  await synchronizeGherkin({ specPath, outputPath, write: true });
  assert.equal((await synchronizeGherkin({ specPath, outputPath })).ok, true);
});

test('métricas usam percentil nearest-rank, limites e hashes explícitos', () => {
  const samples = Array.from({ length: 100 }, (_, index) => index + 1);
  const latency = measureLatency(samples);
  assert.equal(latency.p95_ms, 95);
  assert.equal(latency.max_ms, 100);
  assert.equal(latency.ok, true);
  assert.equal(measureStorage(1024, { lances: 2 }).ok, true);
  assert.equal(measureIntegrity(Buffer.from('a'), Buffer.from('a')).ok, true);
  assert.equal(measureIntegrity(Buffer.from('a'), Buffer.from('b')).ok, false);
});

test('execução registrada: exige ação existente, commit resolvível e evidência existente (R04/R05)', async () => {
  const temporary = await mkdtemp(path.join(os.tmpdir(), 'cepraea-exec-'));
  const base = JSON.parse(await readFile(new URL('../docs/RASTREABILIDADE.json', import.meta.url), 'utf8'));
  const head = (await import('node:child_process')).execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const run = async (execucao) => {
    const tracePath = path.join(temporary, `t-${Math.random()}.json`);
    await writeFile(tracePath, JSON.stringify({ ...base, execucao }));
    return verifyTraceability({ tracePath });
  };
  const ok = { acao: '0.1.1', estado: 'CONCLUIDA', commit: head, evidencias: ['docs/EVIDENCIAS/ACT-0.1/baseline.json'] };
  assert.equal((await run([ok])).ok, true);
  assert.ok((await run([{ ...ok, acao: '9.9.9' }])).violations.some((v) => v.includes('ação desconhecida')));
  assert.ok((await run([{ ...ok, commit: '0'.repeat(40) }])).violations.some((v) => v.includes('commit inexistente')));
  assert.ok((await run([{ ...ok, evidencias: ['docs/EVIDENCIAS/nao-existe.json'] }])).violations.some((v) => v.includes('evidência inexistente')));
  assert.ok((await run([{ ...ok, evidencias: [] }])).violations.some((v) => v.includes('sem evidência')));
});

test('geração Markdown inclui a seção de execução', () => {
  const md = renderTraceability({
    schema_version: '1', documento: 'P', requisitos_automacao: [], gaps: [], scripts: [], scripts_condicionais: [],
    politica_modos: { modo_padrao: 'ASSISTIDA' },
    execucao: [{ acao: '0.1.1', estado: 'CONCLUIDA', commit: 'abc1234', evidencias: ['x.json'] }]
  });
  assert.match(md, /Execução registrada/);
  assert.match(md, /0\.1\.1/);
});
