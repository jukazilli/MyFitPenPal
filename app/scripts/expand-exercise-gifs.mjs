import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const req = createRequire(import.meta.url);
const sharp = req('C:/projetos/7venbox/packages/media/node_modules/sharp');

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scratchDir =
  'C:/Users/juliano.pedroso/.gemini/antigravity/brain/3b133223-88cc-4f48-bef3-53703c5a026b/scratch';
const indexFile = path.join(scratchDir, 'gifs-index.tsv');
const matchesFile = path.join(scratchDir, 'new-exercises-matches.json');
const manifestPath = path.join(appDir, 'src', 'exercise-media-manifest.json');
const workDir = path.join(scratchDir, 'gif-expand-work');
const gifDir = path.join(workDir, 'raw');
const webpDir = path.join(workDir, 'webp');

const wranglerBin =
  'C:/projetos/7venbox/node_modules/.pnpm/wrangler@4.177.0_@types+nod_230dcfbe3cde6e041600a28943c62da6/node_modules/wrangler/bin/wrangler.js';
const ZIPS_DIR = 'C:/gifs';
const BUCKETS = ['satortenet-media-prod', 'satortenet-media-test'];
const ACCOUNT_ID = '6ca2864905349d134e36feff229ca022';

async function runPool(items, concurrency, fn) {
  let nextIdx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (true) {
      const idx = nextIdx;
      nextIdx += 1;
      if (idx >= items.length) break;
      await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
}

async function main() {
  const indexLines = fs.readFileSync(indexFile, 'utf8').trim().split(/\r?\n/);
  const zipByPath = new Map();
  for (const line of indexLines) {
    const [zip, entryPath] = line.split('\t');
    zipByPath.set(entryPath, zip);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const matches = JSON.parse(fs.readFileSync(matchesFile, 'utf8'));

  // Add place-jog and treadmill-run (remove duplicate chin-up if same path as assisted-pullup)
  if (matches['chin-up'] === matches['assisted-pullup']) {
    delete matches['chin-up'];
  }
  const jogEntry = indexLines
    .map((l) => l.split('\t'))
    .find(([, p]) => /Place-Jog-\(female\)_Cardio__converted\.gif$/i.test(p));
  if (jogEntry) matches['place-jog'] = jogEntry[1];

  const runEntry = indexLines
    .map((l) => l.split('\t'))
    .find(([, p]) => /Run-on-Treadmill-\(female\)_Cardio_converted\.gif$/i.test(p));
  if (runEntry) matches['treadmill-run'] = runEntry[1];

  const todo = [];
  for (const [id, entryPath] of Object.entries(matches)) {
    if (manifest[id]) continue;
    const zip = zipByPath.get(entryPath);
    if (!zip) {
      console.warn('ZIP not found for:', id, entryPath);
      continue;
    }
    todo.push({ id, entryPath, zip });
  }

  console.log(`Existing: ${Object.keys(manifest).length} | New to process: ${todo.length}`);
  if (todo.length === 0) {
    console.log('Nothing new to process.');
    return;
  }

  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(gifDir, { recursive: true });
  fs.mkdirSync(webpDir, { recursive: true });

  // Group extraction by zip
  const byZip = new Map();
  for (const item of todo) {
    if (!byZip.has(item.zip)) byZip.set(item.zip, []);
    byZip.get(item.zip).push(item);
  }
  const extractPs1 = path.join(workDir, 'extract.ps1');
  const psLines = [
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    '$ErrorActionPreference = "Stop"',
  ];
  for (const [zipName, items] of byZip.entries()) {
    const zipFull = path.join(ZIPS_DIR, zipName).replaceAll('\\', '/');
    psLines.push(`$arch = [System.IO.Compression.ZipFile]::OpenRead('${zipFull}')`);
    for (const item of items) {
      const escEntry = item.entryPath.replaceAll("'", "''");
      const dest = path.join(gifDir, `${item.id}.gif`).replaceAll('\\', '/');
      psLines.push(`$e = $arch.GetEntry('${escEntry}')`);
      psLines.push(`if ($null -eq $e) { throw "Missing entry: ${item.id}" }`);
      psLines.push(`$fs = [System.IO.File]::OpenWrite('${dest}')`);
      psLines.push('$es = $e.Open(); $es.CopyTo($fs); $es.Dispose(); $fs.Dispose()');
    }
    psLines.push('$arch.Dispose()');
  }
  fs.writeFileSync(extractPs1, '\uFEFF' + psLines.join('\n'), 'utf8');
  console.log(`Extracting ${todo.length} new GIFs from ${byZip.size} archives...`);
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', extractPs1], {
    stdio: 'inherit',
  });

  // Convert to animated WebP (360px wide, looping)
  console.log('Converting to animated WebP via Sharp...');
  let totalIn = 0;
  let totalOut = 0;
  const succeeded = [];

  await runPool(todo, 4, async (item) => {
    const inFile = path.join(gifDir, `${item.id}.gif`);
    const outFile = path.join(webpDir, `${item.id}.webp`);
    try {
      const meta = await sharp(inFile, { animated: true }).metadata();
      const outBuf = await sharp(inFile, { animated: true, pages: -1 })
        .resize({ width: 360, withoutEnlargement: true })
        .webp({ quality: 64, effort: 4, loop: 0 })
        .toBuffer();
      fs.writeFileSync(outFile, outBuf);
      const inBytes = fs.statSync(inFile).size;
      totalIn += inBytes;
      totalOut += outBuf.length;
      const width = Math.min(meta.width || 360, 360);
      const height =
        meta.width && meta.pageHeight ? Math.round((meta.pageHeight * width) / meta.width) : 202;
      manifest[item.id] = {
        gif: `/exercises-media/${item.id}.webp`,
        bytes: outBuf.length,
        width,
        height,
        pages: meta.pages || 1,
      };
      succeeded.push(item);
    } catch (err) {
      console.warn(`  SKIP ${item.id}: ${err.message}`);
    }
  });

  console.log(
    `Converted ${succeeded.length}/${todo.length}: ${(totalIn / 1024 / 1024).toFixed(2)} MB -> ${(totalOut / 1024 / 1024).toFixed(2)} MB (${Math.round((1 - totalOut / Math.max(totalIn, 1)) * 100)}% reduction)`,
  );

  // Save updated manifest sorted by key
  const sorted = Object.fromEntries(
    Object.keys(manifest)
      .sort()
      .map((k) => [k, manifest[k]]),
  );
  fs.writeFileSync(manifestPath, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
  console.log(`Manifest updated: ${Object.keys(sorted).length} total exercises.`);

  // Upload ONLY newly converted WebPs to prod + test R2
  const cfEnv = {
    ...process.env,
    NODE_USE_SYSTEM_CA: '1',
    CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID,
    WRANGLER_HIDE_BANNER: 'true',
  };
  const jobs = [];
  for (const bucket of BUCKETS) {
    for (const item of succeeded) {
      jobs.push({ bucket, item });
    }
  }
  console.log(`Uploading ${jobs.length} new WebP objects to R2 (${BUCKETS.join(', ')})...`);
  let done = 0;
  await runPool(jobs, 6, async ({ bucket, item }) => {
    const file = path.join(webpDir, `${item.id}.webp`);
    const key = `myfitpenpal/exercises/${item.id}.webp`;
    await execFileAsync(
      process.execPath,
      [
        wranglerBin,
        'r2',
        'object',
        'put',
        `${bucket}/${key}`,
        '--file',
        file,
        '--content-type',
        'image/webp',
        '--cache-control',
        'public, max-age=31536000, immutable',
        '--remote',
      ],
      { cwd: appDir, env: cfEnv },
    );
    done += 1;
    if (done % 25 === 0 || done === jobs.length) {
      console.log(`  Uploaded ${done}/${jobs.length}`);
    }
  });

  fs.rmSync(workDir, { recursive: true, force: true });
  console.log(`EXPAND_COMPLETE total=${Object.keys(sorted).length}`);
}

main().catch((err) => {
  console.error('EXPAND_FAIL:', err);
  process.exit(1);
});
