#!/usr/bin/env node
import { REPO_ROOT, isMain, parseCli, runCommand, stableStringify } from './lib/core.mjs';

const CHECKS = [
  { id: 'parte1_obrigatorio', command: 'node', args: ['--test', 'tests/parte1.test.mjs'], output: /pass|✔/ },
  { id: 'node_completo', command: 'node', args: ['--test', '--test-isolation=none'], output: /pass|✔/ },
  { id: 'python_completo', command: 'python3', args: ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_*.py', '-v'], output: /\bOK\b/ },
  { id: 'plano', command: 'node', args: ['scripts/verificar_plano.mjs'], output: /Plano conforme/ },
  { id: 'rastreabilidade_gerada', command: 'node', args: ['scripts/gerar_rastreabilidade.mjs', '--check'], output: /Rastreabilidade sincronizada/ },
  { id: 'rastreabilidade', command: 'node', args: ['scripts/verificar_rastreabilidade.mjs'], output: /Rastreabilidade conforme/ }
];

export async function verifyProject({ runner = runCommand, cwd = REPO_ROOT } = {}) {
  const checks = [];
  for (const check of CHECKS) {
    const result = await runner(check.command, check.args, { cwd, env: { PYTHONDONTWRITEBYTECODE: '1' } });
    const combined = `${result.stdout}${result.stderr}`;
    const outputMatched = check.output.test(combined);
    checks.push({ id: check.id, command: check.command, args: check.args, exit_code: result.exitCode, output_matched: outputMatched, stdout: result.stdout, stderr: result.stderr });
  }
  return { ok: checks.every(({ exit_code, output_matched }) => exit_code === 0 && output_matched), checks };
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help) { console.log('Uso: node scripts/verificar_projeto.mjs [--json]'); return; }
  const result = await verifyProject();
  if (options.json) console.log(stableStringify(result).trimEnd());
  else {
    for (const check of result.checks) {
      const marker = check.exit_code === 0 && check.output_matched ? 'OK' : 'FALHA';
      console.log(`[${marker}] ${check.id}`);
      if (check.exit_code !== 0) process.stderr.write(check.stderr || check.stdout);
    }
  }
  process.exitCode = result.ok ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
