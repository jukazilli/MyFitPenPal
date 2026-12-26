import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const req = createRequire(import.meta.url);
const sharp = req('C:/projetos/7venbox/packages/media/node_modules/sharp');

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scratchDir =
  'C:/Users/juliano.pedroso/.gemini/antigravity/brain/3b133223-88cc-4f48-bef3-53703c5a026b/scratch';
const indexFile = path.join(scratchDir, 'gifs-index.tsv');
const workDir = path.join(scratchDir, 'gif-work');
const gifDir = path.join(workDir, 'raw');
const webpDir = path.join(workDir, 'webp');
const manifestPath = path.join(appDir, 'src', 'exercise-media-manifest.json');

const ZIPS_DIR = 'C:/gifs';
const BUCKETS = ['satortenet-media-prod', 'satortenet-media-test'];
const ACCOUNT_ID = '6ca2864905349d134e36feff229ca022';

// 48 curated essential exercises spanning 7 groups + casa/academia.
// Preserves the 6 legacy IDs: chair, arms, mobility, row, leg, press.
const SELECTION = [
  // Pernas e Glúteos (12)
  ['chair', 'Sentar e levantar (cadeira)', 'Pernas e Glúteos', 'casa', 'bw', /Smith-Chair-Squat_Thighs-FIX__converted\.gif$/i],
  ['leg', 'Leg press 45°', 'Pernas e Glúteos', 'academia', 'kg', /Sled-45-degrees-Leg-Press-\(Back-POV\)_Hips-FIX__converted\.gif$/i],
  ['goblet-squat', 'Agachamento goblet', 'Pernas e Glúteos', 'academia', 'kg', /Cable-Goblet-Squat-\(female\)_Thighs__converted\.gif$/i],
  ['sumo-squat', 'Agachamento sumô', 'Pernas e Glúteos', 'casa', 'bw', /Deep-Sumo-Squat-Hold-\(female\)_Hips__converted\.gif$/i],
  ['forward-lunge', 'Avanço (afundo) frontal', 'Pernas e Glúteos', 'casa', 'bw', /Bodyweight-Forward-Lunge-\(Smaller-Stance-Upright-Torso\)_Thighs__converted\.gif$/i],
  ['step-up', 'Subida no banco (step-up)', 'Pernas e Glúteos', 'casa', 'bw', /Bodyweight-Step-up-on-Stepbox-\(female\)_Thighs__converted\.gif$/i],
  ['step-up-db', 'Step-up com halteres', 'Pernas e Glúteos', 'academia', 'kg', /Dumbbell-Single-Leg-Step-Up-\(female\)_Thighs__converted\.gif$/i],
  ['rdl-db', 'Levantamento terra romeno', 'Pernas e Glúteos', 'academia', 'kg', /Dumbbell-Staggered-Stance-Romanian-Deadlift-\(femal_converted\.gif$/i],
  ['hip-thrust', 'Elevação pélvica (hip thrust)', 'Pernas e Glúteos', 'academia', 'kg', /Smith-Hip-Thrust-\(female\)_Hips__converted\.gif$/i],
  ['glute-bridge', 'Ponte de glúteos no solo', 'Pernas e Glúteos', 'casa', 'bw', /Open-Pulsing-Glute-Bridge-\(female\)_Hips__converted\.gif$/i],
  ['leg-extension', 'Cadeira extensora', 'Pernas e Glúteos', 'academia', 'kg', /Cable-Seated-Leg-Extension_Thighs__converted\.gif$/i],
  ['leg-curl', 'Flexão de perna em pé', 'Pernas e Glúteos', 'casa', 'bw', /Standing-Single-Leg-Curl_Thighs__converted\.gif$/i],
  ['calf-raise', 'Panturrilha em pé no degrau', 'Pernas e Glúteos', 'casa', 'bw', /Bodyweight-Standing-Calf-Raise-on-a-Stepbox-\(femal_converted\.gif$/i],
  ['calf-seated', 'Panturrilha sentado na cadeira', 'Pernas e Glúteos', 'casa', 'bw', /Seated-Calf-Raise-on-a-Chair-\(male\)_Calves__converted\.gif$/i],
  ['hip-abduction', 'Abdução de quadril em pé', 'Pernas e Glúteos', 'academia', 'kg', /Standing-Hip-Abduction-\(female\)_Hips__converted\.gif$/i],

  // Costas (7)
  ['row', 'Remada sentada na polia', 'Costas', 'academia', 'kg', /Cable-Low-Seated-Row-with-V-bar-\(female\)_Back__converted\.gif$/i],
  ['row-rope', 'Remada sentada com corda', 'Costas', 'academia', 'kg', /Cable-Rope-Seated-Row_Back__converted\.gif$/i],
  ['lat-pulldown', 'Puxada frontal com elástico', 'Costas', 'casa', 'bw', /Band-Bent-Over-Lat-Pulldown-\(female\)_Back__converted\.gif$/i],
  ['pulldown-cable', 'Puxada inclinada na polia', 'Costas', 'academia', 'kg', /Cable-Incline-Single-Arm-Lat-Pulldown-\(female\)_Bac_converted\.gif$/i],
  ['one-arm-row', 'Remada unilateral na polia', 'Costas', 'academia', 'kg', /Cable-One-Arm-Bent-over-Row_Back__converted\.gif$/i],
  ['barbell-row', 'Remada curvada com barra', 'Costas', 'academia', 'kg', /Barbell-Bent-Over-Row-\(female\)_Back_converted\.gif$/i],
  ['superman-row', 'Superman (extensão lombar)', 'Costas', 'casa', 'bw', /Lying-Upper-Body-Superman-Row-\(female\)_Back__converted\.gif$/i],

  // Peito (6)
  ['press', 'Supino na polia (sentado)', 'Peito', 'academia', 'kg', /Cable-Seated-Single-Arm-Chest-Press-\(female\)_Chest_converted\.gif$/i],
  ['wall-pushup', 'Flexão de braços na parede', 'Peito', 'casa', 'bw', /Push-up-\(wall\)-\(female\)_Chest__converted\.gif$/i],
  ['incline-pushup', 'Flexão inclinada na cadeira', 'Peito', 'casa', 'bw', /Incline-Push-up-with-Chair_Chest__converted\.gif$/i],
  ['db-bench', 'Supino reto com halteres', 'Peito', 'academia', 'kg', /Dumbbell-Bench-Press-\(female\)_Chest_converted\.gif$/i],
  ['db-incline', 'Supino inclinado com halteres', 'Peito', 'academia', 'kg', /Dumbbell-Incline-One-Arm-Press-\(female\)_Chest__converted\.gif$/i],
  ['cable-fly', 'Crucifixo na polia', 'Peito', 'academia', 'kg', /Cable-Decline-Fly-\(female\)_Chest_converted\.gif$/i],

  // Ombros (6)
  ['arms', 'Elevação de braços frontal', 'Ombros', 'casa', 'bw', /Dumbbell-One-Arm-Front-Raise-\(female\)_Shoulders__converted\.gif$/i],
  ['shoulder-press', 'Desenvolvimento com halteres', 'Ombros', 'academia', 'kg', /Dumbbell-Seated-Shoulder-Press-\(female\)_Shoulders_converted\.gif$/i],
  ['lateral-raise', 'Elevação lateral em pé', 'Ombros', 'casa', 'bw', /Standing-Lateral-Raise-\(Bent-Arms\)-\(female\)_Should_converted\.gif$/i],
  ['lateral-raise-db', 'Elevação lateral com halter', 'Ombros', 'academia', 'kg', /Dumbbell-One-Arm-Lateral-Raise-\(female\)_Shoulder_converted\.gif$/i],
  ['rear-fly', 'Crucifixo inverso inclinado', 'Ombros', 'academia', 'kg', /Dumbbell-Incline-Rear-Fly-\(female\)_Shoulders_converted\.gif$/i],
  ['face-pull', 'Face pull com corda', 'Ombros', 'academia', 'kg', /Cable-Standing-Face-Pull-\(with-rope\)_Shoulders_converted\.gif$/i],

  // Braços (4)
  ['bicep-chair', 'Rosca bíceps na cadeira', 'Braços', 'casa', 'bw', /Sitting-Biceps-Curl-on-a-Chair-\(female\)_Upper-Arms_converted\.gif$/i],
  ['hammer-curl', 'Rosca martelo na polia', 'Braços', 'academia', 'kg', /Cable-Hammer-Curl-\(with-rope\)-\(male\)_Forearms__converted\.gif$/i],
  ['tricep-pushdown', 'Tríceps na polia (barra)', 'Braços', 'academia', 'kg', /Cable-Triceps-Pushdown-\(SZ-bar\)-\(female\)_Upper-arm_converted\.gif$/i],
  ['tricep-overhead', 'Tríceps acima da cabeça', 'Braços', 'casa', 'bw', /Seated-Overhead-Triceps-Extension-\(female\)_Upper-A_converted\.gif$/i],

  // Abdômen e Core (5)
  ['plank', 'Prancha frontal com elevação', 'Abdômen e Core', 'casa', 'bw', /Front-Plank-with-Arm-Lift-\(female\)_Waist__converted\.gif$/i],
  ['crunch-band', 'Abdominal supra com elástico', 'Abdômen e Core', 'casa', 'bw', /Band-Upper-Crunch-\(female\)_Waist__converted\.gif$/i],
  ['russian-twist', 'Torção russa sentada', 'Abdômen e Core', 'casa', 'bw', /Sitting-Russian-Twist-on-a-Chair-\(female\)_Hips__converted\.gif$/i],
  ['dead-bug', 'Dead bug (core controlado)', 'Abdômen e Core', 'casa', 'bw', /Single-Dead-Bug-\(female\)_Waist__converted\.gif$/i],
  ['mountain-climber', 'Escalador (mountain climber)', 'Abdômen e Core', 'casa', 'bw', /Mountain-Climber-Walk-\(female\)_Plyometrics__converted\.gif$/i],

  // Cardio e Mobilidade (7)
  ['mobility', 'Mobilidade de ombros na parede', 'Cardio e Mobilidade', 'casa', 'bw', /Standing-Single-Arm-Circle-on-a-Wall-\(female\)_Back_converted\.gif$/i],
  ['cat-cow', 'Mobilidade gato e vaca', 'Cardio e Mobilidade', 'casa', 'bw', /Standing-Cat-Cow-Stretch-\(female\)_Stretching__converted\.gif$/i],
  ['hip-stretch', 'Alongamento de quadril', 'Cardio e Mobilidade', 'casa', 'bw', /Intermediate-Hip-Flexor-and-Quad-Stretch-\(female\)_Thighs_converted\.gif$/i],
  ['hamstring-stretch', 'Alongamento posterior de coxa', 'Cardio e Mobilidade', 'casa', 'bw', /Seated-Single-Leg-Hamstring-Stretch_Thighs-\(female\)_converted\.gif$/i],
  ['marching', 'Marcha estacionária leve', 'Cardio e Mobilidade', 'casa', 'bw', /Marching-On-Spot-\(female\)_Cardio__converted\.gif$/i],
  ['treadmill-walk', 'Caminhada inclinada na esteira', 'Cardio e Mobilidade', 'academia', 'bw', /Walking-on-Incline-Treadmill-\(female\)_Cardio__converted\.gif$/i],
  ['bike', 'Bicicleta ergométrica', 'Cardio e Mobilidade', 'academia', 'bw', /Stationary-Bike-Run-\(version-4\)-\(female\)_Cardio__converted\.gif$/i],
];

function loadIndex() {
  const lines = fs.readFileSync(indexFile, 'utf8').trim().split(/\r?\n/);
  return lines.map((line) => {
    const [zip, entryPath, size] = line.split('\t');
    return { zip, entryPath, size: Number(size) };
  });
}

function runCommandAsync(cmd, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      env,
      shell: process.platform === 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} failed (${code}): ${stderr.slice(0, 300)}`));
    });
  });
}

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
  const index = loadIndex();
  const matched = [];
  const missing = [];
  for (const [id, name, group, envKind, type, regex] of SELECTION) {
    const hit = index.find((item) => regex.test(item.entryPath));
    if (!hit) {
      missing.push(id);
    } else {
      matched.push({ id, name, group, envKind, type, ...hit });
    }
  }
  if (missing.length > 0) {
    console.error('MISSING MATCHES:', missing);
    process.exit(1);
  }
  console.log(`Matched ${matched.length}/${SELECTION.length} exercises.`);

  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(gifDir, { recursive: true });
  fs.mkdirSync(webpDir, { recursive: true });

  // Group extraction jobs by zip file so each zip is opened once
  const byZip = new Map();
  for (const item of matched) {
    if (!byZip.has(item.zip)) byZip.set(item.zip, []);
    byZip.get(item.zip).push(item);
  }

  const extractScriptPath = path.join(workDir, 'extract.ps1');
  const psLines = [
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    '$ErrorActionPreference = "Stop"',
  ];
  for (const [zipName, items] of byZip.entries()) {
    const zipFull = path.join(ZIPS_DIR, zipName).replaceAll('\\', '/');
    psLines.push(`$arch = [System.IO.Compression.ZipFile]::OpenRead('${zipFull}')`);
    for (const item of items) {
      const escapedEntry = item.entryPath.replaceAll("'", "''");
      const destPath = path.join(gifDir, `${item.id}.gif`).replaceAll('\\', '/');
      psLines.push(`$e = $arch.GetEntry('${escapedEntry}')`);
      psLines.push(`if ($null -eq $e) { throw "Entry not found: ${item.id}" }`);
      psLines.push(`$fs = [System.IO.File]::OpenWrite('${destPath}')`);
      psLines.push('$es = $e.Open(); $es.CopyTo($fs); $es.Dispose(); $fs.Dispose()');
    }
    psLines.push('$arch.Dispose()');
  }
  fs.writeFileSync(extractScriptPath, '\uFEFF' + psLines.join('\n'), 'utf8');
  console.log(`Extracting ${matched.length} GIFs from ${byZip.size} archives...`);
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', extractScriptPath], {
    stdio: 'inherit',
  });

  // Convert to animated WebP (360px wide, looping, quality 68)
  console.log('Converting GIFs to animated WebP via Sharp...');
  let totalIn = 0;
  let totalOut = 0;
  const manifest = {};

  await runPool(matched, 3, async (item) => {
    const inFile = path.join(gifDir, `${item.id}.gif`);
    const outFile = path.join(webpDir, `${item.id}.webp`);
    const meta = await sharp(inFile, { animated: true }).metadata();
    const outBuf = await sharp(inFile, { animated: true, pages: -1 })
      .resize({ width: 360, withoutEnlargement: true })
      .webp({ quality: 66, effort: 4, loop: 0 })
      .toBuffer();
    fs.writeFileSync(outFile, outBuf);
    const inBytes = fs.statSync(inFile).size;
    totalIn += inBytes;
    totalOut += outBuf.length;
    const width = Math.min(meta.width || 360, 360);
    const height = meta.width && meta.pageHeight
      ? Math.round((meta.pageHeight * width) / meta.width)
      : 202;
    manifest[item.id] = {
      gif: `/exercises-media/${item.id}.webp`,
      bytes: outBuf.length,
      width,
      height,
      pages: meta.pages || 1,
    };
    console.log(
      `  [${item.id}] ${Math.round(inBytes / 1024)} KB -> ${Math.round(outBuf.length / 1024)} KB (${Math.round((1 - outBuf.length / inBytes) * 100)}% menor, ${meta.pages || 1} frames)`,
    );
  });

  console.log(
    `Compression total: ${(totalIn / 1024 / 1024).toFixed(2)} MB -> ${(totalOut / 1024 / 1024).toFixed(2)} MB (${Math.round((1 - totalOut / totalIn) * 100)}% reduction)`,
  );

  // Write deterministic manifest sorted by ID
  const sortedManifest = Object.fromEntries(
    Object.keys(manifest)
      .sort()
      .map((k) => [k, manifest[k]]),
  );
  fs.writeFileSync(manifestPath, JSON.stringify(sortedManifest, null, 2) + '\n', 'utf8');
  console.log(`Wrote manifest: ${manifestPath}`);

  // Upload to Cloudflare R2 (prod + test)
  const cfEnv = {
    ...process.env,
    NODE_USE_SYSTEM_CA: '1',
    CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID,
    WRANGLER_HIDE_BANNER: 'true',
  };
  const uploadJobs = [];
  for (const bucket of BUCKETS) {
    for (const item of matched) {
      uploadJobs.push({ bucket, item });
    }
  }
  console.log(`Uploading ${uploadJobs.length} WebP objects to R2 (${BUCKETS.join(', ')})...`);
  let done = 0;
  await runPool(uploadJobs, 4, async ({ bucket, item }) => {
    const file = path.join(webpDir, `${item.id}.webp`);
    const key = `myfitpenpal/exercises/${item.id}.webp`;
    await runCommandAsync(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      [
        'wrangler',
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
      cfEnv,
    );
    done += 1;
    if (done % 10 === 0 || done === uploadJobs.length) {
      console.log(`  Uploaded ${done}/${uploadJobs.length}`);
    }
  });

  // Cleanup temp work directory
  fs.rmSync(workDir, { recursive: true, force: true });
  console.log('DONE! Temporary scratch GIFs cleaned up.');
}

main().catch((err) => {
  console.error('PROCESS_EXERCISE_GIFS_FAIL:', err);
  process.exit(1);
});
