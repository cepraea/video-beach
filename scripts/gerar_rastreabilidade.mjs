#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { REPO_ROOT, isMain, parseCli, readJson, sha256, writeTextAtomic } from './lib/core.mjs';

export function renderTraceability(trace) {
  const lines = [
    '# Rastreabilidade operacional',
    '',
    '> Arquivo gerado por `node scripts/gerar_rastreabilidade.mjs --write` a partir de `docs/RASTREABILIDADE.json`. Não editar manualmente.',
    '',
    `- Schema: \`${trace.schema_version}\``,
    `- Documento: \`${trace.documento}\``,
    '',
    '## Requisitos de automação',
    '',
    '| ID | Necessidade | Origem | Ações |',
    '| --- | --- | --- | --- |'
  ];
  for (const item of trace.requisitos_automacao || []) {
    lines.push(`| ${item.id} | ${item.necessidade} | ${item.origem} | ${item.acoes.join(', ')} |`);
  }
  lines.push('', '## Lacunas e evidências', '', '| GAP | Descrição | Evidências | Ações |', '| --- | --- | --- | --- |');
  for (const item of trace.gaps || []) lines.push(`| ${item.id} | ${item.descricao} | ${item.evidencias.join(', ')} | ${item.acoes.join(', ')} |`);
  lines.push('', '## Scripts', '', '| ID | Arquivo | Necessidade | Funções | Ações | Testes | Evidências |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const script of trace.scripts || []) {
    lines.push(`| ${script.id} | \`${script.arquivo}\` | ${script.necessidade} | ${script.funcoes.map((name) => `\`${name}\``).join(', ')} | ${script.acoes.join(', ')} | ${script.testes.join(', ')} | ${script.evidencias.join(', ')} |`);
  }
  lines.push('', '## Política de execução', '', `Modo padrão: **${trace.politica_modos.modo_padrao}**.`, '');
  for (const [key, values] of Object.entries(trace.politica_modos)) {
    if (key === 'modo_padrao') continue;
    lines.push(`- **${key.toUpperCase()}**: ${values.map((value) => `\`${value}\``).join(', ')}`);
  }
  lines.push('', '## Execução registrada', '', '| Ação | Estado | Commit | Evidências |', '| --- | --- | --- | --- |');
  for (const item of trace.execucao || []) lines.push(`| ${item.acao} | ${item.estado} | \`${String(item.commit).slice(0, 7)}\` | ${(item.evidencias || []).map((value) => `\`${value}\``).join(', ')} |`);
  lines.push('', '## Scripts condicionais', '', '| Arquivo | Gate | Estado |', '| --- | --- | --- |');
  for (const item of trace.scripts_condicionais || []) lines.push(`| \`${item.arquivo}\` | ${item.gate} | ${item.estado} |`);
  return `${lines.join('\n')}\n`;
}

export async function checkOrWriteTraceability({
  tracePath = path.join(REPO_ROOT, 'docs/RASTREABILIDADE.json'),
  outputPath = path.join(REPO_ROOT, 'docs/RASTREABILIDADE.md'),
  write = false
} = {}) {
  const trace = await readJson(tracePath);
  const rendered = renderTraceability(trace);
  if (write) {
    await writeTextAtomic(outputPath, rendered);
    return { ok: true, changed: true, sha256: sha256(rendered), outputPath };
  }
  let current = '';
  try { current = await readFile(outputPath, 'utf8'); } catch {}
  return { ok: current === rendered, changed: current !== rendered, sha256: sha256(rendered), outputPath };
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help || (!options.write && !options.check)) {
    console.log('Uso: node scripts/gerar_rastreabilidade.mjs --check|--write');
    process.exitCode = options.help ? 0 : 2;
    return;
  }
  const result = await checkOrWriteTraceability({ write: Boolean(options.write) });
  if (options.write) console.log(`Rastreabilidade gerada: ${result.sha256}`);
  else if (result.ok) console.log(`Rastreabilidade sincronizada: ${result.sha256}`);
  else console.error('docs/RASTREABILIDADE.md diverge da fonte canônica. Execute com --write.');
  process.exitCode = result.ok ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
