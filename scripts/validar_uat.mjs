#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { REPO_ROOT, isMain, parseCli, stableStringify } from './lib/core.mjs';

export function validateUatDocument(document, { requiredCaseIds = [] } = {}) {
  const violations = [];
  if (!document || typeof document !== 'object') return { ok: false, state: 'INVALIDO', violations: ['Documento UAT inválido.'] };
  if (!Array.isArray(document.casos)) violations.push('Campo casos deve ser uma lista.');
  const cases = Array.isArray(document.casos) ? document.casos : [];
  const ids = new Set();
  for (const item of cases) {
    if (!item.id) violations.push('Caso sem id.');
    else if (ids.has(item.id)) violations.push(`Caso duplicado: ${item.id}`);
    else ids.add(item.id);
    for (const field of ['requisito', 'precondicao', 'passos', 'esperado']) {
      if (!item[field] || (Array.isArray(item[field]) && item[field].length === 0)) violations.push(`${item.id || 'caso'} sem ${field}.`);
    }
    if (!['S', 'N', 'PENDENTE'].includes(item.aprovado || 'PENDENTE')) violations.push(`${item.id || 'caso'} possui aprovado inválido.`);
    if (item.aprovado !== 'PENDENTE' && !String(item.observado || '').trim()) violations.push(`${item.id || 'caso'} concluído sem resultado observado.`);
  }
  for (const id of requiredCaseIds) if (!ids.has(id)) violations.push(`Caso obrigatório ausente: ${id}`);
  const pending = cases.filter((item) => (item.aprovado || 'PENDENTE') === 'PENDENTE').length;
  const rejected = cases.filter((item) => item.aprovado === 'N').length;
  let state = 'INVALIDO';
  if (violations.length === 0) {
    if (pending > 0) state = 'EM_EXECUCAO';
    else if (rejected > 0) state = 'REPROVADO';
    else state = document.assinatura?.responsavel === 'Davi Sermenho' ? 'ESTRUTURALMENTE_ASSINADO' : 'PRONTO_PARA_ASSINATURA';
  }
  return {
    ok: violations.length === 0,
    state,
    authority_note: 'O script verifica estrutura; não autentica nem concede aceite em nome de Davi.',
    total: cases.length,
    pending,
    rejected,
    violations
  };
}

async function loadUat(filePath) {
  const content = await readFile(filePath, 'utf8');
  if (filePath.endsWith('.json')) return JSON.parse(content);
  const block = content.match(/```json\s*([\s\S]*?)```/);
  if (!block) throw new Error('Documento Markdown sem bloco JSON de UAT.');
  return JSON.parse(block[1]);
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help || !options.file) {
    console.log('Uso: node scripts/validar_uat.mjs --file docs/UAT_PARTE1.md [--required ID1,ID2] [--json]');
    process.exitCode = options.help ? 0 : 2;
    return;
  }
  const result = validateUatDocument(await loadUat(path.resolve(options.file)), {
    requiredCaseIds: options.required ? String(options.required).split(',') : []
  });
  if (options.json) console.log(stableStringify(result).trimEnd());
  else console.log(`${result.state}: ${result.total} casos; ${result.pending} pendentes; ${result.rejected} reprovados.`);
  if (result.violations.length) console.error(`- ${result.violations.join('\n- ')}`);
  process.exitCode = result.ok ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
