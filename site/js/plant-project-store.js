/* Shared Sargaz plant-project state. Browser-local demo store; not an operational historian. */
(function (root) {
  'use strict';
  const KEY = 'sargaz.digitalTwin.project.v1';
  const LEGACY_KEY = 'sargaz.plantStudio.project.v1';
  const HISTORY_KEY = KEY + '.undo';
  const FUTURE_KEY = KEY + '.redo';
  const clone = value => JSON.parse(JSON.stringify(value));
  const numberOr = (value, fallback) => value === undefined || value === null || value === '' ? fallback : Number(value);
  const seed = () => ({
    schemaVersion: 2,
    projectId: 'SARGAZ-CONCEPT-DEMO',
    datasetStatus: 'SYNTHETIC',
    model: { name: 'Sargaz conceptual plant', revision: 1, geometryStatus: 'CONCEPTUAL_NOT_ASBUILT', feedNodeIds: ['CR-01'], productNodeIds: ['TH-TL'] },
    equipment: [
      { id: 'CR-01', name: 'خردایش اولیه', type: 'crusher', capacity: 150, availability: 92, power: 0, eff: 85, dims: [4,3,3], status: 'SYNTHETIC', source: 'DEMO_BASELINE' },
      { id: 'ML-01', name: 'آسیاب', type: 'mill', capacity: 115, availability: 90, power: 0, eff: 85, dims: [4,3,3], status: 'SYNTHETIC', source: 'DEMO_BASELINE' },
      { id: 'FLOT-CU', name: 'فلوتاسیون مس', type: 'flotation', capacity: 110, availability: 94, power: 0, eff: 85, dims: [4,3,3], status: 'SYNTHETIC', source: 'DEMO_BASELINE' },
      { id: 'TH-TL', name: 'تیکنر باطله', type: 'thickener', capacity: 125, availability: 93, power: 0, eff: 85, dims: [4,3,3], status: 'SYNTHETIC', source: 'DEMO_BASELINE' }
    ],
    links: [
      { from: 'CR-01', to: 'ML-01', kind: 'جریان فرآیند', rate: 0 },
      { from: 'ML-01', to: 'FLOT-CU', kind: 'جریان فرآیند', rate: 0 },
      { from: 'FLOT-CU', to: 'TH-TL', kind: 'جریان فرآیند', rate: 0 }
    ],
    // Shared domain model for all 22 capabilities. Empty arrays are intentional until sourced data exists.
    domains: {
      site: { status: 'DATA_GATED', crs: null, survey: [], surfaces: [], boundaries: [] },
      geology: { status: 'DATA_GATED', domains: [], drillholes: [], blocks: [], gradeModels: [] },
      minePlanning: { status: 'DATA_GATED', benches: [], phases: [], schedules: [], constraints: [] },
      drillingBlasting: { status: 'CONCEPTUAL', patterns: [], holes: [], blastRecords: [] },
      fleet: { status: 'SCREENING', routes: [], vehicles: [], cycles: [], dispatchRules: [] },
      romBlending: { status: 'PARTIAL', stockpiles: [], parcels: [], blendPlans: [] },
      assets: { status: 'PARTIAL', datasheets: [], maintenancePlans: [] },
      process: { status: 'PARTIAL', nodes: [], edges: [], ports: [], streams: [] },
      laboratory: { status: 'SCREENING', samples: [], assays: [], qaQcBatches: [] },
      massBalance: { status: 'SCREENING', balances: [], constraints: [], reconciliations: [] },
      comminution: { status: 'DATA_GATED', testwork: [], models: [] },
      flotation: { status: 'SCREENING', testwork: [], kinetics: [], products: [] },
      dewatering: { status: 'SCREENING', thickeningTests: [], filtrationTests: [], tailings: [] },
      utilities: { status: 'DATA_GATED', water: [], energy: [], reagents: [] },
      reliability: { status: 'DATA_GATED', failureEvents: [], workOrders: [], indicators: [] },
      hseEnvironment: { status: 'DATA_GATED', hazards: [], incidents: [], environmentalSamples: [] },
      simulation: { status: 'PARTIAL', scenarios: [], snapshots: [], runs: [] },
      advisor: { status: 'SCREENING', recommendations: [], decisions: [] },
      economics: { status: 'DATA_GATED', costBases: [], capexItems: [], opexItems: [], evaluations: [] },
      reporting: { status: 'PARTIAL', reportDefinitions: [], exports: [] },
      changeManagement: { status: 'NOT_IMPLEMENTED', requests: [], approvals: [], actions: [] },
      integrations: { status: 'NOT_CONNECTED', connectors: [], dataContracts: [] }
    },
    dataCatalog: [],
    scenarios: [],
    runs: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  const DOMAIN_DEFAULTS = {
    site: { status:'DATA_GATED', crs:null, survey:[], surfaces:[], boundaries:[] },
    geology: { status:'DATA_GATED', domains:[], drillholes:[], blocks:[], gradeModels:[] },
    minePlanning: { status:'DATA_GATED', benches:[], phases:[], schedules:[], constraints:[] },
    drillingBlasting: { status:'CONCEPTUAL', patterns:[], holes:[], blastRecords:[] },
    fleet: { status:'SCREENING', routes:[], vehicles:[], cycles:[], dispatchRules:[] },
    romBlending: { status:'PARTIAL', stockpiles:[], parcels:[], blendPlans:[] },
    assets: { status:'PARTIAL', datasheets:[], maintenancePlans:[] },
    process: { status:'PARTIAL', nodes:[], edges:[], ports:[], streams:[] },
    laboratory: { status:'SCREENING', samples:[], assays:[], qaQcBatches:[] },
    massBalance: { status:'SCREENING', balances:[], constraints:[], reconciliations:[] },
    comminution: { status:'DATA_GATED', testwork:[], models:[] },
    flotation: { status:'SCREENING', testwork:[], kinetics:[], products:[] },
    dewatering: { status:'SCREENING', thickeningTests:[], filtrationTests:[], tailings:[] },
    utilities: { status:'DATA_GATED', water:[], energy:[], reagents:[] },
    reliability: { status:'DATA_GATED', failureEvents:[], workOrders:[], indicators:[] },
    hseEnvironment: { status:'DATA_GATED', hazards:[], incidents:[], environmentalSamples:[] },
    simulation: { status:'PARTIAL', scenarios:[], snapshots:[], runs:[] },
    advisor: { status:'SCREENING', recommendations:[], decisions:[] },
    economics: { status:'DATA_GATED', costBases:[], capexItems:[], opexItems:[], evaluations:[] },
    reporting: { status:'PARTIAL', reportDefinitions:[], exports:[] },
    changeManagement: { status:'NOT_IMPLEMENTED', requests:[], approvals:[], actions:[] },
    integrations: { status:'NOT_CONNECTED', connectors:[], dataContracts:[] }
  };
  function mergeDomains(input) {
    const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    return Object.fromEntries(Object.entries(DOMAIN_DEFAULTS).map(([key, defaults]) => {
      const current = source[key] && typeof source[key] === 'object' && !Array.isArray(source[key]) ? source[key] : {};
      return [key, { ...clone(defaults), ...current }];
    }));
  }
  function normalize(value) {
    if (!value || !Array.isArray(value.equipment) || !Array.isArray(value.links)) throw new Error('ساختار مدل کارخانه معتبر نیست.');
    const project = {
      ...seed(),
      ...value,
      schemaVersion: 2,
      model: { ...seed().model, ...(value.model || {}), feedNodeIds: Array.isArray(value.model?.feedNodeIds) ? value.model.feedNodeIds.filter(id => value.equipment.some(e => String(e.id) === String(id))) : (value.equipment.some(e => String(e.id) === 'CR-01') ? ['CR-01'] : []), productNodeIds: Array.isArray(value.model?.productNodeIds) ? value.model.productNodeIds.filter(id => value.equipment.some(e => String(e.id) === String(id))) : (value.equipment.some(e => String(e.id) === 'TH-TL') ? ['TH-TL'] : []) },
      equipment: value.equipment.map((item, index) => ({
        ...item,
        id: String(item.id || ('EQ-' + (index + 1))),
        name: String(item.name || item.id || ('تجهیز ' + (index + 1))),
        type: String(item.type || 'other'),
        capacity: numberOr(item.capacity, 0),
        availability: numberOr(item.availability, 90),
        power: numberOr(item.power, 0),
        eff: numberOr(item.eff, 0),
        dims: Array.isArray(item.dims) ? item.dims.map(Number) : [4,3,3],
        position: item.position && [item.position.x,item.position.y,item.position.z].every(v => Number.isFinite(Number(v))) ? {x:Number(item.position.x),y:Number(item.position.y),z:Number(item.position.z)} : null,
        enabled: item.enabled !== false,
        status: String(item.status || 'USER_ASSUMED'),
        source: String(item.source || 'USER_DEFINED'),
        notes: String(item.notes || '')
      })),
      links: value.links.map(link => ({
        ...link,
        from: String(link.from), to: String(link.to),
        kind: String(link.kind || 'جریان فرآیند'), rate: link.rate === undefined || link.rate === null || link.rate === '' ? 0 : Number(link.rate)
      })),
      domains: mergeDomains(value.domains),
      dataCatalog: Array.isArray(value.dataCatalog) ? value.dataCatalog : [],
      scenarios: Array.isArray(value.scenarios) ? value.scenarios : [],
      runs: Array.isArray(value.runs) ? value.runs : []
    };
    const ids = new Set();
    project.equipment.forEach(item => {
      if (!item.id || ids.has(item.id)) throw new Error('شناسه تجهیزات باید یکتا باشد: ' + item.id);
      ids.add(item.id);
      if (!Number.isFinite(item.capacity) || item.capacity < 0 || !Number.isFinite(item.availability) || item.availability < 0 || item.availability > 100)
        throw new Error('ظرفیت یا دسترس‌پذیری تجهیز نامعتبر است: ' + item.id);
      if (!Number.isFinite(item.power) || item.power < 0 || !Number.isFinite(item.eff) || item.eff < 0 || item.eff > 100)
        throw new Error('توان یا راندمان تجهیز نامعتبر است: ' + item.id);
      if (item.dims.length !== 3 || item.dims.some(d => !Number.isFinite(d) || d <= 0))
        throw new Error('ابعاد تجهیز باید سه مقدار مثبت و معتبر باشند: ' + item.id);
    });
    project.links.forEach(link => {
      if (!ids.has(link.from) || !ids.has(link.to) || link.from === link.to) throw new Error('اتصال به تجهیز ناموجود یا اتصال به خود معتبر نیست.');
      if (!Number.isFinite(link.rate) || link.rate < 0) throw new Error('ظرفیت جریان اتصال باید عددی و نامنفی باشد.');
    });
    return project;
  }
  function readStack(key) {
    try { const value = JSON.parse(root.localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value : []; }
    catch { return []; }
  }
  function pushStack(key, value) {
    const stack = readStack(key); stack.push(clone(value));
    root.localStorage.setItem(key, JSON.stringify(stack.slice(-20)));
  }
  function publish(project) {
    project.updatedAt = new Date().toISOString();
    root.localStorage.setItem(KEY, JSON.stringify(project));
    root.dispatchEvent(new CustomEvent('sargaz:project-updated', { detail: { key: KEY, revision: project.model.revision } }));
    return clone(project);
  }
  function write(value) {
    const project = normalize(value), currentRaw = root.localStorage.getItem(KEY);
    if (currentRaw) {
      try { pushStack(HISTORY_KEY, normalize(JSON.parse(currentRaw))); } catch {}
    }
    root.localStorage.removeItem(FUTURE_KEY);
    project.model = { ...(project.model || {}), revision: Number(project.model?.revision || 0) + 1 };
    return publish(project);
  }
  function restoreStack(fromKey, toKey) {
    const source = readStack(fromKey);
    if (!source.length) return null;
    const current = read();
    pushStack(toKey, current);
    const restored = normalize(source.pop());
    root.localStorage.setItem(fromKey, JSON.stringify(source));
    restored.model = { ...(restored.model || {}), revision: Number(current.model?.revision || 0) + 1 };
    return publish(restored);
  }
  function read() {
    try {
      const current = root.localStorage.getItem(KEY);
      if (current) return normalize(JSON.parse(current));
    } catch (error) { console.warn('Sargaz project store: current project could not be read.', error); }
    try {
      const legacy = root.localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        const migrated = normalize(JSON.parse(legacy));
        migrated.datasetStatus = 'SYNTHETIC';
        migrated.model = { name: 'Sargaz conceptual plant', revision: 1, geometryStatus: 'CONCEPTUAL_NOT_ASBUILT' };
        root.localStorage.setItem(KEY, JSON.stringify(migrated));
        return clone(migrated);
      }
    } catch (error) { console.warn('Sargaz project store: legacy project could not be migrated.', error); }
    const initial = seed();
    root.localStorage.setItem(KEY, JSON.stringify(initial));
    return clone(initial);
  }
  root.SargazProjectStore = Object.freeze({
    key: KEY,
    load: read,
    save: write,
    undo() { return restoreStack(HISTORY_KEY, FUTURE_KEY); },
    redo() { return restoreStack(FUTURE_KEY, HISTORY_KEY); },
    canUndo() { return readStack(HISTORY_KEY).length > 0; },
    canRedo() { return readStack(FUTURE_KEY).length > 0; },
    subscribe(callback) {
      const handler = event => callback(event.detail || null);
      const storageHandler = event => { if (event.key === KEY) callback({ external: true }); };
      root.addEventListener('sargaz:project-updated', handler);
      root.addEventListener('storage', storageHandler);
      return () => { root.removeEventListener('sargaz:project-updated', handler); root.removeEventListener('storage', storageHandler); };
    }
  });
})(window);
