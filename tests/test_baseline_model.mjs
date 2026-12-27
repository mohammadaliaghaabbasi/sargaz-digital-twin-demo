import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const storage = new Map();
const events = [];
const window = {
  localStorage: {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key)
  },
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent(event) { events.push(event); return true; }
};
class CustomEvent { constructor(type, options={}) { this.type=type; this.detail=options.detail; } }
vm.runInNewContext(fs.readFileSync(new URL('../site/js/plant-project-store.js', import.meta.url), 'utf8'), {
  window, CustomEvent, Date, JSON, Set, Map, Object, Array, String, Number, Math, console
});

const store = window.SargazProjectStore;
const initial = store.load();
assert.ok(initial.modelBaseline, 'first project load must freeze a reference baseline');
assert.equal(initial.modelBaseline.sourceKind, 'INITIAL_SYNTHETIC_TEMPLATE');
assert.equal(initial.modelBaseline.equipment.length, initial.equipment.length);
const baselineCapacity = initial.modelBaseline.equipment.find(x => x.id === 'CR-01').capacity;

const changed = store.load();
changed.equipment.find(x => x.id === 'CR-01').capacity = baselineCapacity + 40;
changed.equipment.find(x => x.id === 'CR-01').dims = [8, 4, 5];
store.save(changed);

let comparison = store.compareBaseline();
assert.equal(comparison.counts.modifiedEquipment, 1);
assert.equal(comparison.equipment[0].id, 'CR-01');
assert.equal(comparison.metrics.delta.ratedEquipmentCapacitySumTph, 40);
assert.equal(store.getBaseline().equipment.find(x => x.id === 'CR-01').capacity, baselineCapacity,
  'ordinary working edits must never mutate the reference baseline');

const added = store.load();
added.equipment.push({id:'NEW-01',name:'New test equipment',type:'other',capacity:20,availability:80,dims:[2,2,2],enabled:true});
store.save(added);
comparison = store.compareBaseline();
assert.equal(comparison.counts.addedEquipment, 1);

store.resetWorkingToBaseline();
comparison = store.compareBaseline();
assert.equal(comparison.counts.equipment, 0, 'reset must restore working equipment to the immutable baseline');
assert.equal(store.load().equipment.find(x => x.id === 'CR-01').capacity, baselineCapacity);
assert.ok(store.load().runs.length === 0, 'baseline reset must not fabricate or add run history');

const promoted = store.load();
promoted.equipment.find(x => x.id === 'CR-01').capacity = baselineCapacity + 12;
store.save(promoted);
store.setBaselineFromCurrent();
assert.equal(store.getBaseline().sourceKind, 'USER_CONFIRMED_REFERENCE');
assert.equal(store.compareBaseline().counts.equipment, 0, 'explicit baseline promotion must establish a new comparison origin');

const afterPromotion = store.load();
afterPromotion.equipment.find(x => x.id === 'CR-01').availability = 77;
store.save(afterPromotion);
comparison = store.compareBaseline();
assert.equal(comparison.equipment[0].fields[0].field, 'availability');
assert.equal(comparison.equipment[0].fields[0].delta, -15);
assert.ok(events.some(e => e.type === 'sargaz:project-updated'));
console.log('PASS baseline model: immutable reference, working deltas, added assets, explicit baseline promotion and reset');
