#!/usr/bin/env node
import path from 'node:path';
import { REPO_ROOT, isMain, parseCli, runCommand, sha256, stableStringify, writeTextAtomic } from './lib/core.mjs';

const BASELINE_COMMANDS = [
  ['git_head', 'git', ['rev-parse', 'HEAD']],
  ['git_status', 'git', ['status', '--short']],
  ['node_version', 'node', ['--version']],
  ['python_version', 'python3', ['--version']],
  ['ffmpeg_version', 'ffmpeg', ['-version']],
  ['ytdlp_version', 'yt-dlp', ['--version']],
  ['parte1_tests', 'node', ['--test', 'tests/parte1.test.mjs']],
  ['python_tests', 'python3', ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_*.py', '-v']]
];

export async function collectBaseline({ runner = runCommand, cwd = REPO_ROOT } = {}) {
  const commands = {};
  for (const [id, command, args] of BASELINE_COMMANDS) {
    const result = await runner(command, args, { cwd, env: { PYTHONDONTWRITEBYTECODE: '1' } });
    const firstLineOnly = id.endsWith('_version') || id === 'git_head';
    commands[id] = {
      command: [command, ...args],
      exit_code: result.exitCode,
      output: firstLineOnly ? (result.stdout || result.stderr).split('\n')[0].trim() : `${result.stdout}${result.stderr}`.trim(),
      output_sha256: sha256(`${result.stdout}${result.stderr}`)
    };
  }
  const nodeOutput = commands.parte1_tests.output;
  const pythonOutput = commands.python_tests.output;
  return {
    schema_version: '1.0.0',
    ok: Object.values(commands).every(({ exit_code }) => exit_code === 0)
      && /pass|✔/.test(nodeOutput)
      && /\bOK\b/.test(pythonOutput),
    commands
  };
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help) {
    console.log('Uso: node scripts/coletar_baseline.mjs [--write]');
    return;
  }
  const baseline = await collectBaseline();
  const content = stableStringify(baseline);
  if (options.write) {
    await writeTextAtomic(path.join(REPO_ROOT, 'docs/EVIDENCIAS/ACT-0.1/baseline.json'), content);
  }
  console.log(content.trimEnd());
  process.exitCode = baseline.ok ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
