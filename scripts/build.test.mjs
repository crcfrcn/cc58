import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, releaseManifest } from './build.mjs';
import fs from 'node:fs';
const source = JSON.parse(fs.readFileSync(new URL('../cc58.json', import.meta.url)));
test('registry rejects the removed specification field and other unknown root fields', () => {
  assert.equal(Object.hasOwn(source, 'specification'), false);
  assert.doesNotThrow(() => validate(source));
  for (const key of ['specification', 'unknown']) {
    const changed = structuredClone(source);
    changed[key] = 'https://invalid.example/';
    assert.throws(() => validate(changed), /Invalid CC58 fields/);
  }
});
test('every registered country has exactly six complete name fields', () => {
  const fields = ['full_name', 'short_name', 'full_name_zh', 'short_name_zh', 'full_name_en', 'short_name_en'];
  for (const row of source.registry) {
    assert.deepEqual(Object.keys(row.countryName).sort(), [...fields].sort());
    for (const field of fields) {
      assert.ok(row.countryName[field].trim(), `${row.countryCode}.${field}`);
    }
  }
  for (const field of fields) {
    for (const invalid of [null, '', ' ', ' invalid', 'invalid\nname', '\u200fname', 'name\u202e', '\u061cname', 'name\u2069']) {
      const changed = structuredClone(source);
      changed.registry[0].countryName[field] = invalid;
      assert.throws(() => validate(changed));
    }
  }
});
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

test('native spelling joiners remain valid while directional marks are rejected', () => {
  const changed = structuredClone(source);
  changed.registry[0].countryName.short_name = 'name\u200dpart';
  assert.doesNotThrow(() => validate(changed));
  const libya = source.registry.find(row => row.countryCode === 'LY');
  const bahrain = source.registry.find(row => row.countryCode === 'BH');
  assert.ok(!libya.countryName.short_name.includes('\u200f'));
  assert.ok(!bahrain.countryName.short_name.includes('\u200f'));
});

test('release identity and actual registry assets form one complete delivery', () => {
  const input = {version: '1.2.3', sourceSha: 'a'.repeat(40), runId: 42, runAttempt: 1,
    assets: [{name: 'cc58-1.2.3.crate', bytes: Buffer.from('synthetic crate')},
      {name: 'cc58.json', bytes: Buffer.from(JSON.stringify(source))},
      {name: 'crcfrcn-cc58-1.2.3.tgz', bytes: Buffer.from('synthetic npm')} ]};
  const manifest = releaseManifest(input);
  assert.equal(manifest.tag, 'v1.2.3');
  assert.equal(manifest.source_sha, input.sourceSha);
  assert.equal(manifest.verification.head_sha, input.sourceSha);
  assert.equal(manifest.verification.run_id, 42);
  assert.equal(manifest.registry.country_count, 195);
  assert.ok(manifest.assets.every(asset => asset.size > 0 && /^[a-f0-9]{64}$/u.test(asset.sha256)));
  for (const change of [{version: '1.2.3-rc1'}, {sourceSha: 'main'}, {runId: 0}, {runAttempt: 0},
    {assets: input.assets.slice(1)}, {assets: [...input.assets.slice(0, 2), input.assets[0]]},
    {assets: input.assets.map(asset => ({...asset, bytes: Buffer.alloc(0)}))},
    {assets: input.assets.map(asset => asset.name === 'cc58.json' ? {...asset, bytes: Buffer.from('{}')} : asset)}]) {
    assert.throws(() => releaseManifest({...input, ...change}));
  }
});
