#!/usr/bin/env node
import path from 'node:path';
import { REPO_ROOT, ensureInside, isMain, parseCli, runCommand, sha256, stableStringify, writeTextAtomic } from './lib/core.mjs';

const VALID_STAGES = new Set(['red', 'green', 'verify', 'baseline', 'control']);

export async function executeWithEvidence({
  act,
  stage,
  command,
  args = [],
  expect = 'success',
  write = false,
  evidenceRoot = path.join(REPO_ROOT, 'docs/EVIDENCIAS'),
  cwd = REPO_ROOT,
  runner = runCommand
}) {
  if (!/^ACT-\d+\.\d+(?:\.\d+|\.[a-d])?$/.test(act || '')) throw new Error('Identificador ACT inválido.');
  if (!VALID_STAGES.has(stage)) throw new Error(`Etapa inválida: ${stage}`);
  if (!command) throw new Error('Comando ausente.');
  if (!['success', 'failure'].includes(expect)) throw new Error(`Expectativa inválida: ${expect}`);
  const git = await runner('git', ['rev-parse', 'HEAD'], { cwd });
  const result = await runner(command, args, { cwd });
  const observed = result.exitCode === 0 ? 'success' : 'failure';
  const manifest = {
    schema_version: '1.0.0',
    act,
    stage,
    expected: expect,
    observed,
    matched: observed === expect,
    revision: git.exitCode === 0 ? git.stdout.trim() : null,
    command: [command, ...args],
    exit_code: result.exitCode,
    stdout_sha256: sha256(result.stdout),
    stderr_sha256: sha256(result.stderr),
    duration_ms: result.durationMs
  };
  if (write) {
    const actionDir = ensureInside(evidenceRoot, path.join(evidenceRoot, act));
    await writeTextAtomic(path.join(actionDir, `${stage}.log`), `${result.stdout}${result.stderr}`);
    await writeTextAtomic(path.join(actionDir, `${stage}.json`), stableStringify(manifest));
  }
  return { ...manifest, stdout: result.stdout, stderr: result.stderr };
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help || !options.command?.length) {
    console.log('Uso: node scripts/executar_com_evidencia.mjs --act ACT-x.y.z --stage red|green|verify --expect success|failure [--write] -- comando args...');
    process.exitCode = options.help ? 0 : 2;
    return;
  }
  const [command, ...args] = options.command;
  const result = await executeWithEvidence({
    act: options.act,
    stage: options.stage,
    expect: options.expect || 'success',
    write: Boolean(options.write),
    command,
    args
  });
  console.log(stableStringify({ ...result, stdout: undefined, stderr: undefined }).trimEnd());
  process.exitCode = result.matched ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
