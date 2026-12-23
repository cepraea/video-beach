#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { REPO_ROOT, isMain, parseCli, sha256, writeTextAtomic } from './lib/core.mjs';

export function extractGherkin(specText) {
  const block = specText.match(/```gherkin\s*([\s\S]*?)```/);
  if (!block) throw new Error('Bloco Gherkin não encontrado na especificação.');
  const content = `${block[1].trim()}\n`;
  const scenarios = (content.match(/^\s*Cenário:/gm) || []).length;
  const tags = [...content.matchAll(/^\s*(@[^\n]+)$/gm)].flatMap((match) => match[1].trim().split(/\s+/));
  return { content, scenarios, tags };
}

export async function synchronizeGherkin({
  specPath = path.join(REPO_ROOT, 'docs/SPEC_VIDEO.md'),
  outputPath = path.join(REPO_ROOT, 'features/spec-video.feature'),
  write = false
} = {}) {
  const extracted = extractGherkin(await readFile(specPath, 'utf8'));
  let current = '';
  try { current = await readFile(outputPath, 'utf8'); } catch {}
  if (write) await writeTextAtomic(outputPath, extracted.content);
  return {
    ok: write || current === extracted.content,
    changed: current !== extracted.content,
    scenarios: extracted.scenarios,
    tags: extracted.tags,
    sha256: sha256(extracted.content)
  };
}

async function main() {
  const options = parseCli(process.argv.slice(2));
  if (options.help || (!options.check && !options.write)) {
    console.log('Uso: node scripts/sincronizar_gherkin.mjs --check|--write');
    process.exitCode = options.help ? 0 : 2;
    return;
  }
  const result = await synchronizeGherkin({ write: Boolean(options.write) });
  console.log(`${result.ok ? 'OK' : 'DIVERGENTE'}: ${result.scenarios} cenários, hash ${result.sha256}`);
  process.exitCode = result.ok ? 0 : 1;
}

if (isMain(import.meta.url)) main().catch((error) => { console.error(error.stack || error); process.exitCode = 2; });
