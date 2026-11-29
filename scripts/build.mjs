import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function validate(data) {
  const rows = data.registry;
  if (data.allocationStart !== 1 || data.allocationEnd !== 2027 || JSON.stringify(data.reservedPrefixes) !== '[0]') throw Error('CC58 range must be 1–2027; 0 is forbidden');
  if (!Array.isArray(rows) || !Array.isArray(data.retiredPrefixes)) throw Error('Invalid CC58 registry');
  const china = rows.filter(r => r.prefix === 2027 && r.network === 'citizenchain-cn');
  if (china.length !== 1 || rows.some(r => !Number.isInteger(r.prefix) || r.prefix < 1 || r.prefix > 2027 || (r.prefix === 2027) !== (r.network === 'citizenchain-cn'))) throw Error('China must remain at 2027; other prefixes must be 1–2026');
  if (new Set(rows.map(r => r.prefix)).size !== rows.length || new Set(rows.map(r => r.network)).size !== rows.length) throw Error('Duplicate prefix or network');
  const issued = [...rows.filter(r => r.prefix !== 2027).map(r => r.prefix), ...data.retiredPrefixes].sort((a, b) => a - b);
  if (issued.some((p, i) => !Number.isInteger(p) || p !== i + 1 || p >= 2027)) throw Error('CC58 prefixes must be consecutive from 1; retired prefixes stay occupied');
  return issued.length < 2026 ? issued.length + 1 : null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'cc58-registry.json')));
  const next = validate(data);
  if (process.argv.includes('--next')) {
    if (next === null) throw Error('CC58 prefix space exhausted');
    console.log(next);
  } else if (!process.argv.includes('--check')) {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
    const out = path.join(root, 'npm_dist');
    for (const dir of ['cjs', 'esm']) fs.mkdirSync(path.join(out, dir), { recursive: true });
    for (const [dir, type, code] of [['cjs', 'commonjs', 'module.exports = '], ['esm', 'module', 'export default ']]) {
      fs.writeFileSync(path.join(out, dir, 'package.json'), JSON.stringify({ type }));
      fs.writeFileSync(path.join(out, dir, 'index.js'), code + JSON.stringify(data.registry) + ';\n');
    }
    delete pkg.scripts;
    Object.assign(pkg, { type: 'module', main: './cjs/index.js', module: './esm/index.js', types: './index.d.ts', exports: { '.': { types: './index.d.ts', require: './cjs/index.js', import: './esm/index.js' }, './package.json': './package.json' } });
    fs.writeFileSync(path.join(out, 'package.json'), JSON.stringify(pkg, null, 2));
    fs.writeFileSync(path.join(out, 'index.d.ts'), fs.readFileSync(path.join(root, 'types.d.ts'), 'utf8') + '\ndeclare const registry: Registry;\nexport default registry;\n');
    for (const file of ['README.md', 'LICENSE']) fs.copyFileSync(path.join(root, file), path.join(out, file));
  }
}
