// Fails when Arabic and English files do not have the same keys, or when code uses a missing key.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = 'public/i18n';
const LANGS = ['ar', 'en'];
const problems = [];

const flatten = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' ? flatten(child, `${prefix}${key}.`) : [`${prefix}${key}`],
  );

const load = (dir) =>
  Object.fromEntries(
    LANGS.map((lang) => [
      lang,
      new Set(flatten(JSON.parse(readFileSync(join(dir, `${lang}.json`), 'utf8')))),
    ]),
  );

const camel = (name) => name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());
const known = new Set();

const scopes = readdirSync(ROOT, { withFileTypes: true }).filter((entry) => entry.isDirectory());
for (const [dir, prefix] of [
  [ROOT, ''],
  ...scopes.map((scope) => [join(ROOT, scope.name), `${camel(scope.name)}.`]),
]) {
  const { ar, en } = load(dir);
  for (const key of ar) if (!en.has(key)) problems.push(`${dir}/en.json is missing "${key}"`);
  for (const key of en) if (!ar.has(key)) problems.push(`${dir}/ar.json is missing "${key}"`);
  for (const key of ar) known.add(prefix + key);
}

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );

const namespaces = [...new Set([...known].map((key) => key.split('.')[0]))].join('|');
const keyPattern = new RegExp(`['"\`]((?:${namespaces})(?:\\.[A-Za-z0-9_-]+)+)['"\`]`, 'g');
const isSource = (file) => /\.(ts|html)$/.test(file) && !file.endsWith('.spec.ts');

for (const file of walk('src/app').filter(isSource)) {
  for (const [, key] of readFileSync(file, 'utf8').matchAll(keyPattern)) {
    if (!known.has(key)) problems.push(`${relative('.', file)} uses unknown key "${key}"`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`i18n OK: ${known.size} keys in ${LANGS.join(' / ')}`);
