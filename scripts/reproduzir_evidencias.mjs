#!/usr/bin/env node
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { REPO_ROOT, isMain, parseCli, runCommand, stableStringify, writeTextAtomic } from './lib/core.mjs';

const EVIDENCE_IDS = Array.from({ length: 21 }, (_, index) => `EV-${String(index + 1).padStart(2, '0')}`);

export function listEvidenceIds() {
  return [...EVIDENCE_IDS];
}

async function read(relativePath) {
  return readFile(path.join(REPO_ROOT, relativePath), 'utf8');
}

function matchingLines(text, regex) {
  return text.split('\n').map((line, index) => ({ line: index + 1, text: line })).filter(({ text: line }) => regex.test(line));
}

const SERVER_PROBE = String.raw`
import http.client, json, tempfile, threading
from pathlib import Path
from server import CepraeaHandler, ThreadingTCPServer
import sys

ev = sys.argv[1]
tmp = tempfile.TemporaryDirectory()
sentinel = Path(tmp.name) / 'fora-da-allowlist.txt'
sentinel.write_text('CEPRAEA_SENTINEL', encoding='utf-8')
httpd = ThreadingTCPServer(('127.0.0.1', 0), CepraeaHandler)
thread = threading.Thread(target=httpd.serve_forever, daemon=True)
thread.start()
conn = http.client.HTTPConnection('127.0.0.1', httpd.server_address[1], timeout=3)
out = {'ev': ev}
try:
    if ev == 'EV-04':
        from urllib.parse import quote
        conn.request('GET', '/api/video?path=' + quote(str(sentinel)))
        response = conn.getresponse()
        body = response.read().decode('utf-8', 'replace')
        out.update(status=response.status, sentinel_exposed='CEPRAEA_SENTINEL' in body)
    elif ev in ('EV-05', 'EV-06'):
        headers = {'Range': 'bytes=abc-' if ev == 'EV-05' else 'bytes=500-600'}
        from urllib.parse import quote
        conn.request('GET', '/api/video?path=' + quote(str(sentinel)), headers=headers)
        response = conn.getresponse()
        body = response.read()
        out.update(status=response.status, body_length=len(body), content_range=response.getheader('Content-Range'))
    else:
        conn.request('POST', '/api/downloads', body=b'{nao-json', headers={'Content-Length': '9', 'Content-Type': 'application/json'})
        response = conn.getresponse()
        out.update(status=response.status, body=response.read().decode('utf-8', 'replace'))
except Exception as exc:
    out.update(connection_error=type(exc).__name__)
finally:
    conn.close()
    httpd.shutdown()
    httpd.server_close()
    tmp.cleanup()
print(json.dumps(out, sort_keys=True))
`;

async function serverProbe(id, runner) {
  const result = await runner('python3', ['-c', SERVER_PROBE, id], { cwd: REPO_ROOT, env: { PYTHONDONTWRITEBYTECODE: '1', CEPRAEA_NO_BROWSER: '1' } });
  const lastLine = result.stdout.trim().split('\n').at(-1);
  if (!lastLine) return { exit_code: result.exitCode, error: result.stderr.trim() };
  try { return { exit_code: result.exitCode, ...JSON.parse(lastLine) }; }
  catch { return { exit_code: result.exitCode, output: lastLine, error: result.stderr.trim() }; }
}

export async function runEvidenceProbe(id, { runner = runCommand } = {}) {
  if (!EVIDENCE_IDS.includes(id)) throw new Error(`Evidência desconhecida: ${id}`);
  if (['EV-04', 'EV-05', 'EV-06', 'EV-07'].includes(id)) return serverProbe(id, runner);
  const app = ['EV-03', 'EV-10', 'EV-11', 'EV-12', 'EV-13', 'EV-14', 'EV-18'].includes(id) ? await read('src/js/app.js') : '';
  switch (id) {
    case 'EV-01': {
      const js = await runner('node', ['--test', 'tests/parte1.test.mjs'], { cwd: REPO_ROOT });
      const py = await runner('python3', ['-m', 'unittest', 'tests/test_server.py', '-v'], { cwd: REPO_ROOT, env: { PYTHONDONTWRITEBYTECODE: '1' } });
      const jsObserved = /pass|✔/.test(`${js.stdout}${js.stderr}`);
      const pythonObserved = /\bOK\b/.test(`${py.stdout}${py.stderr}`);
      return { exit_code: js.exitCode === 0 && py.exitCode === 0 && jsObserved && pythonObserved ? 0 : 1, js_exit: js.exitCode, python_exit: py.exitCode, js_observed: jsObserved, python_observed: pythonObserved };
    }
    case 'EV-02': {
      const result = await runner('node', ['-e', "import('./src/js/utils.js').then(u=>console.log(JSON.stringify(u.validateInterval(100,1300,1200))))"], { cwd: REPO_ROOT });
      const value = result.stdout.trim();
      return { exit_code: result.exitCode === 0 && value ? 0 : 1, value, error: value ? null : 'Saída esperada ausente.' };
    }
    case 'EV-03': return { matches: matchingLines(app, /7200|duracao_total_segundos/) };
    case 'EV-08': {
      const result = await runner('node', ['-e', "import('./src/js/utils.js').then(u=>console.log(JSON.stringify(u.buildDownloadBatchPayload('https://youtu.be/dQw4w9WgXcQ','','full',[]).payload?.output_dir)))"], { cwd: REPO_ROOT });
      const outputDir = result.stdout.trim();
      return { exit_code: result.exitCode === 0 && outputDir ? 0 : 1, output_dir: outputDir, error: outputDir ? null : 'Saída esperada ausente.' };
    }
    case 'EV-09': {
      const html = await read('src/index.html');
      const youtube = await read('src/js/youtube.js');
      return { html_external: matchingLines(html, /https?:\/\//), youtube_external: matchingLines(youtube, /https?:\/\//) };
    }
    case 'EV-10': return { inner_html: matchingLines(app, /innerHTML/), escape_occurrences: (await read('src/js/utils.js')).match(/escape/gi)?.length || 0 };
    case 'EV-11': return { storage_removes_blob: (await read('src/js/storage.js')).includes('delete clean.blobUrl'), simulated_mode: app.includes("mode: 'SIMULATED'") };
    case 'EV-12': return { app_schema: app.includes('CEPRAEA_PARTE1_v1.0'), docs_schema: `${await read('docs/DATA_CONTRACTS.md')}\n${await read('docs/SPEC_PARTE1_INGESTAO.md')}`.includes('CEPRAEA_PARTE1_v1.0') };
    case 'EV-13': return { spec_mentions_download: /yt-dlp|download|drive/i.test(`${await read('docs/SPEC_PARTE1_INGESTAO.md')}\n${await read('CLAUDE.md')}`), implementation_mentions_download: /download/i.test(app) };
    case 'EV-14': return { mode: matchingLines(app, /mode:/), save_guard: matchingLines(app, /saveIntervaloDeJogo|activeFonteId/) };
    case 'EV-15': return { claude: (await read('CLAUDE.md')).includes('SPEC_VIDEO'), agents: (await read('AGENTS.md')).includes('SPEC_VIDEO'), readme: (await read('README.md')).includes('SPEC_VIDEO') };
    case 'EV-16': {
      const files = await runner('git', ['ls-files'], { cwd: REPO_ROOT });
      const list = files.stdout.split('\n');
      return { feature_files: list.filter((file) => file.endsWith('.feature')), pycache_files: list.filter((file) => file.includes('__pycache__')) };
    }
    case 'EV-17': {
      const spec = await read('docs/SPEC_VIDEO.md');
      const matrix = spec.match(/### 4\.2[\s\S]*?(?=\n## )/)?.[0] || '';
      return { matrix_rows: (matrix.match(/^\| (?:RF|RNF)-/gm) || []).length, not_implemented: (matrix.match(/Não implementado/g) || []).length, not_measured: (matrix.match(/Não medido/g) || []).length };
    }
    case 'EV-18': return { accept: matchingLines(await read('src/index.html'), /accept=/), drop: matchingLines(app, /dataTransfer/) };
    case 'EV-19': {
      const spec = await read('docs/SPEC_VIDEO.md');
      return { scenarios: (spec.match(/^  Cenário:/gm) || []).length, section_4_2: spec.includes('### 4.2'), section_5_2: spec.includes('### 5.2') };
    }
    case 'EV-20': {
      const status = await runner('git', ['status', '--short'], { cwd: REPO_ROOT });
      const head = await runner('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT });
      return { natureza: 'snapshot_atual; a observação original é histórica', head: head.stdout.trim(), status: status.stdout.trim() };
    }
    case 'EV-21': {
      const verify = await runner('node', ['scripts/verificar_plano.mjs', '--json'], { cwd: REPO_ROOT });
      return { exit_code: verify.exitCode, report: verify.stdout.trim() };
    }
    default: throw new Error(`Sonda não implementada: ${id}`);
  }
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help || (!options.ev && !options.all && !options.list)) {
    console.log('Uso: node scripts/reproduzir_evidencias.mjs --list | --ev EV-01 | --all [--stage before|after] [--act ACT-x] [--write]');
    process.exitCode = options.help ? 0 : 2;
    return;
  }
  if (options.list) { console.log(EVIDENCE_IDS.join('\n')); return; }
  const ids = options.all ? EVIDENCE_IDS : String(options.ev).split(',');
  const results = {};
  for (const id of ids) results[id] = await runEvidenceProbe(id.trim());
  const document = { schema_version: '1.0.0', stage: options.stage || 'current', act: options.act || null, results };
  const output = stableStringify(document);
  if (options.write) {
    if (!options.act || !/^ACT-/.test(options.act)) throw new Error('--write exige --act ACT-x.');
    const file = path.join(REPO_ROOT, 'docs/EVIDENCIAS', options.act, `evidencias-${options.stage || 'current'}.json`);
    await writeTextAtomic(file, output);
  }
  console.log(output.trimEnd());
  const failed = Object.values(results).some((result) => result.exit_code !== undefined && result.exit_code !== 0);
  process.exitCode = failed ? 1 : 0;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
