import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const json = p => JSON.parse(read(p));

test('reference evidence register matches the actual synthetic layout and store seed without silently merging them', () => {
  const register = json('site/data/reference-evidence-register.v1.json');
  const layout = json('site/data/plant-layout.synthetic.json');
  const store = read('site/js/plant-project-store.js');
  const ids = layout.equipment.map(x => x.id);
  const seedIds = [...store.matchAll(/\{ id: '([^']+)', name:/g)].map(x => x[1]).slice(0, 4);
  const source = register.sources.find(x => x.source_id === 'SRC-PLANT-LAYOUT-SYNTHETIC');
  const seed = register.sources.find(x => x.source_id === 'SRC-PROJECT-STORE-SEED');
  assert.equal(register.reference_status, 'DEMO_SYNTHETIC_NOT_OWNER_VERIFIED');
  assert.equal(source.asset_count, ids.length);
  assert.deepEqual([...source.asset_ids].sort(), [...ids].sort());
  assert.equal(seed.asset_count, seedIds.length);
  assert.deepEqual([...seed.asset_ids].sort(), [...seedIds].sort());
  assert.equal(register.known_conflicts.find(x => x.conflict_id === 'REF-INV-001').type, 'ASSET_INVENTORY_SCOPE_MISMATCH');
  assert.equal(register.policy.no_silent_merge, true);
  assert.equal(layout.dataset_status, 'SYNTHETIC');
  assert.equal(layout.scale_status, 'not_to_scale');
});

test('reference import gate requires explicit coordinate and process evidence before real geometry or validated solver claims', () => {
  const register = json('site/data/reference-evidence-register.v1.json');
  const conflicts = new Set(register.known_conflicts.map(x => x.conflict_id));
  assert.ok(conflicts.has('REF-COORD-001'));
  assert.ok(conflicts.has('REF-PROC-001'));
  for (const evidence of ['OWNER_APPROVED_SURVEY_AND_CONTROL_POINTS','APPROVED_EQUIPMENT_REGISTER','APPROVED_PFD_PID_AND_STREAM_TABLE']) {
    assert.ok(register.required_evidence.includes(evidence));
  }
  const doc = read('docs/SARGAZ-REFERENCE-MODEL-AUDIT-FA-EN-2026-12-28.md');
  assert.match(doc, /DO NOT AUTO-MERGE|ادغام خودکار ممنوع/i);
  assert.match(doc, /CRS/);
});
