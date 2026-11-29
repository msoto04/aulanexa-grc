// Lee .env sin dependencias extra.
import { existsSync, readFileSync } from 'node:fs';
export function loadEnv() {
  if (!existsSync('.env')) throw new Error('No encuentro el archivo .env (copia .env.example a .env y rellénalo).');
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  const need = (k: string) => { const v = process.env[k]; if (!v || v.includes('TU-PROYECTO') || v.startsWith('tu-')) throw new Error(`Falta ${k} en .env`); return v; };
  return { need };
}
