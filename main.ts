import { cp, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const root = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
await mkdir(output, { recursive: true });
await cp(join(root, 'app'), join(output, 'app'), { recursive: true });
await cp(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });
const dossier = await buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
await writeFile(join(output, 'dossier.json'), dossier, 'utf8');
