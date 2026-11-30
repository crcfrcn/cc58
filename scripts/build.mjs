import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const keys = (value, expected) => {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== expected.length || expected.some(key => !Object.hasOwn(value, key))) throw Error('Invalid CC58 fields');
};
const text = value => typeof value === 'string' && value.length > 0 && !/\s/u.test(value);
const identifier = value => typeof value === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u.test(value);
const description = value => typeof value === 'string' && value.split(' / ').length === 2 && value.split(' / ').every(part => part.trim().length > 0);
export function validate(data) {
  keys(data, ['specification', 'schema', 'registry', 'reservedPrefixes', 'allocationStart', 'allocationEnd', 'retiredPrefixes']);
  const rows = data.registry;
  if (data.allocationStart !== 1 || data.allocationEnd !== 2027 || JSON.stringify(data.reservedPrefixes) !== '[0]') throw Error('CC58 range must be 1–2027; 0 is forbidden');
  if (!Array.isArray(rows) || !Array.isArray(data.retiredPrefixes)) throw Error('Invalid CC58 registry');
  for (const row of rows) {
    keys(row, ['description', 'name', 'id', 'chainType', 'protocolId', 'countryCode', 'genesisHash', 'properties', 'signatureAlgorithms', 'website']);
    if (!description(row.description)) throw Error('Invalid bilingual description');
    keys(row.properties, ['cc58Format', 'tokenSymbol', 'tokenDecimals']);
    keys(row.signatureAlgorithms, ['transaction', 'finality']);
    const p = row.properties;
    if (!text(row.name) || !identifier(row.id) || !identifier(row.protocolId) || !['Live', 'Development', 'Local'].includes(row.chainType) || (typeof row.countryCode !== 'string' || !/^[A-Z]{2}$/u.test(row.countryCode)) || (row.genesisHash !== null && (typeof row.genesisHash !== 'string' || !/^0x[0-9a-f]{64}$/u.test(row.genesisHash))) || !text(row.website) || !row.website.startsWith('https://')) throw Error('Invalid CC58 chain identity');
    if (!Number.isInteger(p.cc58Format) || p.cc58Format < 1 || p.cc58Format > 2027 || (p.tokenSymbol !== null && !text(p.tokenSymbol)) || (p.tokenDecimals !== null && (!Number.isInteger(p.tokenDecimals) || p.tokenDecimals < 0 || p.tokenDecimals > 255))) throw Error('Invalid CC58 properties');
    for (const algorithms of Object.values(row.signatureAlgorithms)) if (!Array.isArray(algorithms) || !algorithms.length || algorithms.some(value => !identifier(value)) || new Set(algorithms).size !== algorithms.length) throw Error('Invalid CC58 signature algorithms');
    if ((p.cc58Format === 2027) !== (row.id === 'citizenchain-cn') || (row.id === 'citizenchain-cn' && (row.genesisHash === null || row.name !== 'CitizenChainCN' || row.countryCode !== 'CN' || row.protocolId !== row.id || p.tokenSymbol !== 'GMB' || p.tokenDecimals !== 2))) throw Error('CitizenChainCN must retain its registered identity and 2027');
  }
  if (rows.filter(row => row.id === 'citizenchain-cn').length !== 1) throw Error('CitizenChainCN is required');
  for (const values of [rows.map(row => row.id), rows.map(row => row.properties.cc58Format)]) if (new Set(values).size !== rows.length) throw Error('Duplicate CC58 identity');
  const symbols = rows.map(row => row.properties.tokenSymbol).filter(symbol => symbol !== null);
  if (new Set(symbols).size !== symbols.length) throw Error('Duplicate tokenSymbol');
  const hashes = rows.map(row => row.genesisHash).filter(hash => hash !== null);
  if (new Set(hashes).size !== hashes.length) throw Error('Duplicate genesisHash');
  const issued = [...rows.filter(row => row.properties.cc58Format !== 2027).map(row => row.properties.cc58Format), ...data.retiredPrefixes].sort((a, b) => a - b);
  if (issued.some((p, i) => !Number.isInteger(p) || p !== i + 1 || p >= 2027)) throw Error('CC58 formats must be consecutive from 1; retired formats stay occupied');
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
    const registry = data.registry.map(({ description, ...entry }) => entry);
    for (const dir of ['cjs', 'esm']) fs.mkdirSync(path.join(out, dir), { recursive: true });
    for (const [dir, type, code] of [['cjs', 'commonjs', 'module.exports = '], ['esm', 'module', 'export default ']]) {
      fs.writeFileSync(path.join(out, dir, 'package.json'), JSON.stringify({ type }));
      fs.writeFileSync(path.join(out, dir, 'index.js'), code + JSON.stringify(registry) + ';\n');
    }
    delete pkg.scripts;
    Object.assign(pkg, { type: 'module', main: './cjs/index.js', module: './esm/index.js', types: './index.d.ts', exports: { '.': { types: './index.d.ts', require: './cjs/index.js', import: './esm/index.js' }, './package.json': './package.json' } });
    fs.writeFileSync(path.join(out, 'package.json'), JSON.stringify(pkg, null, 2));
    fs.writeFileSync(path.join(out, 'index.d.ts'), fs.readFileSync(path.join(root, 'types.d.ts'), 'utf8') + '\ndeclare const registry: Registry;\nexport default registry;\n');
    for (const file of ['README.md', 'LICENSE']) fs.copyFileSync(path.join(root, file), path.join(out, file));
  }
}
