#!/usr/bin/env node
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { isMain, parseCli, sha256, stableStringify } from './lib/core.mjs';

export function measureLatency(samples, { expectedCount = 100, p95LimitMs = 200, maxLimitMs = 500 } = {}) {
  if (!Array.isArray(samples) || samples.some((value) => !Number.isFinite(value) || value < 0)) throw new Error('Amostras de latência inválidas.');
  const sorted = [...samples].sort((a, b) => a - b);
  const p95 = sorted.length ? sorted[Math.ceil(sorted.length * 0.95) - 1] : null;
  const maximum = sorted.length ? sorted.at(-1) : null;
  return {
    ok: sorted.length === expectedCount && p95 <= p95LimitMs && maximum <= maxLimitMs,
    count: sorted.length,
    expected_count: expectedCount,
    p95_ms: p95,
    max_ms: maximum,
    limits: { p95_ms: p95LimitMs, max_ms: maxLimitMs }
  };
}

export function measureStorage(sizeBytes, counts, { limitBytes = 50 * 1024 * 1024 } = {}) {
  if (!Number.isInteger(sizeBytes) || sizeBytes < 0) throw new Error('Tamanho inválido.');
  if (!counts || typeof counts !== 'object' || Array.isArray(counts)) throw new Error('Contagens inválidas.');
  return { ok: sizeBytes <= limitBytes, size_bytes: sizeBytes, limit_bytes: limitBytes, counts };
}

export function measureIntegrity(beforeContent, afterContent) {
  const before = sha256(beforeContent);
  const after = sha256(afterContent);
  return { ok: before === after, before_sha256: before, after_sha256: after };
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  const mode = options._[0];
  if (options.help || !mode) {
    console.log('Uso: node scripts/medir_requisitos.mjs latency --input amostras.json | storage --file banco --counts contagens.json | integrity --before arquivo --after arquivo');
    process.exitCode = options.help ? 0 : 2;
    return;
  }
  let result;
  if (mode === 'latency') {
    const parsed = JSON.parse(await readFile(path.resolve(options.input), 'utf8'));
    result = measureLatency(parsed.samples_ms || parsed, {
      expectedCount: Number(options.count || 100),
      p95LimitMs: Number(options['p95-limit'] || 200),
      maxLimitMs: Number(options['max-limit'] || 500)
    });
  } else if (mode === 'storage') {
    const info = await stat(path.resolve(options.file));
    const counts = JSON.parse(await readFile(path.resolve(options.counts), 'utf8'));
    result = measureStorage(info.size, counts, { limitBytes: Number(options.limit || 50 * 1024 * 1024) });
  } else if (mode === 'integrity') {
    result = measureIntegrity(await readFile(path.resolve(options.before)), await readFile(path.resolve(options.after)));
  } else {
    throw new Error(`Modo desconhecido: ${mode}`);
  }
  console.log(stableStringify(result).trimEnd());
  process.exitCode = result.ok ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
