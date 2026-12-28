/* Shared Sargaz plant-project state. Browser-local demo store; not an operational historian. */
(function (root) {
  'use strict';
  const KEY = 'sargaz.digitalTwin.project.v1';
  const LEGACY_KEY = 'sargaz.plantStudio.project.v1';
  const HISTORY_KEY = KEY + '.undo';
  const FUTURE_KEY = KEY + '.redo';
  const COMPONENT_HISTORY_KEY = KEY + '.scene-component-undo';
  const COMPONENT_FUTURE_KEY = KEY + '.scene-component-redo';
  const clone = value => JSON.parse(JSON.stringify(value));
  const numberOr = (value, fallback) => value === undefined || value === null || value === '' ? fallback : Number(value);
  const seed = () => ({
    schemaVersion: 2,
    projectId: 'SARGAZ-CONCEPT-DEMO',
    datasetStatus: 'SYNTHETIC',
    model: { name: 'Sargaz conceptual plant', revision: 1, geometryStatus: 'CONCEPTUAL_NOT_ASBUILT', feedNodeIds: ['CR-01'], productNodeIds: ['TH-TL'], layerVisibility: { mineTerrain:true, plantEquipment:true, processConnections:true, operationalState:true, geometryDocuments:true, simulationResults:true } },
    equipment: [
      { id: 'CR-01', name: 'خردایش اولیه', type: 'crusher', capacity: 150, availability: 92, power: 0, eff: 85, dims: [4,3,3], status: 'SYNTHETIC', source: 'DEMO_BASELINE' },
      { id: 'ML-01', name: 'آسیاب', type: 'mill', capacity: 115, availability: 90, power: 0, eff: 85, dims: [4,3,3], status: 'SYNTHETIC', source: 'DEMO_BASELINE' },
      { id: 'FLOT-CU', name: 'فلوتاسیون مس', type: 'flotation', capacity: 110, availability: 94, power: 0, eff: 85, dims: [4,3,3], status: 'SYNTHETIC', source: 'DEMO_BASELINE' },
      { id: 'TH-TL', name: 'تیکنر باطله', type: 'thickener', capacity: 125, availability: 93, power: 0, eff: 85, dims: [4,3,3], status: 'SYNTHETIC', source: 'DEMO_BASELINE' }
    ],
    sceneObjects: [],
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
  const SCENE_LAYERS = ['mineTerrain','plantEquipment','processConnections','operationalState','geometryDocuments','simulationResults'];
  function normalizeSceneObject(input, index=0, previous=null) {
    const item = { ...(previous || {}), ...(input || {}) };
    const position = item.position || {};
    const dims = Array.isArray(item.dims) ? item.dims.map(Number) : [];
    const id = String(item.id || ('OBJ-' + (index + 1)));
    if (!id.trim()) throw new Error('شناسه شیء صحنه الزامی است.');
    if (!['x','y','z'].every(k => Number.isFinite(Number(position[k])))) throw new Error('مختصات XYZ شیء باید صریح و عددی باشد: ' + id);
    if (dims.length !== 3 || dims.some(v => !Number.isFinite(v) || v <= 0)) throw new Error('ابعاد طول، عرض و ارتفاع باید مثبت و معتبر باشند: ' + id);
    const layer = String(item.layer || 'geometryDocuments');
    if (!SCENE_LAYERS.includes(layer)) throw new Error('لایه صحنه ناشناخته است: ' + layer);
    const geometryStatus=String(item.geometryStatus || 'USER_ASSUMED').toUpperCase();
    const allowedGeometryStatuses=['USER_ASSUMED','CONCEPTUAL','SYNTHETIC','DESIGN','AS_BUILT','SURVEYED','OPERATING'];
    if(!allowedGeometryStatuses.includes(geometryStatus))throw new Error('وضعیت هندسه ناشناخته است: '+geometryStatus);
    const sourceRef=item.sourceRef?String(item.sourceRef).trim():'';
    const approvedBy=item.approvedBy?String(item.approvedBy).trim():'';
    if(['DESIGN','AS_BUILT','SURVEYED','OPERATING'].includes(geometryStatus)&&(!sourceRef||!approvedBy))
      throw new Error('برای وضعیت '+geometryStatus+' ثبت مرجع مدرک و تأییدکننده الزامی است.');
    return {
      ...item, id, name:String(item.name || id), kind:String(item.kind || 'generic'), layer,
      position:{x:Number(position.x),y:Number(position.y),z:Number(position.z)}, dims,
      rotation:item.rotation && ['x','y','z'].every(k=>Number.isFinite(Number(item.rotation[k]??0))) ? {x:Number(item.rotation.x||0),y:Number(item.rotation.y||0),z:Number(item.rotation.z||0)} : {x:0,y:0,z:0},
      visible:item.visible !== false, enabled:item.enabled !== false,
      geometryStatus, approvedBy:approvedBy||null, lod:[1,2,3].includes(Number(item.lod))?Number(item.lod):1, geometryRef:item.geometryRef||null,
      source:String(item.source || 'USER_DEFINED'), sourceRef:sourceRef||null,
      documentRefs:Array.isArray(item.documentRefs)?item.documentRefs.map(String):[],
      properties:item.properties && typeof item.properties==='object' && !Array.isArray(item.properties) ? item.properties : {},
      createdAt:item.createdAt || new Date().toISOString(), updatedAt:item.updatedAt || item.createdAt || new Date().toISOString()
    };
  }
  function stableProcessLinkId(link, index, used) {
    const raw=[link.from,link.to,link.kind||'جریان فرآیند'].join('|');let hash=2166136261;
    for(let i=0;i<raw.length;i++){hash^=raw.charCodeAt(i);hash=Math.imul(hash,16777619);}
    let id=String(link.id||('LINK-'+(hash>>>0).toString(16).padStart(8,'0'))),n=2;
    while(used.has(id))id=String(link.id||('LINK-'+(hash>>>0).toString(16).padStart(8,'0')))+'-'+n++;
    used.add(id);return id;
  }
  function normalizeProcessLink(link,index,used) {
    const item={...(link||{})},from=String(item.from||''),to=String(item.to||'');
    return {...item,id:stableProcessLinkId({...item,from,to},index,used),from,to,
      kind:String(item.kind||'جریان فرآیند'),
      rate:item.rate===undefined||item.rate===null||item.rate===''?0:Number(item.rate),
      visible:item.visible!==false,enabled:item.enabled!==false,
      direction:String(item.direction||'FROM_TO'),streamRole:item.streamRole||null,
      fromPort:item.fromPort||null,toPort:item.toPort||null,
      source:String(item.source||'USER_DEFINED'),sourceRef:item.sourceRef||null,
      status:String(item.status||'USER_ASSUMED')};
  }
  function normalizeComponentTransform(input={},fallback={}) {
    const source=input&&typeof input==='object'?input:{},base=fallback&&typeof fallback==='object'?fallback:{};
    const vector=(key,defaults)=>Object.fromEntries(['x','y','z'].map(axis=>[axis,Number(source[key]?.[axis]??defaults[axis])]));
    const transform={position:vector('position',base.position||{x:0,y:0,z:0}),rotation:vector('rotation',base.rotation||{x:0,y:0,z:0}),scale:vector('scale',base.scale||{x:1,y:1,z:1})};
    Object.entries(transform).forEach(([key,value])=>Object.entries(value).forEach(([axis,n])=>{if(!Number.isFinite(n))throw new Error('تبدیل هندسی نامعتبر است: '+key+'.'+axis);if(key==='scale'&&n<=0)throw new Error('ضریب مقیاس باید بزرگ‌تر از صفر باشد.');}));
    return transform;
  }
  function compactGeometryDefinition(definition){
    if(!definition)return null;
    const parameters={};
    Object.entries(definition.parameters||{}).forEach(([key,value])=>{
      if(value==null||['number','string','boolean'].includes(typeof value))parameters[key]=value;
      else if(Array.isArray(value))parameters[key]={type:'ARRAY',length:value.length};
      else if(typeof value==='object')parameters[key]={type:String(value.type||'OBJECT'),pointCount:Number(value.pointCount||value.points?.length||0)};
    });
    return {type:String(definition.type||'UNKNOWN'),fingerprint:String(definition.fingerprint||''),dataComplete:definition.dataComplete===true,vertexCount:Number(definition.vertexCount||0),indexCount:Number(definition.indexCount||0),positionItemSize:Number(definition.positionItemSize||0),attributeNames:Array.isArray(definition.attributeNames)?definition.attributeNames.slice(0,16):[],bounds:definition.bounds||null,groups:Array.isArray(definition.groups)?definition.groups.slice(0,16):[],drawRange:definition.drawRange||null,samples:Array.isArray(definition.samples)?definition.samples.slice(0,8):[],parameters,materialTypes:Array.isArray(definition.materials)?definition.materials.map(x=>String(x.type||'UNKNOWN')).slice(0,8):[]};
  }
  function normalizeSceneComponent(input,index=0,previous=null) {
    const item={...(previous||{}),...(input||{})},id=String(item.id||('SCENE-COMPONENT-'+(index+1)));
    if(!id.trim())throw new Error('شناسه جزء سه‌بعدی الزامی است.');
    const bounds=item.bounds&&typeof item.bounds==='object'?item.bounds:{x:0,y:0,z:0};
    const normalizedBounds={x:Number(bounds.x??0),y:Number(bounds.y??0),z:Number(bounds.z??0)},baseBoundsSource=item.baseBounds&&typeof item.baseBounds==='object'?item.baseBounds:normalizedBounds;
    const normalizedBaseBounds={x:Number(baseBoundsSource.x??0),y:Number(baseBoundsSource.y??0),z:Number(baseBoundsSource.z??0)};
    if([...Object.values(normalizedBounds),...Object.values(normalizedBaseBounds)].some(v=>!Number.isFinite(v)||v<0))throw new Error('ابعاد هندسی جزء نامعتبر است: '+id);
    const baseTransform=normalizeComponentTransform(item.baseTransform||item.transform||{});
    const transform=normalizeComponentTransform(item.transform||baseTransform,baseTransform);
    const definition=item.geometryDefinition||null;
    return {id,projectId:item.projectId?String(item.projectId):null,ownerId:item.ownerId?String(item.ownerId):null,ownerName:item.ownerName?String(item.ownerName):null,name:String(item.name||id),kind:String(item.kind||'MESH'),
      geometryType:String(item.geometryType||definition?.type||'UNKNOWN'),geometryFingerprint:String(item.geometryFingerprint||definition?.fingerprint||''),geometryDataComplete:item.geometryDataComplete===true||definition?.dataComplete===true,
      geometryVertexCount:Number(item.geometryVertexCount??definition?.vertexCount??0),geometryIndexCount:Number(item.geometryIndexCount??definition?.indexCount??0),geometryPositionItemSize:Number(item.geometryPositionItemSize??definition?.positionItemSize??0),
      geometryAttributeNames:Array.isArray(item.geometryAttributeNames)?item.geometryAttributeNames.slice(0,16):(Array.isArray(definition?.attributeNames)?definition.attributeNames.slice(0,16):[]),geometryMaterialTypes:Array.isArray(item.geometryMaterialTypes)?item.geometryMaterialTypes.slice(0,8):(Array.isArray(definition?.materials)?definition.materials.map(x=>String(x.type||'UNKNOWN')).slice(0,8):[]),
      layer:String(item.layer||'plantEquipment'),bounds:normalizedBounds,baseBounds:normalizedBaseBounds,baseTransform,transform,visible:item.visible!==false,enabled:item.enabled!==false,editable:item.editable!==false,
      orphaned:item.orphaned===true,status:String(item.status||'SYNTHETIC'),equipmentRef:item.equipmentRef?String(item.equipmentRef):null,sceneObjectRef:item.sceneObjectRef?String(item.sceneObjectRef):null,
      sourceRef:item.sourceRef?String(item.sourceRef):null,connectionRef:item.connectionRef?String(item.connectionRef):null,geometryRole:item.geometryRole?String(item.geometryRole):null,updatedAt:item.updatedAt||new Date().toISOString()};
  }
  function normalize(value) {
    if (!value || !Array.isArray(value.equipment) || !Array.isArray(value.links)) throw new Error('ساختار مدل کارخانه معتبر نیست.');
    const project = {
      ...seed(),
      ...value,
      schemaVersion: 2,
      model: { ...seed().model, ...(value.model || {}), layerVisibility: { ...seed().model.layerVisibility, ...(value.model?.layerVisibility || {}) }, feedNodeIds: Array.isArray(value.model?.feedNodeIds) ? value.model.feedNodeIds.filter(id => value.equipment.some(e => String(e.id) === String(id))) : (value.equipment.some(e => String(e.id) === 'CR-01') ? ['CR-01'] : []), productNodeIds: Array.isArray(value.model?.productNodeIds) ? value.model.productNodeIds.filter(id => value.equipment.some(e => String(e.id) === String(id))) : (value.equipment.some(e => String(e.id) === 'TH-TL') ? ['TH-TL'] : []) },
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
        visible: item.visible !== false,
        status: String(item.status || 'USER_ASSUMED'),
        source: String(item.source || 'USER_DEFINED'),
        notes: String(item.notes || '')
      })),
      sceneObjects: Array.isArray(value.sceneObjects) ? value.sceneObjects.map((item,index)=>normalizeSceneObject(item,index)) : [],
      sceneComponents: Array.isArray(value.sceneComponents) ? value.sceneComponents.map((item,index)=>normalizeSceneComponent(item,index)) : [],
      links: (()=>{const used=new Set();return value.links.map((link,index)=>normalizeProcessLink(link,index,used));})(),
      domains: mergeDomains(value.domains),
      dataCatalog: Array.isArray(value.dataCatalog) ? value.dataCatalog : [],
      scenarios: Array.isArray(value.scenarios) ? value.scenarios : [],
      runs: Array.isArray(value.runs) ? value.runs : [],
      modelBaseline: value.modelBaseline && typeof value.modelBaseline === 'object' ? value.modelBaseline : null
    };
    const dataIds=new Set();
    project.dataCatalog=project.dataCatalog.map((record,index)=>{
      if(!record||typeof record!=='object'||Array.isArray(record))throw new Error('ساختار رکورد داده معتبر نیست.');
      const item={...record},status=String(item.dataStatus||'UNKNOWN').toUpperCase(),domain=String(item.domain||'general');
      if(!['MEASURED','APPROVED','SYNTHETIC','ASSUMED','UNKNOWN'].includes(status))throw new Error('وضعیت داده نامعتبر است.');
      if(domain!=='general'&&!Object.prototype.hasOwnProperty.call(DOMAIN_DEFAULTS,domain))throw new Error('حوزه داده ناشناخته است: '+domain);
      if(!item.key||!String(item.key).trim()||!item.unit||!String(item.unit).trim())throw new Error('کلید و واحد هر رکورد داده الزامی است.');
      if(status==='UNKNOWN')item.value=null;
      else if(item.value===null||item.value===undefined||(typeof item.value==='number'&&!Number.isFinite(item.value)))throw new Error('مقدار داده معتبر نیست.');
      if(status==='MEASURED'&&(!item.sourceRef||!item.measuredAt))throw new Error('داده اندازه‌گیری‌شده به منبع و زمان اندازه‌گیری نیاز دارد.');
      if(status==='APPROVED'&&(!item.sourceRef||!item.approvedBy))throw new Error('داده تأییدشده به مرجع و تأییدکننده نیاز دارد.');
      if(item.uncertainty!==undefined&&item.uncertainty!==null&&item.uncertainty!==''&&(!Number.isFinite(Number(item.uncertainty))||Number(item.uncertainty)<0))throw new Error('عدم‌قطعیت باید عددی نامنفی باشد.');
      item.id=String(item.id||('DATA-IMPORT-'+(index+1)));
      if(dataIds.has(item.id))throw new Error('شناسه رکورد داده تکراری است: '+item.id);
      dataIds.add(item.id);item.dataStatus=status;item.domain=domain;item.key=String(item.key).trim();item.unit=String(item.unit).trim();
      return item;
    });
    const qualityCounts = { MEASURED:0, APPROVED:0, ASSUMED:0, SYNTHETIC:0, UNKNOWN:0 };
    project.dataCatalog.forEach(record => { const status = String(record.dataStatus || 'UNKNOWN').toUpperCase(); if (Object.prototype.hasOwnProperty.call(qualityCounts, status)) qualityCounts[status]++; else qualityCounts.UNKNOWN++; });
    project.dataQualitySummary = { total: project.dataCatalog.length, ...qualityCounts };
    Object.keys(project.domains).forEach(domain => { project.domains[domain].records = project.dataCatalog.filter(record => record.domain === domain); });
    if (qualityCounts.MEASURED || qualityCounts.APPROVED || qualityCounts.ASSUMED) project.datasetStatus = 'MIXED_UNVALIDATED';
    // The equipment registry and links are the canonical process graph; domain views are projections, not parallel IDs.
    project.domains.process.nodes = project.equipment.map(item => ({
      id: item.id, equipmentRef: item.id, label: item.name, type: item.type,
      status: item.status, enabled: item.enabled !== false
    }));
    project.domains.process.edges = project.links.map((link, index) => ({
      id: link.id, fromNode: link.from, toNode: link.to,
      kind: link.kind, rate: link.rate, unit: 't/h', visible:link.visible!==false, streamRole:link.streamRole||null
    }));
    const componentIds=new Set();
    project.sceneComponents.forEach(item=>{if(componentIds.has(item.id))throw new Error('شناسه جزء سه‌بعدی تکراری است: '+item.id);componentIds.add(item.id);});
    project.sceneComponents.forEach(item=>{if(item.ownerId&&!componentIds.has(item.ownerId))throw new Error('والد جزء سه‌بعدی پیدا نشد: '+item.id+' → '+item.ownerId);});
    const sceneIds = new Set();
    project.sceneObjects.forEach(item => { if(sceneIds.has(item.id)) throw new Error('شناسه اشیای صحنه باید یکتا باشد: '+item.id); sceneIds.add(item.id); });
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
    while(stack.length>20)stack.shift();
    while(stack.length){
      try{root.localStorage.setItem(key,JSON.stringify(stack));return;}
      catch(error){if(error?.name!=='QuotaExceededError'&&error?.code!==22)throw error;stack.shift();}
    }
    try{root.localStorage.removeItem(key);}catch(_){}
  }
  function publish(project,meta={}) {
    project.updatedAt = new Date().toISOString();
    const serialized=JSON.stringify(project);
    try{root.localStorage.setItem(KEY,serialized);}
    catch(error){if(error?.name!=='QuotaExceededError'&&error?.code!==22)throw error;try{root.localStorage.removeItem(HISTORY_KEY);root.localStorage.removeItem(FUTURE_KEY);root.localStorage.removeItem(COMPONENT_HISTORY_KEY);root.localStorage.removeItem(COMPONENT_FUTURE_KEY);}catch(_){}try{root.localStorage.setItem(KEY,serialized);}catch(storageError){throw new Error('Project LocalStorage quota exceeded after history cleanup: chars='+serialized.length+', sceneComponents='+(project.sceneComponents?.length||0)+', runs='+(project.runs?.length||0)+', scenarios='+(project.scenarios?.length||0)+', baselineComponents='+(project.modelBaseline?.sceneComponents?.length||0));}}
    root.dispatchEvent(new CustomEvent('sargaz:project-updated', { detail: { key: KEY, revision: project.model.revision, changeKind:meta.changeKind||project.lastMutationKind||'model',runCreated:meta.runCreated||null,scenarioCreated:meta.scenarioCreated||null } }));
    return clone(project);
  }
  function createBaseline(project, sourceKind='CURRENT_STATE_CAPTURED') {
    const geometry = root.SargazSceneAPI?.getEquipmentGeometrySnapshot?.() || null;
    return {
      schemaVersion: 1,
      id: 'BASE-' + String(project.projectId || 'PROJECT') + '-' + String(project.model?.revision || 0),
      createdAt: new Date().toISOString(),
      sourceRevision: Number(project.model?.revision || 0),
      sourceKind,
      datasetStatus: project.datasetStatus || 'UNKNOWN',
      model: clone(project.model || {}),
      equipment: clone(project.equipment || []),
      sceneObjects: clone(project.sceneObjects || []),
      sceneComponents: clone(project.sceneComponents || []),
      sceneComponentManifest: (project.sceneComponents||[]).length?'UWS-03':null,
      links: clone(project.links || []),
      dataCatalog: clone(project.dataCatalog || []),
      domains: clone(project.domains || {}),
      sceneGeometry: geometry
    };
  }
  function ensureBaselineGeometry() {
    const project = read();
    if (!project.modelBaseline) return null;
    if (project.modelBaseline.sceneGeometry && Object.keys(project.modelBaseline.sceneGeometry).length) return clone(project.modelBaseline);
    const geometry = root.SargazSceneAPI?.getEquipmentGeometrySnapshot?.();
    if (!geometry || !Object.keys(geometry).length) return clone(project.modelBaseline);
    project.modelBaseline = { ...project.modelBaseline, sceneGeometry: clone(geometry), geometryCapturedAt: new Date().toISOString() };
    root.localStorage.setItem(KEY, JSON.stringify(project));
    root.dispatchEvent(new CustomEvent('sargaz:project-updated', { detail: { key: KEY, revision: project.model?.revision, baselineGeometryCaptured: true } }));
    return clone(project.modelBaseline);
  }
  function compareBaseline(projectInput) {
    const project = projectInput ? normalize(projectInput) : read();
    const baseline = project.modelBaseline;
    if (!baseline) return { available: false, reason: 'مدل مرجع هنوز ثبت نشده است.' };
    const byId = list => new Map((list || []).map(item => [String(item.id), item]));
    const before = byId(baseline.equipment), after = byId(project.equipment);
    const equipment = [];
    const fields = ['name','type','capacity','availability','power','eff','enabled','visible','dims','position'];
    const equal = (a,b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    for (const id of new Set([...before.keys(), ...after.keys()])) {
      const a = before.get(id), b = after.get(id);
      if (!a) { equipment.push({ id, status: 'ADDED', fields: [{ field: 'equipment', baseline: null, working: clone(b) }] }); continue; }
      if (!b) { equipment.push({ id, status: 'REMOVED', fields: [{ field: 'equipment', baseline: clone(a), working: null }] }); continue; }
      const changed = fields.filter(field => !equal(a[field], b[field])).map(field => ({ field, baseline: clone(a[field] ?? null), working: clone(b[field] ?? null), delta: typeof a[field] === 'number' && typeof b[field] === 'number' ? b[field] - a[field] : null }));
      if (changed.length) equipment.push({ id, status: 'MODIFIED', fields: changed });
    }
    const linkKey = x => String(x.id || (String(x.from)+'|'+String(x.to)+'|'+String(x.kind||'')));
    const beforeLinks = new Map((baseline.links||[]).map(x=>[linkKey(x),x]));
    const afterLinks = new Map((project.links||[]).map(x=>[linkKey(x),x]));
    const links = [];
    for (const key of new Set([...beforeLinks.keys(),...afterLinks.keys()])) {
      const a=beforeLinks.get(key),b=afterLinks.get(key);
      if(!a)links.push({id:key,key,status:'ADDED',baseline:null,working:clone(b)});
      else if(!b)links.push({id:key,key,status:'REMOVED',baseline:clone(a),working:null});
      else if(!equal(a,b))links.push({id:key,key,status:'MODIFIED',baseline:clone(a),working:clone(b),delta:Number(b.rate||0)-Number(a.rate||0)});
    }
    const beforeObjects=new Map((baseline.sceneObjects||[]).map(x=>[String(x.id),x]));
    const afterObjects=new Map((project.sceneObjects||[]).map(x=>[String(x.id),x]));
    const sceneObjects=[];
    for(const id of new Set([...beforeObjects.keys(),...afterObjects.keys()])){
      const a=beforeObjects.get(id),b=afterObjects.get(id);
      if(!a)sceneObjects.push({id,status:'ADDED',baseline:null,working:clone(b)});
      else if(!b)sceneObjects.push({id,status:'REMOVED',baseline:clone(a),working:null});
      else if(!equal(a,b))sceneObjects.push({id,status:'MODIFIED',baseline:clone(a),working:clone(b)});
    }
    const sceneComponentComparisonAvailable=baseline.sceneComponentManifest==='UWS-03'||(baseline.sceneComponents||[]).length>0;
    const beforeComponents=new Map((sceneComponentComparisonAvailable?baseline.sceneComponents||[]:[]).map(x=>[String(x.id),x]));
    const afterComponents=new Map((sceneComponentComparisonAvailable?project.sceneComponents||[]:[]).map(x=>[String(x.id),x]));
    const sceneComponents=[];
    for(const id of new Set([...beforeComponents.keys(),...afterComponents.keys()])){
      const a=beforeComponents.get(id),b=afterComponents.get(id);
      if(!a)sceneComponents.push({id,status:'ADDED',baseline:null,working:clone(b)});
      else if(!b)sceneComponents.push({id,status:'REMOVED',baseline:clone(a),working:null});
      else if(!equal(a,b))sceneComponents.push({id,status:'MODIFIED',baseline:clone(a),working:clone(b)});
    }
    const dataKey = x => String(x.id || [x.domain,x.entityRef,x.key].join('|'));
    const beforeData=new Map((baseline.dataCatalog||[]).map(x=>[dataKey(x),x]));
    const afterData=new Map((project.dataCatalog||[]).map(x=>[dataKey(x),x]));
    const data=[];
    for(const key of new Set([...beforeData.keys(),...afterData.keys()])){
      const a=beforeData.get(key),b=afterData.get(key);
      if(!a)data.push({key,status:'ADDED',baseline:null,working:clone(b)});
      else if(!b)data.push({key,status:'REMOVED',baseline:clone(a),working:null});
      else if(!equal(a,b))data.push({key,status:'MODIFIED',baseline:clone(a),working:clone(b)});
    }
    const metrics = list => {
      const active=(list||[]).filter(x=>x.enabled!==false);
      return {
        equipmentCount:(list||[]).length,
        activeEquipmentCount:active.length,
        ratedEquipmentCapacitySumTph:Number(active.reduce((sum,x)=>sum+Math.max(0,Number(x.capacity)||0),0).toFixed(3)),
        availabilityWeightedCapacitySumTph:Number(active.reduce((sum,x)=>sum+Math.max(0,Number(x.capacity)||0)*Math.max(0,Math.min(100,Number(x.availability??90)))/100,0).toFixed(3))
      };
    };
    const baselineMetrics=metrics(baseline.equipment),workingMetrics=metrics(project.equipment);
    return {
      available:true,baselineId:baseline.id,baselineRevision:baseline.sourceRevision,baselineSource:baseline.sourceKind,
      baselineCreatedAt:baseline.createdAt,workingRevision:project.model?.revision||0,
      equipment,sceneObjects,sceneComponents,sceneComponentComparisonAvailable,links,data,counts:{equipment:equipment.length,sceneObjects:sceneObjects.length,sceneComponents:sceneComponents.length,links:links.length,data:data.length,addedEquipment:equipment.filter(x=>x.status==='ADDED').length,removedEquipment:equipment.filter(x=>x.status==='REMOVED').length,modifiedEquipment:equipment.filter(x=>x.status==='MODIFIED').length},
      metrics:{baseline:baselineMetrics,working:workingMetrics,delta:Object.fromEntries(Object.keys(baselineMetrics).map(k=>[k,Number((workingMetrics[k]-baselineMetrics[k]).toFixed(3))]))},
      interpretation:'ظرفیت وزنی، جمع ظرفیت تجهیزات فعال پس از اعمال دسترس‌پذیری است؛ throughput واقعی کارخانه یا حل جریان شبکه نیست.'
    };
  }
  function mergeImmutableRunLedger(previousRuns=[],incomingRuns=[]) {
    const merged=new Map();
    (previousRuns||[]).forEach(run=>{if(run?.run_id)merged.set(String(run.run_id),clone(run));});
    (incomingRuns||[]).forEach(run=>{if(run?.run_id&&!merged.has(String(run.run_id)))merged.set(String(run.run_id),clone(run));});
    return [...merged.values()].slice(-30);
  }
  function write(value, options = {}) {
    const project = normalize(value), currentRaw = root.localStorage.getItem(KEY);
    let previous = null;
    if (currentRaw) {
      try { previous = normalize(JSON.parse(currentRaw)); if(!options.skipHistory)pushStack(HISTORY_KEY, previous); } catch {}
    }
    if (previous && !options.replaceRunLedger) project.runs=mergeImmutableRunLedger(previous.runs||[],project.runs||[]);
    if (previous?.modelBaseline && !options.replaceBaseline) project.modelBaseline = clone(previous.modelBaseline);
    else if (!project.modelBaseline || options.replaceBaseline) project.modelBaseline = clone(project.modelBaseline || createBaseline(previous || project, previous ? 'EXPLICIT_RESET' : 'INITIAL_CAPTURE'));
    root.localStorage.removeItem(FUTURE_KEY);
    project.lastMutationKind=options.changeKind||'model';
    project.model = { ...(project.model || {}), revision: Number(project.model?.revision || 0) + 1 };
    const integrity = root.SargazIntegrityEngine?.analyze?.(project, previous) || null;
    if (integrity) {
      project.integrity = integrity;
      const impact = integrity.impact || { changed: [], affected: [] };
      if (impact.changed.length) {
        const entry = {
          id: 'CHANGE-' + String(project.model.revision).padStart(6, '0'),
          revision: project.model.revision,
          timestamp: new Date().toISOString(),
          changed: impact.changed,
          affectedDomains: impact.affected,
          warningCodes: integrity.warnings.filter(w => w.severity === 'critical' || w.severity === 'high').map(w => w.code)
        };
        project.changeLedger = [...(project.changeLedger || []), entry].slice(-100);
        project.lastChange = entry;
      }
    }
    return publish(project,{changeKind:options.changeKind||'model'});
  }
  function restoreSceneComponentHistory(sourceKey,destinationKey,mode){
    const project=read(),stack=readStack(sourceKey);if(!stack.length)return null;
    const entry=stack.pop(),index=project.sceneComponents.findIndex(item=>item.id===entry.id);
    if(index<0)return null;
    project.sceneComponents[index]=clone(mode==='undo'?entry.before:entry.after);
    root.localStorage.setItem(sourceKey,JSON.stringify(stack));
    const result=write(project,{skipHistory:true,changeKind:'sceneComponent'});
    pushStack(destinationKey,entry);
    return result;
  }
  function undo(){
    const project=read();
    if(project.lastMutationKind==='sceneComponent'&&readStack(COMPONENT_HISTORY_KEY).length)return restoreSceneComponentHistory(COMPONENT_HISTORY_KEY,COMPONENT_FUTURE_KEY,'undo');
    if(readStack(HISTORY_KEY).length)return restoreStack(HISTORY_KEY,FUTURE_KEY);
    if(readStack(COMPONENT_HISTORY_KEY).length)return restoreSceneComponentHistory(COMPONENT_HISTORY_KEY,COMPONENT_FUTURE_KEY,'undo');
    return null;
  }
  function redo(){
    const project=read();
    if(project.lastMutationKind==='sceneComponent'&&readStack(COMPONENT_FUTURE_KEY).length)return restoreSceneComponentHistory(COMPONENT_FUTURE_KEY,COMPONENT_HISTORY_KEY,'redo');
    if(readStack(FUTURE_KEY).length)return restoreStack(FUTURE_KEY,HISTORY_KEY);
    if(readStack(COMPONENT_FUTURE_KEY).length)return restoreSceneComponentHistory(COMPONENT_FUTURE_KEY,COMPONENT_HISTORY_KEY,'redo');
    return null;
  }
  function restoreStack(fromKey, toKey) {
    const source = readStack(fromKey);
    if (!source.length) return null;
    const current = read();
    pushStack(toKey, current);
    const restored = normalize(source.pop());
    const changeKind='historyRestore';
    restored.lastMutationKind=changeKind;
    restored.runs=mergeImmutableRunLedger(current.runs||[],restored.runs||[]);
    root.localStorage.setItem(fromKey, JSON.stringify(source));
    restored.model = { ...(restored.model || {}), revision: Number(current.model?.revision || 0) + 1 };
    const integrity = root.SargazIntegrityEngine?.analyze?.(restored, current) || null;
    if (integrity) {
      restored.integrity = integrity;
      const impact = integrity.impact || { changed: [], affected: [] };
      if (impact.changed.length) {
        const entry = {
          id: 'CHANGE-' + String(restored.model.revision).padStart(6, '0'),
          revision: restored.model.revision,
          timestamp: new Date().toISOString(),
          changed: impact.changed,
          affectedDomains: impact.affected,
          warningCodes: integrity.warnings.filter(w => w.severity === 'critical' || w.severity === 'high').map(w => w.code)
        };
        restored.changeLedger = [...(restored.changeLedger || []), entry].slice(-100);
        restored.lastChange = entry;
      }
    }
    return publish(restored,{changeKind});
  }
  function read() {
    try {
      const current = root.localStorage.getItem(KEY);
      if (current) { const project=normalize(JSON.parse(current)); if(!project.modelBaseline){project.modelBaseline=createBaseline(project,'LEGACY_CURRENT_STATE_CAPTURED');root.localStorage.setItem(KEY,JSON.stringify(project));} return project; }
    } catch (error) { console.warn('Sargaz project store: current project could not be read.', error); }
    try {
      const legacy = root.localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        const migrated = normalize(JSON.parse(legacy));
        migrated.datasetStatus = 'SYNTHETIC';
        migrated.model = { name: 'Sargaz conceptual plant', revision: 1, geometryStatus: 'CONCEPTUAL_NOT_ASBUILT' };
        migrated.modelBaseline=createBaseline(migrated,'LEGACY_MIGRATION_CAPTURED');
        root.localStorage.setItem(KEY, JSON.stringify(migrated));
        return clone(migrated);
      }
    } catch (error) { console.warn('Sargaz project store: legacy project could not be migrated.', error); }
    const initial = normalize(seed());
    initial.modelBaseline=createBaseline(initial,'INITIAL_SYNTHETIC_TEMPLATE');
    root.localStorage.setItem(KEY, JSON.stringify(initial));
    return clone(initial);
  }
  function normalizeDataRecord(input, existing) {
    const record = input && typeof input === 'object' ? { ...input } : {};
    const allowed = new Set(['MEASURED','APPROVED','SYNTHETIC','ASSUMED','UNKNOWN']);
    const domain = String(record.domain || existing?.domain || 'general');
    if (domain !== 'general' && !Object.prototype.hasOwnProperty.call(DOMAIN_DEFAULTS, domain)) throw new Error('حوزه داده ناشناخته است: ' + domain);
    const status = String(record.dataStatus || existing?.dataStatus || 'UNKNOWN').toUpperCase();
    if (!record.key || !String(record.key).trim()) throw new Error('کلید داده الزامی است.');
    if (!record.unit || !String(record.unit).trim()) throw new Error('واحد داده الزامی است؛ برای داده بدون واحد از dimensionless استفاده کنید.');
    if (!allowed.has(status)) throw new Error('وضعیت داده نامعتبر است.');
    if (status === 'UNKNOWN') record.value = null;
    else if (record.value === null || record.value === undefined || (typeof record.value === 'number' && !Number.isFinite(record.value))) throw new Error('مقدار داده معتبر نیست.');
    if (status === 'MEASURED' && (!record.sourceRef || !record.measuredAt)) throw new Error('داده اندازه‌گیری‌شده به منبع و زمان اندازه‌گیری نیاز دارد.');
    if (status === 'APPROVED' && (!record.sourceRef || !record.approvedBy)) throw new Error('داده تأییدشده به مرجع و تأییدکننده نیاز دارد.');
    if (record.uncertainty !== undefined && record.uncertainty !== null && record.uncertainty !== '' && (!Number.isFinite(Number(record.uncertainty)) || Number(record.uncertainty) < 0)) throw new Error('عدم‌قطعیت باید عددی نامنفی باشد.');
    return {
      id: String(record.id || existing?.id || ('DATA-' + Date.now().toString(36).toUpperCase())),
      domain,
      entityRef: record.entityRef || null,
      field: String(record.field || existing?.field || ''),
      applyToModel: record.applyToModel === true,
      key: String(record.key).trim(),
      value: record.value,
      unit: String(record.unit).trim(),
      dataStatus: status,
      sourceType: String(record.sourceType || 'UNSPECIFIED'),
      sourceRef: record.sourceRef || null,
      measuredAt: record.measuredAt || null,
      validFrom: record.validFrom || null,
      validTo: record.validTo || null,
      quality: String(record.quality || (status === 'APPROVED' ? 'REVIEWED' : status === 'MEASURED' ? 'UNVERIFIED' : status)),
      uncertainty: record.uncertainty === '' || record.uncertainty === undefined || record.uncertainty === null ? null : Number(record.uncertainty),
      uncertaintyUnit: String(record.uncertaintyUnit || ''),
      approvedBy: record.approvedBy || null,
      notes: String(record.notes || ''),
      recordRevision: Number(existing?.recordRevision || 0) + 1,
      revisions: existing?.revisions || [],
      createdAt: existing?.createdAt || record.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }
  function registerDataRecord(input) {
    const project = read();
    const saved = normalizeDataRecord(input);
    if (project.dataCatalog.some(item => item.id === saved.id)) throw new Error('شناسه رکورد داده تکراری است.');
    project.dataCatalog.push(saved);
    write(project);
    return clone(saved);
  }
  function updateDataRecord(id, input) {
    const project = read(), index = project.dataCatalog.findIndex(item => item.id === String(id));
    if (index < 0) throw new Error('رکورد داده پیدا نشد.');
    const previous = clone(project.dataCatalog[index]);
    const saved = normalizeDataRecord({ ...previous, ...input, id: String(id) }, previous);
    const snapshot = { ...previous }; delete snapshot.revisions;
    saved.revisions = [...(previous.revisions || []), snapshot].slice(-20);
    project.dataCatalog[index] = saved;
    write(project);
    return clone(saved);
  }
  function removeDataRecord(id) {
    const project = read(), before = project.dataCatalog.length;
    project.dataCatalog = project.dataCatalog.filter(item => item.id !== String(id));
    if (project.dataCatalog.length === before) return false;
    write(project);
    return true;
  }
  function importDataRecords(records, mode) {
    if (!Array.isArray(records) || !records.length) throw new Error('فایل هیچ رکورد داده معتبری ندارد.');
    const project = read(), incoming = records.map((item, index) => normalizeDataRecord({ ...item, id: item.id || ('DATA-IMPORT-' + Date.now().toString(36) + '-' + (index + 1)) }));
    const ids = new Set(project.dataCatalog.map(item => item.id));
    const seen = new Set();
    incoming.forEach(item => {
      if (seen.has(item.id)) throw new Error('شناسه تکراری در فایل ورودی: ' + item.id);
      seen.add(item.id);
      if (ids.has(item.id) && mode !== 'replace') throw new Error('شناسه از قبل وجود دارد: ' + item.id + '؛ حالت جایگزینی را انتخاب کنید.');
    });
    const merged = mode === 'replace' ? project.dataCatalog.filter(item => !seen.has(item.id)) : project.dataCatalog.slice();
    project.dataCatalog = merged.concat(incoming);
    write(project);
    return { imported: incoming.length, total: project.dataCatalog.length };
  }
  function commitEngineeringImport(records, equipmentUpdates = [], expectedRevision, metadata = {}) {
    if (!Array.isArray(records) || !records.length) throw new Error('بسته تأییدشده رکوردی برای اعمال ندارد.');
    if (!Array.isArray(equipmentUpdates)) throw new Error('فهرست تغییرات تجهیزات نامعتبر است.');
    const project = read();
    const currentRevision = Number(project.model?.revision || 0);
    if (Number(expectedRevision) !== currentRevision) throw new Error('STALE_WORKING_REVISION: مدل از زمان شروع بررسی تغییر کرده است؛ بسته را دوباره بررسی کنید.');
    const existingIds = new Set((project.dataCatalog || []).map(item => String(item.id)));
    const incoming = records.map((item, index) => normalizeDataRecord({
      ...item,
      id: item.id || ('DATA-ENG-' + Date.now().toString(36).toUpperCase() + '-' + (index + 1))
    }));
    const seen = new Set();
    incoming.forEach(item => {
      if (seen.has(item.id) || existingIds.has(item.id)) throw new Error('شناسه رکورد داده تکراری است: ' + item.id);
      seen.add(item.id);
    });
    const allowed = new Set(['name', 'capacity', 'availability', 'power', 'eff', 'dims']);
    const updates = equipmentUpdates.map(update => {
      const equipment = project.equipment.find(item => item.id === String(update.id));
      if (!equipment) throw new Error('تجهیز هدف در پروژه وجود ندارد: ' + update.id);
      const patch = update.patch && typeof update.patch === 'object' ? { ...update.patch } : {};
      Object.keys(patch).forEach(key => { if (!allowed.has(key)) throw new Error('فیلد تجهیز پشتیبانی نمی‌شود: ' + key); });
      if (patch.name !== undefined) patch.name = String(patch.name).trim();
      ['capacity', 'availability', 'power', 'eff'].forEach(key => {
        if (patch[key] === undefined) return;
        patch[key] = Number(patch[key]);
        if (!Number.isFinite(patch[key]) || patch[key] < 0) throw new Error('مقدار نامعتبر برای ' + key + ' در تجهیز ' + update.id);
        if ((key === 'availability' || key === 'eff') && patch[key] > 100) throw new Error(key + ' باید بین صفر و صد باشد.');
        if (key === 'capacity' && patch[key] <= 0) throw new Error('ظرفیت تجهیز باید بزرگ‌تر از صفر باشد.');
      });
      if (patch.dims !== undefined) {
        if (!Array.isArray(patch.dims) || patch.dims.length !== 3 || patch.dims.some(value => !Number.isFinite(Number(value)) || Number(value) <= 0)) throw new Error('ابعاد تجهیز باید سه مقدار مثبت و عددی باشند.');
        patch.dims = patch.dims.map(Number);
      }
      return { id: String(update.id), patch, dataRecordId: String(update.dataRecordId || ''), dataRecordIds: Array.isArray(update.dataRecordIds) ? update.dataRecordIds.map(String) : (update.dataRecordId ? [String(update.dataRecordId)] : []), dataStatus: String(update.dataStatus || 'APPROVED') };
    });
    incoming.forEach(item => {
      if (item.applyToModel && !updates.some(update => update.dataRecordIds.includes(item.id))) throw new Error('رکورد متصل به مدل فاقد تغییر تجهیز متناظر است: ' + item.id);
    });
    project.dataCatalog = [...(project.dataCatalog || []), ...incoming];
    updates.forEach(update => {
      const equipment = project.equipment.find(item => item.id === update.id);
      Object.assign(equipment, update.patch, {
        status: update.dataStatus || 'APPROVED',
        source: metadata.packageId || 'ENGINEERING_IMPORT',
        dataRecordRef: update.dataRecordId || update.dataRecordIds[update.dataRecordIds.length - 1] || null,
        dataRecordRefs: update.dataRecordIds
      });
    });
    project.lastEngineeringImport = {
      projectId: project.projectId,
      packageId: String(metadata.packageId || ''),
      sourceRevision: String(metadata.sourceRevision || ''),
      sourceFile: String(metadata.sourceFile || ''),
      sourceType: String(metadata.sourceType || ''),
      owner: String(metadata.owner || ''),
      parserFormat: String(metadata.parserFormat || ''),
      checksum: String(metadata.checksum || ''),
      importedRecordIds: incoming.map(item => item.id),
      updatedEquipmentIds: [...new Set(updates.map(item => item.id))],
      appliedAt: new Date().toISOString(),
      basedOnRevision: currentRevision
    };
    const saved = write(project);
    return {
      projectId: saved.projectId,
      previousRevision: currentRevision,
      revision: saved.model.revision,
      importedRecords: incoming.length,
      updatedEquipment: [...new Set(updates.map(item => item.id))],
      packageId: project.lastEngineeringImport.packageId
    };
  }
  function exportDataTemplate() {
    const fields = [
      ['site','SITE-01','crs','site.crs','text'],['site','SITE-01','elevation','site.elevation','m'],
      ['geology','HOLE-001','collar_east','geology.HOLE-001.collar_east','m'],['geology','HOLE-001','cu_grade','geology.HOLE-001.cu_grade','%'],
      ['minePlanning','PHASE-001','bench_elevation','minePlanning.PHASE-001.bench_elevation','m'],['minePlanning','PHASE-001','ore_tonnage','minePlanning.PHASE-001.ore_tonnage','t'],
      ['drillingBlasting','PATTERN-001','hole_diameter','drillingBlasting.PATTERN-001.hole_diameter','mm'],['drillingBlasting','PATTERN-001','burden','drillingBlasting.PATTERN-001.burden','m'],
      ['fleet','TRUCK-001','payload','fleet.TRUCK-001.payload','t'],['fleet','TRUCK-001','cycle_time','fleet.TRUCK-001.cycle_time','min'],
      ['romBlending','STOCKPILE-001','tonnage','romBlending.STOCKPILE-001.tonnage','t'],['romBlending','STOCKPILE-001','cu_grade','romBlending.STOCKPILE-001.cu_grade','%'],
      ['assets','EQ-001','capacity','assets.EQ-001.capacity','t/h'],['assets','EQ-001','availability','assets.EQ-001.availability','%'],['assets','EQ-001','power','assets.EQ-001.power','kW'],
      ['process','STREAM-001','solids_rate','process.STREAM-001.solids_rate','t/h'],['process','STREAM-001','water_flow','process.STREAM-001.water_flow','m3/h'],
      ['laboratory','SAMPLE-001','cu_assay','laboratory.SAMPLE-001.cu_assay','%'],['laboratory','SAMPLE-001','zn_assay','laboratory.SAMPLE-001.zn_assay','%'],
      ['massBalance','STREAM-001','solids_rate','massBalance.STREAM-001.solids_rate','t/h'],['massBalance','STREAM-001','cu_grade','massBalance.STREAM-001.cu_grade','%'],
      ['comminution','TEST-COM-001','bond_work_index','comminution.TEST-COM-001.bond_work_index','kWh/t'],['comminution','TEST-COM-001','p80','comminution.TEST-COM-001.p80','um'],
      ['flotation','TEST-FLOT-001','cu_recovery','flotation.TEST-FLOT-001.cu_recovery','%'],['flotation','TEST-FLOT-001','collector_dosage','flotation.TEST-FLOT-001.collector_dosage','g/t'],
      ['dewatering','TEST-DEW-001','cake_moisture','dewatering.TEST-DEW-001.cake_moisture','%'],['dewatering','TEST-DEW-001','settling_rate','dewatering.TEST-DEW-001.settling_rate','m/h'],
      ['utilities','METER-001','water_flow','utilities.METER-001.water_flow','m3/h'],['utilities','METER-001','power','utilities.METER-001.power','kW'],
      ['reliability','EQ-001','mtbf','reliability.EQ-001.mtbf','h'],['reliability','EQ-001','mttr','reliability.EQ-001.mttr','h'],
      ['hseEnvironment','MONITOR-001','dust','hseEnvironment.MONITOR-001.dust','mg/m3'],['hseEnvironment','MONITOR-001','noise','hseEnvironment.MONITOR-001.noise','dB(A)'],
      ['simulation','SCENARIO-001','feed_target','simulation.SCENARIO-001.feed_target','t/h'],['simulation','SCENARIO-001','duration','simulation.SCENARIO-001.duration','h'],
      ['advisor','DECISION-001','confidence','advisor.DECISION-001.confidence','%'],['advisor','DECISION-001','recommendation','advisor.DECISION-001.recommendation','text'],
      ['economics','COSTBASE-001','capex','economics.COSTBASE-001.capex','USD'],['economics','COSTBASE-001','opex','economics.COSTBASE-001.opex','USD/t'],
      ['reporting','REPORT-001','period','reporting.REPORT-001.period','date'],['reporting','REPORT-001','kpi_value','reporting.REPORT-001.kpi_value','dimensionless'],
      ['changeManagement','CHANGE-001','approval_status','changeManagement.CHANGE-001.approval_status','text'],['changeManagement','CHANGE-001','change_reason','changeManagement.CHANGE-001.change_reason','text'],
      ['integrations','TAG-001','source_system','integrations.TAG-001.source_system','text'],['integrations','TAG-001','tag_name','integrations.TAG-001.tag_name','text']
    ];
    return {
      schemaVersion: 1,
      projectId: read().projectId,
      datasetStatus: 'EMPTY_TEMPLATE',
      instructions: 'Replace UNKNOWN values with source-backed owner data. IDs may be blank; they will be generated on import. Do not mark assumptions as measured. Apply-to-model is false by default.',
      records: fields.map(([domain, entityRef, field, key, unit]) => ({
        domain, entityRef, field, key, value: null, unit,
        dataStatus: 'UNKNOWN', sourceType: 'OWNER_DATA', sourceRef: null,
        measuredAt: null, validFrom: null, validTo: null,
        quality: 'UNVERIFIED', uncertainty: null, uncertaintyUnit: '', approvedBy: null, applyToModel: false, notes: ''
      }))
    };
  }
  function modelSnapshot(project) {
    return clone({
      schemaVersion:project.schemaVersion,projectId:project.projectId,revision:Number(project.model?.revision||0),
      model:project.model,datasetStatus:project.datasetStatus,equipment:project.equipment,
      sceneObjects:project.sceneObjects||[],sceneComponents:project.sceneComponents||[],links:project.links,dataCatalog:project.dataCatalog||[],domains:project.domains||{}
    });
  }
  function fingerprint(value) {
    const source=JSON.stringify(value);let hash=2166136261;
    for(let i=0;i<source.length;i++){hash^=source.charCodeAt(i);hash=Math.imul(hash,16777619);}
    return 'FNV1A32-'+(hash>>>0).toString(16).padStart(8,'0');
  }
  function recordSimulationRun(input) {
    const project=read(),snapshot=input.model_snapshot?{...modelSnapshot(project),...clone(input.model_snapshot)}:modelSnapshot(project);
    snapshot.sceneObjects=snapshot.sceneObjects||clone(project.sceneObjects||[]);
    snapshot.sceneComponents=snapshot.sceneComponents||clone(project.sceneComponents||[]);
    const revision=Number(input.model_revision??snapshot.revision??project.model.revision);
    const record={
      ...clone(input),run_id:String(input.run_id||('RUN-'+Date.now().toString(36).toUpperCase())),
      created_at:input.created_at||new Date().toISOString(),model_revision:revision,
      baseline_revision:input.baseline_revision??project.modelBaseline?.sourceRevision??null,
      solver:String(input.solver||input.type||'UNSPECIFIED'),
      solver_version:String(input.solver_version||'UNVERSIONED'),
      model_fingerprint:fingerprint(snapshot),model_snapshot:snapshot,
      data_status:String(input.data_status||project.datasetStatus||'UNKNOWN'),
      run_validity:input.run_validity||{status:String(input.data_status||project.datasetStatus||'UNKNOWN')==='SYNTHETIC'?'SYNTHETIC_SCREENING':'UNVALIDATED',solverStatus:String(input.result?.status||'UNKNOWN'),calibrated:false,independentlyValidated:false,operationallyValidated:false},
      immutableSnapshot:true
    };
    if(record.baseline_snapshot&&project.modelBaseline)record.baseline_snapshot={...clone(project.modelBaseline),...clone(record.baseline_snapshot),sceneObjects:record.baseline_snapshot.sceneObjects||clone(project.modelBaseline.sceneObjects||[]),sceneComponents:record.baseline_snapshot.sceneComponents||clone(project.modelBaseline.sceneComponents||[])};
    if(project.runs.some(x=>x.run_id===record.run_id))throw new Error('شناسه اجرای شبیه‌سازی تکراری است: '+record.run_id);
    project.runs=[...(project.runs||[]),record].slice(-30);
    publish(project,{changeKind:'simulationRun',runCreated:record.run_id});
    return clone(record);
  }
  function recordScenario(input) {
    const project=read(),scenario={...clone(input),id:String(input.id||('SCN-'+Date.now().toString(36).toUpperCase())),createdAt:input.createdAt||new Date().toISOString(),modelRevision:Number(input.modelRevision??project.model.revision),modelSnapshot:modelSnapshot(project)};
    if(project.scenarios.some(x=>x.id===scenario.id))throw new Error('شناسه سناریوی تکراری است: '+scenario.id);
    project.scenarios=[...(project.scenarios||[]),scenario].slice(-30);
    publish(project,{changeKind:'scenario',scenarioCreated:scenario.id});
    return clone(scenario);
  }
  function getSimulationRun(id) { return clone(read().runs.find(x=>x.run_id===String(id))||null); }
  function isSimulationRunStale(id) { const project=read(),run=project.runs.find(x=>x.run_id===String(id));return run?Number(run.model_revision)!==Number(project.model.revision):null; }
  function duplicateEquipment(id, options={}) {
    const project=read(),source=project.equipment.find(x=>x.id===String(id));
    if(!source)throw new Error('تجهیز برای تکثیر پیدا نشد: '+id);
    let nextId=String(options.id||('EQ-COPY-'+Date.now().toString(36).toUpperCase())),n=2;
    while(project.equipment.some(x=>x.id===nextId))nextId=String(options.id||('EQ-COPY-'+Date.now().toString(36).toUpperCase()))+'-'+n++;
    const copy=clone(source);copy.id=nextId;copy.name=String(options.name||source.name+' · کپی');
    const p=source.position||{x:320,y:0,z:58};
    copy.position={x:Number(p.x||0)+Number(options.offset??5),y:Number(p.y||0),z:Number(p.z||0)+Number(options.offset??5)};
    copy.visible=true;copy.sourceEquipmentId=source.id;copy.status=copy.status||'USER_ASSUMED';
    project.equipment.push(copy);write(project);return clone(copy);
  }
  function clearEquipment(filter={}) {
    const project=read(),ids=Array.isArray(filter.ids)?new Set(filter.ids.map(String)):null;
    const removed=project.equipment.filter(x=>filter.all===true?true:ids?ids.has(x.id):filter.type?x.type===filter.type:false);
    if(!removed.length)return {removedEquipment:0,removedLinks:0,removedIds:[]};
    const removedIds=new Set(removed.map(x=>x.id)),beforeLinks=project.links.length;
    project.equipment=project.equipment.filter(x=>!removedIds.has(x.id));
    project.links=project.links.filter(x=>!removedIds.has(x.from)&&!removedIds.has(x.to));
    project.model.feedNodeIds=(project.model.feedNodeIds||[]).filter(id=>!removedIds.has(id));
    project.model.productNodeIds=(project.model.productNodeIds||[]).filter(id=>!removedIds.has(id));
    write(project);return {removedEquipment:removed.length,removedLinks:beforeLinks-project.links.length,removedIds:[...removedIds]};
  }
  function addProcessLink(input) {
    const project=read(),used=new Set(project.links.map(x=>x.id));
    const item=normalizeProcessLink({...input,id:input?.id||undefined},project.links.length,used);
    project.links.push(item);write(project);return clone(item);
  }
  function updateProcessLink(id,patch) {
    const project=read(),index=project.links.findIndex(x=>x.id===String(id));
    if(index<0)throw new Error('اتصال فرآیندی پیدا نشد: '+id);
    const prior=project.links[index],updated=normalizeProcessLink({...prior,...patch,id:prior.id},index,new Set(project.links.filter((_,i)=>i!==index).map(x=>x.id)));
    project.links[index]=updated;write(project);return clone(updated);
  }
  function duplicateProcessLink(id) {
    const project=read(),prior=project.links.find(x=>x.id===String(id));
    if(!prior)throw new Error('اتصال برای تکثیر پیدا نشد: '+id);
    const used=new Set(project.links.map(x=>x.id)),copy=normalizeProcessLink({...clone(prior),id:undefined,source:'USER_DUPLICATE'},project.links.length,used);
    project.links.push(copy);write(project);return clone(copy);
  }
  function removeProcessLink(id) {
    const project=read(),before=project.links.length;project.links=project.links.filter(x=>x.id!==String(id));
    if(project.links.length===before)return false;write(project);return true;
  }
  function setProcessLinkVisibility(id,visible) {
    const project=read(),link=project.links.find(x=>x.id===String(id));
    if(!link)throw new Error('اتصال فرآیندی پیدا نشد: '+id);
    link.visible=!!visible;write(project);return link.visible;
  }
  function clearProcessLinks(filter={}) {
    const project=read(),ids=Array.isArray(filter.ids)?new Set(filter.ids.map(String)):null,before=project.links.length;
    project.links=project.links.filter(x=>filter.all===true?false:ids?!ids.has(x.id):filter.kind?x.kind!==filter.kind:true);
    const removed=before-project.links.length;if(removed)write(project);return removed;
  }
  function ensureSceneComponentManifest(manifest=[]) {
    if(!Array.isArray(manifest))throw new Error('فهرست اجزای سه‌بعدی معتبر نیست.');
    const project=read(),byId=new Map((project.sceneComponents||[]).map(item=>[item.id,item])),incoming=manifest.map((item,index)=>normalizeSceneComponent(item,index));
    const incomingIds=new Set(),duplicates=[],added=[];
    incoming.forEach(item=>{if(incomingIds.has(item.id))duplicates.push(item.id);incomingIds.add(item.id);});
    if(duplicates.length)throw new Error('شناسه تکراری در صحنه سه‌بعدی: '+duplicates.join(', '));
    let changed=false;
    incoming.forEach(item=>{
      const existing=byId.get(item.id);
      if(!existing){project.sceneComponents.push(item);byId.set(item.id,item);added.push(item.id);changed=true;return;}
      const geometryChanged=item.kind==='MESH'&&String(existing.geometryFingerprint||'')!==String(item.geometryFingerprint||'');
      const next={...existing,ownerId:item.ownerId,ownerName:item.ownerName,name:item.name,kind:item.kind,geometryType:item.geometryType,geometryFingerprint:item.geometryFingerprint,geometryDataComplete:item.geometryDataComplete,geometryVertexCount:item.geometryVertexCount,geometryIndexCount:item.geometryIndexCount,geometryPositionItemSize:item.geometryPositionItemSize,geometryAttributeNames:item.geometryAttributeNames,geometryMaterialTypes:item.geometryMaterialTypes,layer:item.layer,bounds:geometryChanged?item.bounds:existing.bounds,
        baseBounds:geometryChanged?item.bounds:existing.baseBounds,editable:item.editable,status:item.status,equipmentRef:item.equipmentRef,sceneObjectRef:item.sceneObjectRef,sourceRef:item.sourceRef,connectionRef:item.connectionRef,geometryRole:item.geometryRole,orphaned:false};
      const metadataKeys=['ownerId','ownerName','name','kind','geometryType','geometryFingerprint','geometryDataComplete','geometryVertexCount','geometryIndexCount','geometryPositionItemSize','geometryAttributeNames','geometryMaterialTypes','layer','bounds','baseBounds','editable','status','equipmentRef','sceneObjectRef','sourceRef','connectionRef','geometryRole','orphaned'];
      if(metadataKeys.some(key=>JSON.stringify(existing[key]??null)!==JSON.stringify(next[key]??null))){Object.assign(existing,next);changed=true;}
    });
    project.sceneComponents.forEach(item=>{if(!incomingIds.has(item.id)&&item.orphaned!==true){item.orphaned=true;changed=true;}});
    if(changed)write(project);
    return {total:project.sceneComponents.length,active:incoming.length,orphaned:project.sceneComponents.filter(x=>x.orphaned).length,added:added.length};
  }
  function updateSceneComponent(id,patch={}) {
    const project=read(),index=project.sceneComponents.findIndex(item=>item.id===String(id));
    if(index<0)throw new Error('جزء سه‌بعدی پیدا نشد: '+id);
    const previous=project.sceneComponents[index];
    if(previous.orphaned)throw new Error('این جزء دیگر در صحنه فعال نیست و قابل ویرایش نیست.');
    const next={...previous,...patch,id:String(id),updatedAt:new Date().toISOString()};
    if(patch.transform){const merged={};['position','rotation','scale'].forEach(key=>{merged[key]={...(previous.transform?.[key]||{}),...(patch.transform?.[key]||{})};});next.transform=normalizeComponentTransform(merged,previous.baseTransform);}
    project.sceneComponents[index]=normalizeSceneComponent(next,index,previous);
    pushStack(COMPONENT_HISTORY_KEY,{id:String(id),before:clone(previous),after:clone(project.sceneComponents[index])});
    root.localStorage.removeItem(COMPONENT_FUTURE_KEY);
    write(project,{changeKind:'sceneComponent',skipHistory:true});return clone(project.sceneComponents[index]);
  }
  function setSceneComponentVisibility(id,visible){return updateSceneComponent(id,{visible:!!visible}).visible;}
  function addSceneObject(input) {
    const project=read(), item=normalizeSceneObject({...input,id:input?.id||('OBJ-'+Date.now().toString(36).toUpperCase())},project.sceneObjects.length);
    if(project.sceneObjects.some(x=>x.id===item.id))throw new Error('شناسه شیء صحنه تکراری است: '+item.id);
    project.sceneObjects.push(item);write(project);return clone(item);
  }
  function updateSceneObject(id, patch) {
    const project=read(),index=project.sceneObjects.findIndex(x=>x.id===String(id));
    if(index<0)throw new Error('شیء صحنه پیدا نشد: '+id);
    project.sceneObjects[index]=normalizeSceneObject({...project.sceneObjects[index],...patch,id:String(id),updatedAt:new Date().toISOString()},index,project.sceneObjects[index]);
    write(project);return clone(project.sceneObjects[index]);
  }
  function duplicateSceneObject(id, options={}) {
    const project=read(),source=project.sceneObjects.find(x=>x.id===String(id));
    if(!source)throw new Error('شیء مبدأ برای تکثیر پیدا نشد: '+id);
    let nextId=String(options.id||('OBJ-'+Date.now().toString(36).toUpperCase())),n=2;
    while(project.sceneObjects.some(x=>x.id===nextId))nextId=String(options.id||('OBJ-'+Date.now().toString(36).toUpperCase()))+'-'+n++;
    const offset=Number(options.offset??5);
    const copy=normalizeSceneObject({...clone(source),id:nextId,name:String(options.name||source.name+' · کپی'),position:{x:source.position.x+offset,y:source.position.y,z:source.position.z+offset},sourceObjectId:source.id,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},project.sceneObjects.length);
    project.sceneObjects.push(copy);write(project);return clone(copy);
  }
  function removeSceneObject(id) {
    const project=read(),before=project.sceneObjects.length;
    project.sceneObjects=project.sceneObjects.filter(x=>x.id!==String(id));
    if(project.sceneObjects.length===before)return false;write(project);return true;
  }
  function clearSceneObjects(filter={}) {
    const project=read(),ids=Array.isArray(filter.ids)?new Set(filter.ids.map(String)):null;
    const before=project.sceneObjects.length;
    project.sceneObjects=project.sceneObjects.filter(x=>filter.all===true?false:ids?!ids.has(x.id):filter.layer?x.layer!==filter.layer:filter.kind?x.kind!==filter.kind:true);
    const removed=before-project.sceneObjects.length;if(removed)write(project);return removed;
  }
  function setSceneObjectVisibility(id,visible) { return updateSceneObject(id,{visible:!!visible}).visible; }
  function setTwinLayerVisibility(layer,visible) {
    if(!SCENE_LAYERS.includes(String(layer)))throw new Error('لایه ناشناخته است: '+layer);
    const project=read();project.model.layerVisibility={...(project.model.layerVisibility||{}),[layer]:!!visible};write(project);return !!project.model.layerVisibility[layer];
  }
  root.SargazProjectStore = Object.freeze({
    key: KEY,
    load: read,
    save: write,
    registerDataRecord,
    updateDataRecord,
    commitEngineeringImport,
    removeDataRecord,
    importDataRecords,
    exportDataTemplate,
    getDataCatalog() { return clone(read().dataCatalog); },
    addSceneObject, updateSceneObject, duplicateSceneObject, removeSceneObject, clearSceneObjects, setSceneObjectVisibility, setTwinLayerVisibility,
    ensureSceneComponentManifest, updateSceneComponent, setSceneComponentVisibility,
    getSceneComponents() { return clone(read().sceneComponents||[]); },
    recordSimulationRun, recordScenario, getSimulationRun, isSimulationRunStale,
    addProcessLink, updateProcessLink, duplicateProcessLink, removeProcessLink, setProcessLinkVisibility, clearProcessLinks,
    duplicateEquipment, clearEquipment,
    getSimulationRuns() { return clone(read().runs); },
    getSceneObjects() { return clone(read().sceneObjects); },
    getBaseline() { return clone(read().modelBaseline); },
    ensureBaselineGeometry,
    compareBaseline,
    setBaselineFromCurrent() { const project=read(); project.modelBaseline=createBaseline(project,'USER_CONFIRMED_REFERENCE'); return write(project,{replaceBaseline:true}); },
    resetWorkingToBaseline() {
      const project=read(), baseline=project.modelBaseline;
      if(!baseline) throw new Error('مدل مرجع ثبت نشده است.');
      project.model=clone(baseline.model||project.model);
      project.equipment=clone(baseline.equipment||[]);
      project.sceneObjects=clone(baseline.sceneObjects||[]);
      project.sceneComponents=clone(baseline.sceneComponents||[]);
      project.links=clone(baseline.links||[]);
      project.dataCatalog=clone(baseline.dataCatalog||[]);
      project.domains=clone(baseline.domains||{});
      project.datasetStatus=baseline.datasetStatus||project.datasetStatus;
      return write(project);
    },
    undo,
    redo,
    canUndo() { const p=read();return (p.lastMutationKind==='sceneComponent'&&readStack(COMPONENT_HISTORY_KEY).length>0)||readStack(HISTORY_KEY).length>0; },
    canRedo() { const p=read();return (p.lastMutationKind==='sceneComponent'&&readStack(COMPONENT_FUTURE_KEY).length>0)||readStack(FUTURE_KEY).length>0; },
    subscribe(callback) {
      const handler = event => callback(event.detail || null);
      const storageHandler = event => { if (event.key === KEY) callback({ external: true }); };
      root.addEventListener('sargaz:project-updated', handler);
      root.addEventListener('storage', storageHandler);
      return () => { root.removeEventListener('sargaz:project-updated', handler); root.removeEventListener('storage', storageHandler); };
    }
  });
})(window);
