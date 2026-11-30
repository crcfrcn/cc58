import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './build.mjs';
import fs from 'node:fs';
const source = JSON.parse(fs.readFileSync(new URL('../cc58-registry.json', import.meta.url)));
const china = source.registry.find(row => row.properties.cc58Format === 2027);
const row = number => ({ ...china,
  id: number === 2027 ? 'citizenchain-cn' : `chain-${number}`,
  genesisHash: '0x' + number.toString(16).padStart(64, '0'),
  properties: { ...china.properties, cc58Format: number, tokenSymbol: number === 2027 ? china.properties.tokenSymbol : `T${number}` }
});
const data = (prefixes = [], retiredPrefixes = []) => ({ ...source, allocationStart: 1, allocationEnd: 2027, reservedPrefixes: [0], retiredPrefixes, registry: [...prefixes, 2027].map(row) });
test('consecutive allocation and permanent China exception', () => {
  assert.equal(validate(data()), 1);
  assert.equal(validate(data([1, 2])), 3);
  assert.equal(validate(data([1, 3], [2])), 4);
  assert.equal(validate(data(Array.from({ length: 47 }, (_, i) => i + 1))), 48);
  assert.equal(validate(data(Array.from({ length: 2026 }, (_, i) => i + 1))), null);
});
test('reject zero, gaps, duplicates, overflow and invalid retirement', () => {
  for (const prefixes of [[0], [2], [1, 3], [1, 1], [2028], [2027]]) assert.throws(() => validate(data(prefixes)));
  for (const retired of [[0], [2], [2027], [1, 1]]) assert.throws(() => validate(data([], retired)));
  assert.throws(() => validate(data([1], [1])));
  const moved = data(); moved.registry[0].properties.cc58Format = 1; assert.throws(() => validate(moved));
});
