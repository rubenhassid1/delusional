#!/usr/bin/env node
// Builds dist/delusional.zip: the skill as one file to upload in the Claude app
// (Customize > Skills > + > Upload a skill). The zip holds one folder, delusional/, with SKILL.md at its top.
// The app does not fill in $ARGUMENTS or ${CLAUDE_SKILL_DIR}, so both are written out in plain words.
// No compression and fixed dates: the same files always give the same zip, byte for byte.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'plugins', 'delusional', 'skills', 'delusional');
export const ZIP = join(root, 'dist', 'delusional.zip');

const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

function walk(dir) {
  return readdirSync(dir).sort().flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

// What the Claude app needs changed in SKILL.md. Everything else is the same file.
export function forApp(text) {
  const out = text
    .replace(/^argument-hint:.*\n/m, '')
    .replace(/What they typed after `\/delusional`:\n\n```text\n\$ARGUMENTS\n```/, 'The ask is what they wrote when they called this skill: the words after "delusional", or the last thing they asked for.')
    .replace(/\| They typed \|/, '| They wrote |')
    .replace(/`node "\$\{CLAUDE_SKILL_DIR\}\/scripts\/delusional\.mjs"`/, '`node scripts/delusional.mjs`, run from the folder this page is in');
  if (out.includes('$ARGUMENTS') || out.includes('${CLAUDE_SKILL_DIR}')) throw new Error('pack: SKILL.md still has a placeholder the Claude app will not fill in');
  return out;
}

export function pack() {
  const files = walk(skill).map((p) => {
    const name = 'delusional/' + relative(skill, p).split('\\').join('/');
    const data = name === 'delusional/SKILL.md' ? Buffer.from(forApp(readFileSync(p, 'utf8'))) : readFileSync(p);
    return { name: Buffer.from(name), data, crc: crc32(data) };
  });
  const DATE = 0x21, TIME = 0; // 1980-01-01 00:00, the same in every build
  const parts = []; const central = []; let offset = 0;
  for (const f of files) {
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(0, 8);
    head.writeUInt16LE(TIME, 10); head.writeUInt16LE(DATE, 12); head.writeUInt32LE(f.crc, 14);
    head.writeUInt32LE(f.data.length, 18); head.writeUInt32LE(f.data.length, 22); head.writeUInt16LE(f.name.length, 26); head.writeUInt16LE(0, 28);
    parts.push(head, f.name, f.data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0, 10);
    c.writeUInt16LE(TIME, 12); c.writeUInt16LE(DATE, 14); c.writeUInt32LE(f.crc, 16);
    c.writeUInt32LE(f.data.length, 20); c.writeUInt32LE(f.data.length, 24); c.writeUInt16LE(f.name.length, 28);
    c.writeUInt32LE(0, 30); c.writeUInt32LE(0, 34); c.writeUInt32LE(0, 38); c.writeUInt32LE(offset, 42);
    central.push(c, f.name);
    offset += 30 + f.name.length + f.data.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const zip = pack();
  mkdirSync(dirname(ZIP), { recursive: true });
  writeFileSync(ZIP, zip);
  console.log(`dist/delusional.zip · ${(zip.length / 1024).toFixed(0)} KB`);
}
