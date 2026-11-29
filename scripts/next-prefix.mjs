import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync(new URL('../cc58-registry.json', import.meta.url)));
const used = new Set([...data.reservedPrefixes, ...data.retiredPrefixes, ...data.registry.map(r => r.prefix)]);
let next = data.allocationStart;
while (next <= 16383 && used.has(next)) next++;
if (next > 16383) throw new Error('CC58 prefix space exhausted');
console.log(next);
