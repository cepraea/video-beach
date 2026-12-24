#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { REPO_ROOT, isMain, parseCli, readJson, selectorMatchesAny, stableStringify } from './lib/core.mjs';
import { extractPlanActions, classifyAction } from './verificar_plano.mjs';

function commitExists(repoRoot, hash) {
  return new Promise((resolve) => {
    if (!/^[0-9a-f]{7,40}$/i.test(String(hash))) { resolve(false); return; }
    execFile('git', ['cat-file', '-e', `${hash}^{commit}`], { cwd: repoRoot }, (error) => resolve(!error));
  });
}

async function exists(filePath) {
  try { await access(filePath); return true; } catch { return false; }
}

export async function verifyTraceability({
  tracePath = path.join(REPO_ROOT, 'docs/RASTREABILIDADE.json'),
  planPath = path.join(REPO_ROOT, 'plano-operacional.md'),
  repoRoot = REPO_ROOT
} = {}) {
  const trace = await readJson(tracePath);
  const plan = await readFile(planPath, 'utf8');
  const actions = extractPlanActions(plan);
  const knownActions = new Set(actions);
  const normalizeAction = (value) => String(value).replace(/^ACT-/, '');
  const violations = [];
  const knownEvidence = new Set((trace.evidencias || []).map(({ id }) => id));
  for (let n = 1; n <= 21; n += 1) knownEvidence.add(`EV-${String(n).padStart(2, '0')}`);
  const knownTests = new Set((trace.testes_automacao || []).map(({ id }) => id));

  for (const script of trace.scripts || []) {
    const scriptPath = path.join(repoRoot, script.arquivo);
    if (!(await exists(scriptPath))) {
      violations.push(`${script.id}: arquivo inexistente ${script.arquivo}`);
      continue;
    }
    const source = await readFile(scriptPath, 'utf8');
    for (const functionName of script.funcoes || []) {
      if (!new RegExp(`export\\s+(?:async\\s+)?function\\s+${functionName}\\b`).test(source)) {
        violations.push(`${script.id}: função exportada não encontrada: ${functionName}`);
      }
    }
    if (!script.necessidade) violations.push(`${script.id}: necessidade ausente`);
    if (!(script.acoes || []).some((selector) => actions.some((action) => selectorMatchesAny([selector], action)))) {
      violations.push(`${script.id}: nenhum seletor de ação corresponde ao plano`);
    }
    for (const testId of script.testes || []) if (!knownTests.has(testId)) violations.push(`${script.id}: teste desconhecido ${testId}`);
    for (const evidenceId of script.evidencias || []) if (!knownEvidence.has(evidenceId)) violations.push(`${script.id}: evidência desconhecida ${evidenceId}`);
  }

  for (const test of trace.testes_automacao || []) {
    if (!(await exists(path.join(repoRoot, test.arquivo)))) violations.push(`${test.id}: arquivo de teste inexistente ${test.arquivo}`);
  }

  const automaticActions = actions.filter((action) => classifyAction(action, trace.politica_modos) === 'AUTOMATICA');
  for (const action of automaticActions) {
    const mapped = (trace.scripts || []).some((script) => selectorMatchesAny(script.acoes || [], action));
    if (!mapped) violations.push(`Ação automática sem script: ${action}`);
  }

  for (const item of trace.execucao || []) {
    const label = `execução ${item.acao}`;
    if (!knownActions.has(normalizeAction(item.acao))) violations.push(`${label}: ação desconhecida ${item.acao}`);
    if (!(await commitExists(repoRoot, item.commit))) violations.push(`${label}: commit inexistente ${item.commit}`);
    if (!(item.evidencias || []).length) violations.push(`${label}: sem evidência`);
    for (const evidence of item.evidencias || []) {
      if (!(await exists(path.join(repoRoot, evidence)))) violations.push(`${label}: evidência inexistente ${evidence}`);
    }
  }

  for (const gap of trace.gaps || []) {
    if (!(gap.acoes || []).length || !(gap.evidencias || []).length) violations.push(`${gap.id}: GAP sem ação ou evidência`);
    for (const action of gap.acoes || []) if (!knownActions.has(normalizeAction(action))) violations.push(`${gap.id}: ação desconhecida ${action}`);
  }
  for (const requirement of trace.requisitos_automacao || []) {
    if (!(requirement.acoes || []).length) violations.push(`${requirement.id}: requisito sem ação`);
    for (const action of requirement.acoes || []) if (!knownActions.has(normalizeAction(action))) violations.push(`${requirement.id}: ação desconhecida ${action}`);
  }

  return {
    ok: violations.length === 0,
    scripts: trace.scripts?.length || 0,
    functions: (trace.scripts || []).reduce((total, script) => total + (script.funcoes?.length || 0), 0),
    actions: actions.length,
    automaticActions: automaticActions.length,
    executed: (trace.execucao || []).length,
    violations
  };
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help) {
    console.log('Uso: node scripts/verificar_rastreabilidade.mjs [--json] [--script SCR-ID]');
    return;
  }
  const trace = await readJson(path.join(REPO_ROOT, 'docs/RASTREABILIDADE.json'));
  if (options.script) {
    const script = trace.scripts.find(({ id }) => id === options.script);
    if (!script) { console.error(`Script desconhecido: ${options.script}`); process.exitCode = 1; return; }
    console.log(stableStringify(script).trimEnd());
    return;
  }
  const result = await verifyTraceability();
  if (options.json) console.log(stableStringify(result).trimEnd());
  else if (result.ok) console.log(`Rastreabilidade conforme: ${result.scripts} scripts, ${result.functions} funções, ${result.actions} ações.`);
  else console.error(`Rastreabilidade não conforme:\n- ${result.violations.join('\n- ')}`);
  process.exitCode = result.ok ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
