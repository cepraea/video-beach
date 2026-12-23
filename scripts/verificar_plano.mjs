#!/usr/bin/env node
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  REPO_ROOT,
  isMain,
  parseCli,
  readJson,
  selectorMatchesAny,
  stableStringify
} from './lib/core.mjs';

const REQUIRED_FRONTMATTER = [
  'id_documento', 'titulo', 'tipo', 'versao', 'estado', 'responsavel',
  'criado_em', 'atualizado_em', 'escopo', 'objetivo', 'descricao'
];

export function extractPlanActions(markdown) {
  const actions = new Set();
  for (const match of markdown.matchAll(/\*\*(\d+\.\d+\.\d+)\*\*/g)) actions.add(match[1]);
  for (const match of markdown.matchAll(/^\|\s*((?:4|5|6)\.\d+)\s*\|/gm)) {
    for (const suffix of ['a', 'b', 'c', 'd']) actions.add(`${match[1]}.${suffix}`);
  }
  return [...actions].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function classifyAction(actionId, policy) {
  const groups = [
    ['AUTOMATICA', policy.automaticas || []],
    ['HUMANA', policy.humanas || []],
    ['CONDICIONAL', policy.condicionais || []]
  ];
  const matches = groups.filter(([, selectors]) => selectorMatchesAny(selectors, actionId));
  if (matches.length > 1) {
    throw new Error(`Ação ${actionId} possui modos conflitantes: ${matches.map(([mode]) => mode).join(', ')}`);
  }
  return matches[0]?.[0] || policy.modo_padrao || 'ASSISTIDA';
}

function extractFrontmatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;
  const keys = new Set();
  for (const line of match[1].split('\n')) {
    const key = line.match(/^([a-z_]+):/i)?.[1];
    if (key) keys.add(key);
  }
  return { raw: match[1], keys };
}

async function pathExists(filePath) {
  try { await access(filePath); return true; } catch { return false; }
}

export async function verifyPlan({
  planPath = path.join(REPO_ROOT, 'plano-operacional.md'),
  tracePath = path.join(REPO_ROOT, 'docs/RASTREABILIDADE.json'),
  repoRoot = REPO_ROOT
} = {}) {
  const markdown = await readFile(planPath, 'utf8');
  const trace = await readJson(tracePath);
  const violations = [];
  const frontmatter = extractFrontmatter(markdown);
  if (!frontmatter) {
    violations.push('Frontmatter YAML ausente.');
  } else {
    for (const key of REQUIRED_FRONTMATTER) {
      if (!frontmatter.keys.has(key)) violations.push(`Chave obrigatória ausente no frontmatter: ${key}`);
    }
  }

  const actions = extractPlanActions(markdown);
  if (actions.length === 0) violations.push('Nenhuma ação foi encontrada no plano.');
  const modes = {};
  for (const action of actions) {
    try { modes[action] = classifyAction(action, trace.politica_modos); }
    catch (error) { violations.push(error.message); }
  }

  for (const script of trace.scripts || []) {
    if (!(await pathExists(path.join(repoRoot, script.arquivo)))) {
      violations.push(`Script rastreado não existe: ${script.arquivo}`);
    }
  }

  const links = [...markdown.matchAll(/\]\((\/[^)]+)\)/g)].map((match) => match[1].split('#')[0]);
  for (const link of new Set(links)) {
    if (!(await pathExists(path.join(repoRoot, link.slice(1))))) violations.push(`Link local inexistente: ${link}`);
  }

  for (const required of ['REQ-AUT-001', 'G14', 'EV-21', 'AUTOMATICA', 'ASSISTIDA', 'HUMANA', 'CONDICIONAL']) {
    if (!markdown.includes(required)) violations.push(`Instrução operacional ausente no plano: ${required}`);
  }

  return {
    ok: violations.length === 0,
    plan: path.relative(repoRoot, planPath),
    actionCount: actions.length,
    modeCounts: Object.values(modes).reduce((counts, mode) => ({ ...counts, [mode]: (counts[mode] || 0) + 1 }), {}),
    actions,
    modes,
    violations
  };
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help) {
    console.log('Uso: node scripts/verificar_plano.mjs [--json] [--plan caminho] [--trace caminho]');
    return;
  }
  const result = await verifyPlan({
    planPath: options.plan ? path.resolve(options.plan) : undefined,
    tracePath: options.trace ? path.resolve(options.trace) : undefined
  });
  if (options.json) console.log(stableStringify(result).trimEnd());
  else if (result.ok) console.log(`Plano conforme: ${result.actionCount} ações classificadas.`);
  else console.error(`Plano não conforme:\n- ${result.violations.join('\n- ')}`);
  process.exitCode = result.ok ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
