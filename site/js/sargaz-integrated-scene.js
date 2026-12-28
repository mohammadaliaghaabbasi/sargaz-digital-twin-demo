import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
// Master scene revision: SARGAZ-3D-MASTER-LOCK-001 — additive refinement only.

const $=id=>document.getElementById(id);
const canvas=$('world'),host=canvas.parentElement,loading=$('loading'),selection=$('selection');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b1520);scene.fog=new THREE.Fog(0x0b1520,1250,2800);
const camera=new THREE.PerspectiveCamera(43,1,.5,4000);camera.position.set(80,560,780);
const smallGpu=window.innerWidth<760||((navigator.deviceMemory||8)<=4);let renderer,lowPowerRenderer=smallGpu;try{renderer=new THREE.WebGLRenderer({canvas,antialias:!smallGpu,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false})}catch(primaryError){lowPowerRenderer=true;try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'default',failIfMajorPerformanceCaveat:false})}catch(fallbackError){throw new Error('WebGL در این مرورگر قابل راه‌اندازی نیست. '+(fallbackError?.message||primaryError?.message||''))}}
renderer.setPixelRatio(Math.min(devicePixelRatio,lowPowerRenderer?1:1.35));renderer.shadowMap.enabled=!lowPowerRenderer;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.075;controls.enablePan=true;controls.screenSpacePanning=true;controls.minDistance=18;controls.maxDistance=2100;controls.maxPolarAngle=Math.PI*.49;controls.target.set(0,8,0);let cameraTween=null;controls.addEventListener('start',()=>{if(cameraTween){cameraTween=null;controls.enabled=true}});
scene.add(new THREE.HemisphereLight(0xc9d9e3,0x35372f,2.1));
const sun=new THREE.DirectionalLight(0xffdfb1,3.0);sun.position.set(-140,240,130);sun.castShadow=renderer.shadowMap.enabled;sun.shadow.mapSize.set(smallGpu?512:1024,smallGpu?512:1024);sun.shadow.camera.left=-300;sun.shadow.camera.right=300;sun.shadow.camera.top=300;sun.shadow.camera.bottom=-300;scene.add(sun);
const M={
ground:new THREE.MeshStandardMaterial({color:0x303a39,roughness:1}),dark:new THREE.MeshStandardMaterial({color:0x27323a,metalness:.35,roughness:.65}),soil:new THREE.MeshStandardMaterial({color:0x75624b,roughness:1}),
rock:new THREE.MeshStandardMaterial({color:0x887258,roughness:1}),rockLight:new THREE.MeshStandardMaterial({color:0xa18a6c,roughness:1}),
road:new THREE.MeshStandardMaterial({color:0x444846,roughness:1}),concrete:new THREE.MeshStandardMaterial({color:0x68747a,roughness:.9}),
steel:new THREE.MeshStandardMaterial({color:0x718493,metalness:.68,roughness:.38}),steelDark:new THREE.MeshStandardMaterial({color:0x344653,metalness:.55,roughness:.5}),
yellow:new THREE.MeshStandardMaterial({color:0xd3a34f,metalness:.28,roughness:.48}),yellowDark:new THREE.MeshStandardMaterial({color:0x9b7138,metalness:.25,roughness:.58}),
rubber:new THREE.MeshStandardMaterial({color:0x171c20,roughness:.94}),glass:new THREE.MeshStandardMaterial({color:0x568397,metalness:.35,roughness:.22,transparent:true,opacity:.82}),
belt:new THREE.MeshStandardMaterial({color:0x20272a,roughness:.95}),blue:new THREE.MeshStandardMaterial({color:0x4b7f9d,metalness:.3,roughness:.48}),
cyan:new THREE.MeshStandardMaterial({color:0x368c91,metalness:.18,roughness:.35}),green:new THREE.MeshStandardMaterial({color:0x4e8d75,metalness:.2,roughness:.55}),
water:new THREE.MeshStandardMaterial({color:0x267d91,metalness:.12,roughness:.2}),gold:new THREE.MeshStandardMaterial({color:0xc49b58,metalness:.35,roughness:.45}),
white:new THREE.MeshStandardMaterial({color:0xbac3c3,roughness:.7}),red:new THREE.MeshStandardMaterial({color:0x9a5142,roughness:.6})
};
const world=new THREE.Group();scene.add(world);
const registry=new Map(),layers={mine:[],haul:[],feed:[],crushing:[],handling:[],grinding:[],flotation:[],dewatering:[],water:[],product:[],utilities:[]};
const componentRegistry=new Map(),geometryDefinitionCache=new WeakMap();
const componentSlug=value=>encodeURIComponent(String(value||'part').trim()).replace(/%/g,'_').replace(/[^A-Za-z0-9_-]/g,'_').slice(0,56);
function nearestSceneAssembly(object){let node=object;while(node&&node!==world){if(node.userData?.id&&node.userData?.componentId)return node;node=node.parent;}return null;}
function sceneLayerFor(assembly){const u=assembly?.userData||{};if(u.projectLayer)return u.projectLayer;if(['PIPE','CONVEYOR'].includes(String(u.geometryRole||'').toUpperCase()))return 'processConnections';const category=u.category||'';if(['mine','haul'].includes(category))return 'mineTerrain';if(['feed','crushing','handling','grinding','flotation','dewatering','water','product','utilities'].includes(category))return 'plantEquipment';return 'geometryDocuments';}
function transformOf(object){return {position:{x:object.position.x,y:object.position.y,z:object.position.z},rotation:{x:object.rotation.x,y:object.rotation.y,z:object.rotation.z},scale:{x:object.scale.x,y:object.scale.y,z:object.scale.z}};}
function sanitizeGeometryValue(value,depth=0){
 if(value==null||['number','string','boolean'].includes(typeof value))return value;
 if(depth>4)return {type:value?.constructor?.name||typeof value};
 if(value?.isVector2)return {x:value.x,y:value.y};
 if(value?.isVector3)return {x:value.x,y:value.y,z:value.z};
 if(Array.isArray(value)){if(value.length>256)return {type:'ARRAY',length:value.length};return value.map(v=>sanitizeGeometryValue(v,depth+1));}
 if(Array.isArray(value?.points))return {type:value.constructor?.name||'Curve',curveType:value.curveType||null,closed:!!value.closed,tension:Number.isFinite(value.tension)?value.tension:null,points:value.points.slice(0,256).map(p=>sanitizeGeometryValue(p,depth+1)),pointCount:value.points.length};
 return {type:value.type||value.constructor?.name||'OBJECT'};
}
function materialDefinition(material){
 const m=material||{},color=m.color?.getHexString?.();
 const emissive=m.emissive?.getHexString?.(),map=m.map||null;return {type:String(m.type||'UNKNOWN'),color:color?'#'+color:null,emissive:emissive?'#'+emissive:null,emissiveIntensity:Number.isFinite(m.emissiveIntensity)?m.emissiveIntensity:null,metalness:Number.isFinite(m.metalness)?m.metalness:null,roughness:Number.isFinite(m.roughness)?m.roughness:null,opacity:Number.isFinite(m.opacity)?m.opacity:null,transparent:!!m.transparent,wireframe:!!m.wireframe,flatShading:!!m.flatShading,vertexColors:!!m.vertexColors,depthWrite:m.depthWrite!==false,depthTest:m.depthTest!==false,alphaTest:Number.isFinite(m.alphaTest)?m.alphaTest:null,side:Number.isFinite(m.side)?m.side:null,map:map?{type:String(map.type||'Texture'),colorSpace:String(map.colorSpace||''),source:typeof map.image?.src==='string'&&!map.image.src.startsWith('data:')?map.image.src.slice(0,512):null}:null};
}
function geometryValueTruncated(value){if(!value||typeof value!=='object')return false;if(value.type==='ARRAY'&&Number(value.length)>0)return true;if(Number(value.pointCount||0)>Number(value.points?.length||0))return true;if(Array.isArray(value))return value.some(geometryValueTruncated);return Object.values(value).some(geometryValueTruncated);}
function geometryDefinitionFor(object){
 const geometry=object?.geometry;if(!geometry)return null;const materialKey=JSON.stringify((Array.isArray(object.material)?object.material:[object.material]).filter(Boolean).map(materialDefinition)),cached=geometryDefinitionCache.get(geometry);if(cached?.materialKey===materialKey)return cached.definition;
 if(!geometry.boundingBox)geometry.computeBoundingBox();
 const box=geometry.boundingBox,size=box?.getSize(new THREE.Vector3())||new THREE.Vector3(),parameters={};
 Object.entries(geometry.parameters||{}).forEach(([key,value])=>{parameters[key]=sanitizeGeometryValue(value);});
 const position=geometry.attributes?.position,vertexCount=Number(position?.count||0),indexCount=Number(geometry.index?.count||0),samples=[];
 if(position&&vertexCount){const sampleCount=Math.min(16,vertexCount);for(let i=0;i<sampleCount;i++){const index=Math.floor(i*(vertexCount-1)/Math.max(1,sampleCount-1));samples.push([Number(position.getX(index).toFixed(4)),Number(position.getY(index).toFixed(4)),Number((position.itemSize>2?position.getZ(index):0).toFixed(4))]);}}
 const materials=(Array.isArray(object.material)?object.material:[object.material]).filter(Boolean).map(materialDefinition);
 const parametricGeometryTypes=new Set(['BoxGeometry','CapsuleGeometry','CircleGeometry','ConeGeometry','CylinderGeometry','DodecahedronGeometry','IcosahedronGeometry','LatheGeometry','OctahedronGeometry','PlaneGeometry','PolyhedronGeometry','RingGeometry','SphereGeometry','TetrahedronGeometry','TorusGeometry','TorusKnotGeometry','TubeGeometry']),needsVertexData=!parametricGeometryTypes.has(String(geometry.type||'')),storeVertexData=needsVertexData&&vertexCount>0&&vertexCount<=2048&&indexCount<=8192;let vertexData=null,indexData=null;
 if(storeVertexData){if(position.array)vertexData=Array.from(position.array).map(Number);else{vertexData=[];for(let i=0;i<vertexCount;i++){vertexData.push(position.getX(i),position.getY(i));if(position.itemSize>2)vertexData.push(position.getZ(i));if(position.itemSize>3)vertexData.push(position.getW(i));}}if(geometry.index?.array)indexData=Array.from(geometry.index.array).map(Number);}
 const attributeNames=Object.keys(geometry.attributes||{}),attributesReconstructable=attributeNames.every(name=>['position','normal'].includes(name)),dataComplete=(parametricGeometryTypes.has(String(geometry.type||''))&&Object.keys(parameters).length>0&&!geometryValueTruncated(parameters))||(storeVertexData&&attributesReconstructable);
 const payload={type:String(geometry.type||'BufferGeometry'),parameters,attributeNames,vertexCount,indexCount,positionItemSize:Number(position?.itemSize||0),bounds:{x:size.x,y:size.y,z:size.z},groups:(geometry.groups||[]).map(g=>({start:g.start,count:g.count,materialIndex:g.materialIndex})),drawRange:{start:geometry.drawRange?.start??0,count:Number.isFinite(geometry.drawRange?.count)?geometry.drawRange.count:null},samples,materials,dataComplete,vertexData,indexData};
 const raw=JSON.stringify(payload);let hash=2166136261;const hashText=value=>{const str=String(value);for(let i=0;i<str.length;i++){hash^=str.charCodeAt(i);hash=Math.imul(hash,16777619);}};hashText(raw);const hashTypedArray=array=>{if(!array?.buffer)return;const bytes=new Uint8Array(array.buffer,array.byteOffset||0,array.byteLength);for(let i=0;i<bytes.length;i++){hash^=bytes[i];hash=Math.imul(hash,16777619);}};Object.entries(geometry.attributes||{}).forEach(([name,attribute])=>{hashText(name);if(attribute.array)hashTypedArray(attribute.array);else for(let i=0;i<attribute.count;i++){const getters=[attribute.getX,attribute.getY,attribute.getZ,attribute.getW];for(let c=0;c<attribute.itemSize;c++)hashText(getters[c]?getters[c].call(attribute,i):0);}});if(geometry.index?.array)hashTypedArray(geometry.index.array);
 const definition={...payload,fingerprint:'fnv1a32:'+((hash>>>0).toString(16).padStart(8,'0'))};geometryDefinitionCache.set(geometry,{materialKey,definition});return definition;
}
function registerSceneComponent(object,assembly=null,kind='MESH'){
 const parentAssembly=nearestSceneAssembly(object.parent),owner=kind==='ASSEMBLY'?parentAssembly:(assembly||parentAssembly),u=(kind==='ASSEMBLY'?object.userData:owner?.userData)||{},name=String(object.userData?.part||object.userData?.name||object.name||object.type||'جزء هندسی');
 let id;
 if(kind==='ASSEMBLY')id='SCENE-GROUP:'+String(object.userData.id);
 else{const counters=owner?(owner.userData.componentNameCounts||(owner.userData.componentNameCounts={})):environmentComponentNameCounts;const slug=componentSlug(name),ordinal=(counters[slug]||0)+1;counters[slug]=ordinal;id='SCENE-PART:'+(owner?.userData.id||'SITE')+':'+slug+':'+String(ordinal).padStart(3,'0');}
 object.userData.sceneComponentId=id;object.userData.sceneComponentKind=kind;
 let bounds={x:0,y:0,z:0},geometryType=kind==='ASSEMBLY'?'THREE_GROUP':String(object.geometry?.type||'UNKNOWN');
 if(object.geometry){if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();const size=object.geometry.boundingBox?.getSize(new THREE.Vector3());if(size)bounds={x:size.x,y:size.y,z:size.z};}
 else if(kind==='ASSEMBLY'){const box=new THREE.Box3().setFromObject(object),size=box.getSize(new THREE.Vector3());if(!box.isEmpty())bounds={x:size.x,y:size.y,z:size.z};}
 const record={id,ownerId:kind==='ASSEMBLY'?(parentAssembly?.userData.componentId||null):(owner?.userData.componentId||null),name,kind,geometryType,geometryDefinition:geometryDefinitionFor(object),layer:sceneLayerFor(kind==='ASSEMBLY'?object:owner),bounds,baseTransform:transformOf(object),transform:transformOf(object),visible:object.visible!==false,enabled:true,editable:kind==='ASSEMBLY'?!u.projectEquipmentId&&!u.projectSceneObjectId&&!u.systemRoot:!!owner,status:String(u.status||'SYNTHETIC'),equipmentRef:u.projectEquipmentId||null,sceneObjectRef:u.projectSceneObjectId||null,sourceRef:u.sourceRef||null};
 componentRegistry.set(id,{object,record});return id;
}
const environmentComponentNameCounts={};
function isTransientSceneObject(object){let node=object;while(node&&node!==world){const name=String(node.name||'').toUpperCase(),type=String(node.type||'');if(node.userData?.transientScene===true||node.isSprite||/HELPER$/.test(type)||['GRIDHELPER','AXESHELPER','POLARGRIDHELPER','BOX3HELPER','CAMERAHELPER'].includes(type.toUpperCase())||name.includes('GRID')||name.includes('OVERLAY')||name.includes('COMPARISON')||name.includes('DAG-SOLVED')||name.includes('OPERATIONAL-STATE'))return true;node=node.parent;}return false;}
function registerUnclaimedSceneComponents(){world.traverse(object=>{if((object.isMesh||object.isLine||object.isPoints)&&!object.userData.sceneComponentId&&!isTransientSceneObject(object))registerSceneComponent(object,null,'MESH');});}
function removeSceneComponentTree(rootObject){rootObject?.traverse(object=>{const id=object.userData?.sceneComponentId;if(id)componentRegistry.delete(id);});}
function sceneComponentManifest(){return [...componentRegistry.values()].map(({object,record})=>{let bounds=record.bounds;if(object.geometry&&!object.isGroup){if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();const size=object.geometry.boundingBox?.getSize(new THREE.Vector3());if(size)bounds={x:size.x,y:size.y,z:size.z};}else if(object.isGroup&&!Object.values(record.bounds||{}).some(v=>Number(v)>0)){const box=new THREE.Box3().setFromObject(object),size=box.getSize(new THREE.Vector3());if(!box.isEmpty())bounds={x:size.x,y:size.y,z:size.z};}const parent=nearestSceneAssembly(object.parent),meta=record.kind==='ASSEMBLY'?object.userData:(parent?.userData||{});if(!record.baseBounds||!Object.values(record.baseBounds).some(v=>Number(v)>0))record.baseBounds={...bounds};if(!record.baseTransformCaptured){record.baseTransform=transformOf(object);record.baseTransformCaptured=true;}return {...record,geometryDefinition:geometryDefinitionFor(object),baseBounds:record.baseBounds||bounds,baseTransform:record.baseTransform,ownerId:record.kind==='ASSEMBLY'?(parent?.userData.componentId||null):(parent?.userData.componentId||null),ownerName:parent?.userData.name||null,layer:sceneLayerFor(record.kind==='ASSEMBLY'?object:parent),bounds,editable:record.kind==='ASSEMBLY'?!meta.projectEquipmentId&&!meta.projectSceneObjectId&&!meta.systemRoot:!!parent,status:String(meta.status||record.status||'SYNTHETIC'),equipmentRef:meta.projectEquipmentId||null,sceneObjectRef:meta.projectSceneObjectId||null,connectionRef:meta.connectionRef||record.connectionRef||null,geometryRole:meta.geometryRole||record.geometryRole||null,sourceRef:meta.sourceRef||null,transform:transformOf(object),visible:object.visible!==false};});}
function applySceneComponentOverrides(){const project=window.SargazProjectStore?.load?.();if(!project)return;const byId=new Map((project.sceneComponents||[]).map(item=>[item.id,item]));componentRegistry.forEach(({object},id)=>{const item=byId.get(id);if(!item||item.orphaned)return;const u=object.userData||{};if(item.editable){object.position.set(item.transform.position.x,item.transform.position.y,item.transform.position.z);object.rotation.set(item.transform.rotation.x,item.transform.rotation.y,item.transform.rotation.z);object.scale.set(item.transform.scale.x,item.transform.scale.y,item.transform.scale.z);}if(item.visible===false)object.visible=false;else if(u.projectVisible!==false&&!u.twinLayerHidden)object.visible=true;});}
function syncSceneComponentManifest(){const store=window.SargazProjectStore;if(!store?.ensureSceneComponentManifest)return {total:0,active:0,orphaned:0};return store.ensureSceneComponentManifest(sceneComponentManifest());}
const animated=[],ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
function mat(color,metal=.2,rough=.6){return new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough})}
function addMesh(g,geo,material,x=0,y=0,z=0,name=''){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;o.userData.part=name||String(geo?.type||'Mesh')+' @ '+[x,y,z].map(v=>Number(v).toFixed(2)).join(',');g.add(o);registerSceneComponent(o,null,'MESH');return o}
function B(g,x,y,z,w,h,d,m,name){return addMesh(g,new THREE.BoxGeometry(w,h,d),m,x,y,z,name)}
function C(g,x,y,z,rt,rb,h,m,n=24,name=''){return addMesh(g,new THREE.CylinderGeometry(rt,rb,h,n),m,x,y,z,name)}
function S(g,x,y,z,r,m,name=''){return addMesh(g,new THREE.SphereGeometry(r,12,10),m,x,y,z,name)}
function beam(g,a,b,r,m,name=''){const A=new THREE.Vector3(...a),Z=new THREE.Vector3(...b),v=Z.clone().sub(A),o=addMesh(g,new THREE.CylinderGeometry(r,r,v.length(),10),m,...A.add(Z).multiplyScalar(.5).toArray(),name);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o}
function tube(g,pts,r,m,name=''){const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));return addMesh(g,new THREE.TubeGeometry(curve,Math.max(30,pts.length*12),r,8,false),m,0,0,0,name)}
function makeSupportedPipe(parent,pts,r,material,name){
 const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));tube(parent,pts,r,material,name);
 const count=Math.max(2,Math.ceil(curve.getLength()/15));
 for(let i=0;i<=count;i++){const p=curve.getPointAt(i/count);B(parent,p.x,.1,p.z,1.25,.2,1.25,M.concrete,'پد فونداسیون ساپورت لوله');beam(parent,[p.x,.2,p.z],[p.x,Math.max(.35,p.y-r-.28),p.z],.14,M.steelDark,'ستون ساپورت لوله');beam(parent,[p.x-.85,p.y-r-.28,p.z],[p.x+.85,p.y-r-.28,p.z],.1,M.steel,'براکت نگهدارنده لوله')}
}
function makeProcessPipe(id,name,pts,r,material){
 const g=group(id,name,'handling','SYNTHETIC','مسیر مفهومی لوله؛ مسیر، قطر و اتصال واقعی نیازمند مدارک فرآیندی و بازبینی متخصص است.');g.userData.geometryRole='PIPE';
 const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
 const samples=curve.getPoints(Math.max(12,(pts.length-1)*12));g.userData.routeSamples=samples.map(p=>p.toArray());g.userData.routeRadius=[r,r,r];
 tube(g,pts,r,material,name);
 const count=Math.max(2,Math.ceil(curve.getLength()/18));
 for(let i=0;i<=count;i++){const p=curve.getPointAt(i/count);B(g,p.x,.1,p.z,1.2,.2,1.2,M.concrete,'پد ساپورت لوله');beam(g,[p.x,.2,p.z],[p.x,Math.max(.4,p.y-r-.3),p.z],.12,M.steelDark,'پایه ساپورت لوله');}
 return g;
}
function makeRoadRibbon(parent,pts,width,material,name='سطح جاده',thickness=.35){
 const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),steps=Math.max(48,pts.length*16),positions=[],indices=[];
 if(parent?.userData?.id==='HAUL-ROAD'){const routeDivisions=Math.max(12,(pts.length-1)*12);parent.userData.geometryRole='ROAD';parent.userData.routeSamples=Array.from({length:routeDivisions+1},(_,i)=>curve.getPointAt(i/routeDivisions).toArray());parent.userData.routeRadius=[width/2,thickness/2+.12,width/2];}
 for(let i=0;i<=steps;i++){const p=curve.getPointAt(i/steps),tan=curve.getTangentAt(i/steps),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();if(side.lengthSq()<.5)side.set(0,0,1);const l=p.clone().addScaledVector(side,-width/2),r=p.clone().addScaledVector(side,width/2);l.y+=.12;r.y+=.12;positions.push(l.x,l.y,l.z,r.x,r.y,r.z,l.x,l.y-thickness,l.z,r.x,r.y-thickness,r.z)}
 for(let i=0;i<steps;i++){const a=i*4,b=a+4;indices.push(a,a+1,b,a+1,b+1,b,a+2,b+2,a+3,a+3,b+2,b+3,a,b,a+2,b,b+2,a+2,a+1,a+3,b+1,a+3,b+3,b+1)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,material);mesh.name=name;mesh.userData.part=name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);registerSceneComponent(mesh,null,'MESH');return {mesh,curve}
}
function label(text,x,y,z,scale=16){const c=document.createElement('canvas');c.width=640;c.height=144;const q=c.getContext('2d');q.fillStyle='rgba(8,17,27,.91)';q.strokeStyle='#c6a567';q.lineWidth=4;q.roundRect(4,4,632,136,18);q.fill();q.stroke();q.fillStyle='#f0dfbd';q.font='bold 43px Tahoma';q.textAlign='center';q.textBaseline='middle';q.fillText(text,320,72);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));sp.position.set(x,y,z);sp.scale.set(scale,scale*.225,1);world.add(sp);return sp}
function group(id,name,category,status='SYNTHETIC',desc='مدل مفهومی؛ ابعاد و جزئیات باید با مدارک واقعی تطبیق داده شوند.',parent=world){const g=new THREE.Group();g.userData={id,name,category,status,desc,componentNameCounts:{},componentId:'SCENE-GROUP:'+id};registry.set(id,g);layers[category]?.push(g);parent.add(g);registerSceneComponent(g,null,'ASSEMBLY');return g}
function plinth(g,x,z,w,d,h=.6){B(g,x,h/2,z,w,h,d,M.concrete,'فونداسیون بتنی')}
function steelFrame(g,x,z,w,d,h,spacing=4){for(let xx=-w/2;xx<=w/2+.01;xx+=spacing)for(const zz of [-d/2,d/2])beam(g,[x+xx,.4,z+zz],[x+xx,h,z+zz],.23,M.steel,'ستون سازه');for(let yy=3;yy<=h;yy+=3){beam(g,[x-w/2,yy,z-d/2],[x+w/2,yy,z-d/2],.18,M.steelDark,'تیر طولی');beam(g,[x-w/2,yy,z+d/2],[x+w/2,yy,z+d/2],.18,M.steelDark,'تیر طولی');for(let xx=-w/2;xx<w/2;xx+=spacing){beam(g,[x+xx,yy,z-d/2],[x+xx+spacing,yy-3,z-d/2],.11,M.steelDark,'بادبند');beam(g,[x+xx,yy,z+d/2],[x+xx+spacing,yy-3,z+d/2],.11,M.steelDark,'بادبند')}}}
function stairs(g,x,y,z,h=4){for(let i=0;i<12;i++)B(g,x+i*.32,y+i*h/12,z,.65,.16,.9,M.steel,'پله دسترسی');beam(g,[x-.3,y,z-.55],[x+3.4,y+h,z-.55],.07,M.gold,'نرده');beam(g,[x-.3,y,z+.55],[x+3.4,y+h,z+.55],.07,M.gold,'نرده')}
let haulCurve=null,mineSpeedMultiplier=1;
function makeTerrain(){
 const patch=(x,z,w,d)=>{const p=addMesh(world,new THREE.PlaneGeometry(w,d),M.ground,x,0,z,'سطح زمین تراز صفر');p.rotation.x=-Math.PI/2;return p};
 // Ground is deliberately split around the open-pit void; a solid slab here would bury every lower bench.
 patch(145,0,730,270);patch(-200.5,0,29,210);patch(-145,-70,82,70);patch(-145,70,82,70);
 const grid=new THREE.GridHelper(720,144,0x59645f,0x3c4947);grid.position.set(145,.012,0);world.add(grid);
 const pit=group('MINE-PIT','پیت معدن و دیواره‌های پله‌ای','mine');
 const cx=-145,cz=0,outerW=82,outerD=70,bench=5.2,step=4.1;
 for(let i=0;i<7;i++){
  const halfW=outerW/2-i*5.2,halfD=outerD/2-i*4.4,y=-i*step;
  const innerW=Math.max(9,halfW-bench),innerD=Math.max(8,halfD-bench);
  B(pit,cx-halfW+bench/2,y,cz,bench,.9,halfD*2,M.rockLight,'تراس غربی پله');
  B(pit,cx+halfW-bench/2,y,cz,bench,.9,halfD*2,M.rock,'تراس شرقی پله');
  B(pit,cx,y,cz-halfD+bench/2,innerW*2,.9,bench,M.rock,'تراس شمالی پله');
  B(pit,cx,y,cz+halfD-bench/2,innerW*2,.9,bench,M.rockLight,'تراس جنوبی پله');
  B(pit,cx-halfW+bench,y-step/2,cz,.5,step,innerD*2,M.soil,'دیواره قائم غربی');
  B(pit,cx+halfW-bench,y-step/2,cz,.5,step,innerD*2,M.soil,'دیواره قائم شرقی');
  B(pit,cx,y-step/2,cz-halfD+bench,innerW*2,step,.5,M.soil,'دیواره قائم شمالی');
  B(pit,cx,y-step/2,cz+halfD-bench,innerW*2,step,.5,M.soil,'دیواره قائم جنوبی');
 }
 B(pit,cx-outerW/2,1,cz,1.8,1.4,outerD,M.rockLight,'خاکریز ایمنی لبه غربی');
 B(pit,cx+outerW/2,1,cz,1.8,1.4,outerD,M.rockLight,'خاکریز ایمنی لبه شرقی');
 B(pit,cx,1,cz-outerD/2,outerW,1.4,1.8,M.rockLight,'خاکریز ایمنی لبه شمالی');
 B(pit,cx,1,cz+outerD/2,outerW,1.4,1.8,M.rockLight,'خاکریز ایمنی لبه جنوبی');
 B(pit,cx,-26.35,cz,18,.5,16,M.road,'کف نهایی پیت و محل مانور');
 for(let i=0;i<52;i++){const a=i*2.399,r=1.5+(i%7)*1.05,h=.65+(i%4)*.24;const b=B(pit,cx+Math.cos(a)*r,-26.0+h/2,cz+Math.sin(a)*r,1.1+(i%3)*.55,h,.9+(i%4)*.35,i%2?M.rockLight:M.rock,'سنگ خردشده کف پیت');b.rotation.y=a*.37;b.rotation.z=(i%3-1)*.08}
 const rampPts=[[-184,.1,29],[-178,-2,31],[-165,-4.1,28],[-151,-8.2,23],[-139,-12.3,12],[-132,-16.4,-2],[-135,-20.5,-17],[-149,-24.6,-28],[-160,-25.1,-27]];
 makeRoadRibbon(pit,rampPts,10.5,M.road,'رمپ مارپیچ قابل تردد معدن',.42);
 const rampCurve=new THREE.CatmullRomCurve3(rampPts.map(p=>new THREE.Vector3(...p)));
 for(const side of [-1,1]){const edge=[];for(let i=0;i<=48;i++){const p=rampCurve.getPointAt(i/48),t=rampCurve.getTangentAt(i/48),n=new THREE.Vector3(-t.z,0,t.x).normalize();p.addScaledVector(n,side*5.25);p.y+=.8;edge.push(p.toArray())}tube(pit,edge,.22,M.gold,'گارد ایمنی لبه رمپ')}
 for(let i=0;i<30;i++){const level=i%6,halfW=outerW/2-level*5.2,halfD=outerD/2-level*4.4,y=-level*step,side=i%4;let x=cx,z=cz;if(side===0){x=cx-halfW+2.6;z=cz-18+(i%5)*8}else if(side===1){x=cx+halfW-2.6;z=cz-18+(i%5)*8}else if(side===2){x=cx-22+(i%5)*11;z=cz-halfD+2.6}else{x=cx-22+(i%5)*11;z=cz+halfD-2.6}const b=B(pit,x,y+.55,z,1.8+(i%3)*.35,1.1,1.6+(i%2)*.4,i%2?M.rockLight:M.soil,'توده سنگ و باطله روی پله');b.rotation.y=i*.47}
 label('محدوده استخراج · پله‌ها · رمپ و کف پیت',cx,9,cz,24);
}
function makeDrill(id,x,y,z,idx=0){const g=group(id,'دکل حفاری چال '+(idx+1),'mine');B(g,0,.8,0,5,.9,3.2,M.rubber,'شاسی زنجیری');for(let s of [-1,1]){B(g,0,.45,s*1.72,4.6,.65,.48,M.steelDark,'زنجیر');for(let i=0;i<8;i++)C(g,-2.05+i*.58,.42,s*1.72,.18,.18,.25,M.rubber,12,'رولیک زنجیر')}
 B(g,-.7,1.7,0,2.1,1.25,2.2,M.yellow,'موتورخانه');B(g,-1.7,2.4,.15,1.5,1.15,1.6,M.glass,'کابین اپراتور');
 beam(g,[.4,1.8,0],[.85,10.5,0],.38,M.steel,'دکل حفاری');beam(g,[.85,10.5,0],[1.2,11.3,0],.16,M.gold,'هد حفاری');C(g,1.2,5.4,0,.14,.14,6,M.steelDark,12,'میله حفاری');C(g,1.2,2.2,0,.23,.23,.8,M.yellow,12,'مته');beam(g,[-1,1.5,0],[-.3,5.5,0],.12,M.steel,'جک تثبیت');g.position.set(x,y,z);return g}
function makeExcavator(id,x,y,z){const g=group(id,'بیل مکانیکی استخراج','mine');B(g,0,.9,0,6,.8,3.5,M.rubber,'شاسی');for(let s of [-1,1]){B(g,0,.45,s*1.85,5.8,.65,.45,M.steelDark,'زنجیر');for(let i=0;i<9;i++)C(g,-2.5+i*.62,.4,s*1.85,.22,.22,.25,M.rubber,12,'رولیک زنجیر')}
 C(g,0,1.8,0,1.65,1.65,1.3,M.yellow,24,'گردان');B(g,-1,2.7,.3,2,1.55,2,M.yellow,'موتورخانه');B(g,-1.9,3.2,.35,1.3,1.2,1.55,M.glass,'کابین');
 beam(g,[.6,2.8,0],[5.8,8,0],.48,M.yellow,'بوم');beam(g,[5.8,8,0],[10,4.2,0],.34,M.yellowDark,'استیک');beam(g,[10,4.2,0],[11.4,2.3,0],.24,M.steel,'لینک باکت');const bucket=B(g,11.9,1.6,0,2.5,1.5,2.1,M.steelDark,'باکت');bucket.rotation.z=-.45;for(let i=0;i<5;i++)beam(g,[10.8+i*.42,.95,-.8],[11.5+i*.42,.5,-.8],.09,M.gold,'دندانه باکت');g.position.set(x,y,z);return g}
function makeDozer(id,x,z){const g=group(id,'بولدوزر و آماده‌سازی پله','mine');B(g,0,1,0,5,.8,3,M.rubber,'شاسی زنجیری');for(let s of [-1,1])B(g,0,.45,s*1.6,4.7,.6,.4,M.steelDark,'زنجیر');B(g,-.5,2,0,2,1.4,2,M.yellow,'موتورخانه');B(g,-1.2,2.65,.1,1.2,.9,1.5,M.glass,'کابین');B(g,3,1.25,0,.5,2.1,4.6,M.steel,'تیغه بولدوزر');g.position.set(x,0,z);return g}
function makeLoader(id,x,z){const g=group(id,'لودر چرخ‌لاستیکی','mine');B(g,0,1.3,0,4.8,1.1,2.7,M.yellow,'شاسی');B(g,-1,2.3,0,1.5,1.2,2,M.glass,'کابین');for(let xw of [-1.6,1.6])for(let zw of [-1.55,1.55]){const w=C(g,xw,.85,zw,.85,.85,.6,M.rubber,20,'چرخ لودر');w.rotation.x=Math.PI/2;C(g,xw,.85,zw,.38,.38,.63,M.steel,16,'رینگ')}
 beam(g,[1.2,1.8,1],[4.4,2.2,1],.2,M.yellowDark,'بازوی لودر');beam(g,[1.2,1.8,-1],[4.4,2.2,-1],.2,M.yellowDark,'بازوی لودر');B(g,5,1.4,0,2,.8,2.4,M.steelDark,'باکت لودر');g.position.set(x,0,z);return g}
function makeTruck(id,x,z,phase){const g=group(id,'دامپتراک معدنی '+id.split('-').at(-1),'haul','SYNTHETIC','دامپتراک نمایشی با جزئیات شاسی، محورها، چرخ‌ها، کابین و اتاق بار؛ مشخصات واقعی ناوگان تأیید نشده است.');B(g,0,2,0,10,1.1,4.6,M.yellowDark,'شاسی اصلی');B(g,-3,3.1,.15,3.1,2.3,4.1,M.yellow,'کابین راننده');B(g,-3.3,3.55,.1,2.4,1.3,4,M.glass,'شیشه کابین');B(g,2.4,3.35,0,5.8,1.1,4.5,M.rockLight,'اتاق بار');for(let s of [-1,1]){for(let xw of [-3.6,0,3.5]){const wheel=C(g,xw,1.25,s*2.45,1.05,1.05,.72,M.rubber,24,'لاستیک معدنی بزرگ');wheel.rotation.x=Math.PI/2;const hub=C(g,xw,1.25,s*2.45, .48,.48,.75,M.steel,20,'رینگ');hub.rotation.x=Math.PI/2;}}
 for(let s of [-1,1])beam(g,[1.4,2.2,s*1.4],[3.3,4.8,s*1.4],.17,M.steel,'جک هیدرولیک اتاق بار');B(g,-5,2.6,0,.35,1.1,4.5,M.white,'سپر جلو');g.position.set(x,0,z);g.userData.routePhase=phase;animated.push(g);return g}
function makeMineToPlantRoad(){
 const g=group('HAUL-ROAD','جاده حمل پیوسته معدن تا کارخانه','haul');const pts=[[-103,.05,25],[-84,.05,25],[-62,.05,25],[-40,.05,25],[-18,.05,25],[4,.05,25],[22,.05,25],[28,.05,18]];
 const built=makeRoadRibbon(g,pts,12,M.road,'سطح جاده حمل',.48);haulCurve=built.curve;
 for(const side of [-1,1]){const edge=[];for(let i=0;i<=48;i++){const p=haulCurve.getPointAt(i/48),t=haulCurve.getTangentAt(i/48),n=new THREE.Vector3(-t.z,0,t.x).normalize();p.addScaledVector(n,side*6);p.y+=.22;edge.push(p.toArray())}tube(g,edge,.16,M.gold,'شانه و لبه جاده')}
 for(let i=0;i<34;i++){const t=(i+.5)/34,p=haulCurve.getPointAt(t),tan=haulCurve.getTangentAt(t),dash=B(g,p.x,.24,p.z,1.8,.07,.18,M.white,'خط‌کشی مسیر');dash.rotation.y=Math.atan2(tan.z,tan.x)}
 label('مسیر حمل کانسنگ از معدن به کارخانه',-52,16,14,20);return g
}
function makeConveyor(id,name,a,b,width=.95){const g=group(id,name,'handling');g.userData.geometryRole='CONVEYOR';const A=new THREE.Vector3(...a),Z=new THREE.Vector3(...b),v=Z.clone().sub(A),len=v.length(),mid=A.clone().add(Z).multiplyScalar(.5);const routeDivisions=Math.max(2,Math.ceil(len/5));g.userData.routeSamples=Array.from({length:routeDivisions+1},(_,i)=>A.clone().lerp(Z,i/routeDivisions).toArray());g.userData.routeRadius=[width/2,.35,width/2];const belt=B(g,mid.x,mid.y,mid.z,len,.22,width,M.belt,'تسمه نقاله');belt.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),v.clone().normalize());for(let i=0;i<=Math.floor(len/2.5);i++){const p=A.clone().lerp(Z,i/Math.floor(len/2.5)),zl=p.z-width*.65,zr=p.z+width*.65,top=p.y-.22;beam(g,[p.x,.12,zl],[p.x,top,zl],.13,M.steel,'ستون نگهدارنده نوار تا فونداسیون');beam(g,[p.x,.12,zr],[p.x,top,zr],.13,M.steel,'ستون نگهدارنده نوار تا فونداسیون');beam(g,[p.x,.28,zl],[p.x,.28,zr],.09,M.steelDark,'کلاف پای ستون');beam(g,[p.x,top-.25,zl],[p.x,top-.25,zr],.09,M.steelDark,'تیر عرضی زیر نوار');if(p.y>1.5){beam(g,[p.x,.35,zl],[p.x,top-.4,zr],.07,M.steelDark,'بادبند خرپایی پایه نوار');beam(g,[p.x,.35,zr],[p.x,top-.4,zl],.07,M.steelDark,'بادبند خرپایی پایه نوار')}const r=C(g,p.x,p.y-.05,p.z,.12,.12,width*1.55,M.steelDark,10,'رولیک نوار');r.rotation.x=Math.PI/2}
 const drumA=C(g,A.x,A.y,A.z,.42,.42,width*1.5,M.steel,20,'درام ابتدا');drumA.rotation.x=Math.PI/2;const drumB=C(g,Z.x,Z.y,Z.z,.42,.42,width*1.5,M.steel,20,'درام انتها');drumB.rotation.x=Math.PI/2;
 for(let s of [-1,1])beam(g,[A.x,A.y-.3,A.z+s*width*.7],[Z.x,Z.y-.3,Z.z+s*width*.7],.07,M.steelDark,'ریل نوار');g.position.set(0,0,0);return g}
function makeCrusher(){const g=group('JAW-CRUSHER','سنگ‌شکن فکی اولیه','crushing');plinth(g,0,0,17,14,1.2);steelFrame(g,0,0,12,10,13,4);B(g,0,7,0,5,5,5,M.steelDark,'بدنه سنگ‌شکن');B(g,0,7,2.3,3.1,4.4,.3,M.steel,'فک ثابت');const jaw=B(g,0,7,-2.3,3.1,4.4,.3,M.yellowDark,'فک متحرک');jaw.rotation.x=.12;for(let i=0;i<5;i++){beam(g,[-1.3,5+i*.8,2.6],[1.3,5+i*.8,2.6],.08,M.gold,'دندانه فک')}for(let s of [-1,1]){const fly=C(g,s*4.2,7,-1.5,2.1,2.1,.7,M.yellow,48,'فلایویل');fly.rotation.z=Math.PI/2;beam(g,[s*4.2,7,-1.5],[s*4.2,7,2],.24,M.steelDark,'محور فلایویل')}B(g,-4,2,0,3,2,3,M.steelDark,'موتور الکتریکی');B(g,0,1,-1,5,1,5,M.concrete,'فونداسیون');label('خردایش اولیه',48,20,0,13);return g}
function makeScreen(id,x,z,level=0){const g=group(id,'سرند ارتعاشی چندطبقه '+id,'crushing');plinth(g,0,0,12,9,1);for(let s of [-1,1])for(let xx of [-3.7,3.7])beam(g,[xx,.8,s*2.5],[xx,5.5+level,s*2.5],.17,M.steel,'فنر سرند');const deck=B(g,0,4.5+level,0,9,1.15,6,M.steelDark,'بدنه سرند');deck.rotation.z=-.12;for(let i=0;i<3;i++){const mesh=B(g,0,4.8+level+i*.28,0,8.5,.1,5.5,i===0?M.gold:M.steel,'عرشه مشبک سرند');mesh.rotation.z=-.12}B(g,0,2.2,0,8,.35,5,M.concrete,'پایه');B(g,0,6.1+level,0,2,.5,2,M.yellow,'محرک ارتعاشی');g.position.set(x,0,z);return g}
function makeConeCrusher(){const g=group('CONE-CRUSHER','سنگ‌شکن مخروطی ثانویه','crushing');plinth(g,0,0,12,11,1);C(g,0,3.5,0,3.4,2.7,5.8,M.steelDark,32,'هاوزینگ مخروطی');C(g,0,5,0,1.5,.35,4.8,M.yellow,24,'مخروط خردایش');C(g,0,7.3,0,3.8,3.8,.8,M.steel,32,'کلاهک سنگ‌شکن');B(g,-4,2,0,3,2.2,3,M.dark,'موتور محرک');beam(g,[-2,2,0],[0,2,0],.3,M.gold,'کوپلینگ');return g}
function makeBin(){const g=group('FINE-ORE-BIN','فاین‌بین و بافر خوراک','feed');C(g,0,8,0,4.8,4.8,9,M.steel,32,'بدنه استوانه‌ای مخزن');C(g,0,2.7,0,1.6,4.8,2.7,M.steelDark,32,'قیف مخروطی');C(g,0,1,0,1.5,1.5,1,M.yellow,20,'فیدر تخلیه');for(let a=0;a<4;a++){const ang=a*Math.PI/2;beam(g,[Math.cos(ang)*3.5,.5,Math.sin(ang)*3.5],[Math.cos(ang)*3.5,6,Math.sin(ang)*3.5],.2,M.steelDark,'پایه مخزن')}stairs(g,-6,.5,0,4);return g}
function makeBallMill(){const g=group('BALL-MILL','آسیاب گلوله‌ای و انتقال قدرت','grinding');plinth(g,0,0,23,13,1.4);const shell=C(g,0,6,0,4.3,4.3,14,M.blue,48,'پوسته آسیاب');shell.rotation.x=Math.PI/2;for(let x of [-7.2,7.2]){const head=C(g,x,6,0,4.5,4.5,1.1,M.steel,48,'هد انتهایی آسیاب');head.rotation.x=Math.PI/2;const tr=C(g,x*1.13,6,0,1.5,1.5,1.6,M.steelDark,32,'ترانیون');tr.rotation.x=Math.PI/2;C(g,x*1.25,6,0,2.2,2.2,1.2,M.gold,32,'یاتاقان اصلی').rotation.x=Math.PI/2}
 B(g,-10,2,0,5,3,6,M.steelDark,'موتور آسیاب');B(g,-8,2,0,3,1,3,M.gold,'گیربکس');beam(g,[-8,2,0],[-7,6,0],.4,M.steel,'کوپلینگ');for(let i=0;i<8;i++){const a=i*Math.PI/4;beam(g,[Math.cos(a)*4.2,6+Math.sin(a)*4.2,-5],[Math.cos(a)*4.2,6+Math.sin(a)*4.2,5],.08,M.gold,'ریب پوسته')}steelFrame(g,0,0,19,10,3,6);label('آسیاب و طبقه‌بندی',160,21,-4,13);return g}
function makeCyclones(){const g=group('CYCLONE-BANK','بانک هیدروسیکلون و مانیفولد','grinding');for(let i=0;i<6;i++){const x=(i%3)*3.1-3.1,z=Math.floor(i/3)*3-1.5;C(g,x,6,z,1.05,1.05,1.1,M.blue,24,'بدنه سیکلون');C(g,x,4.7,z,.95,.18,2.2,M.blue,24,'مخروط سیکلون');C(g,x,3.35,z,.18,.18,1.1,M.steelDark,16,'ته‌ریز');C(g,x,7,z,.35,.35,1.1,M.steel,16,'لوله سرریز');}
 tube(g,[[-5,7,0],[0,8,0],[5,7,0]],.32,M.steel,'مانیفولد خوراک');steelFrame(g,0,0,11,8,9,5);g.position.set(180,0,-30);return g}
function makeSump(id,name,x,z){const g=group(id,name,'grinding');B(g,0,.5,0,6,1,5,M.concrete,'حوضچه سامپ');B(g,0,1.1,0,5,.25,4,M.water,'سطح پالپ');for(let i=0;i<2;i++){C(g,-1+i*2,2,0,.8,.8,1.5,M.steelDark,24,'بدنه پمپ');C(g,-1+i*2,3,0,.28,.28,.6,M.yellow,16,'موتور پمپ');tube(g,[[-1+i*2,2,0],[-1+i*2,4,0],[0,4,0]],.14,M.steel,'لوله دهش')}g.position.set(x,0,z);return g}
function makeConditioning(id,name,x,z){const g=group(id,name,'flotation');C(g,0,3.8,0,3,3,7,M.blue,40,'مخزن آماده‌سازی');C(g,0,7.45,0,3.05,3.05,.25,M.steel,40,'سقف مخزن');beam(g,[0,4,0],[0,9,0],.18,M.steel,'شفت همزن');for(let i=0;i<4;i++){const a=i*Math.PI/2;beam(g,[0,4.5,0],[Math.cos(a)*2,4.5,Math.sin(a)*2],.16,M.gold,'پروانه همزن')}C(g,0,9.3,0,.65,.65,1.2,M.yellow,20,'گیربکس همزن');for(let a=0;a<4;a++){const ang=a*Math.PI/2;beam(g,[Math.cos(ang)*3,.5,Math.sin(ang)*3],[Math.cos(ang)*3,5,Math.sin(ang)*3],.13,M.steelDark,'پایه مخزن')}stairs(g,-4,.4,0,3);g.position.set(x,0,z);return g}
function makeFlotation(id,name,x,z,color){const g=group(id,name,'flotation');const n=6;plinth(g,0,0,35,13,.8);for(let i=0;i<n;i++){const xx=(i-(n-1)/2)*5.2;B(g,xx,2.2,0,4.7,4.2,8.8,M.steelDark,'سلول فلوتاسیون');B(g,xx,4.35,0,4.45,.18,8.5,M.cyan,'سطح پالپ');C(g,xx,5.1,0,.72,.72,1.2,M.yellow,24,'موتور همزن');beam(g,[xx,4.6,0],[xx,2,0],.13,M.steel,'شفت همزن');for(let a=0;a<4;a++){const ang=a*Math.PI/2;beam(g,[xx,2.2,0],[xx+Math.cos(ang)*1.1,2.2,Math.sin(ang)*1.1],.12,M.gold,'پروانه سلول')}for(let s of [-1,1])beam(g,[xx,4.7,s*4.7],[xx+1,4.7,s*4.7],.09,M.steel,'لبه سرریز')}
 steelFrame(g,0,0,34,13,7,5);for(let i=0;i<n-1;i++)beam(g,[(i-2.5)*5.2,5.3,-5],[(i-1.5)*5.2,5.3,-5],.12,M.gold,'پل دسترسی');for(let i=0;i<n;i++)tube(g,[[(i-2.5)*5.2,5.6,5],[(i-2.5)*5.2,7,7]],.12,M.steel,'خط هوای سلول');g.position.set(x,0,z);label(name,x,15,z,13);return g}
function makeReagents(){const g=group('REAGENT-STATION','ایستگاه آماده‌سازی و تزریق معرف','flotation');plinth(g,0,0,24,16,.8);for(let i=0;i<4;i++){const x=-8+i*5;C(g,x,3,0,1.8,1.8,5.5,i%2?M.blue:M.green,28,'مخزن معرف');C(g,x,5.85,0,1.85,1.85,.25,M.steel,28,'درپوش مخزن');C(g,x,6.7,0,.65,.65,1.2,M.yellow,20,'موتور میکسر');}
for(let i=0;i<6;i++){B(g,-8+i*3.1,1,7,1.5,1.8,1.6,M.steelDark,'پمپ دوزینگ');tube(g,[[-8+i*3.1,2,7],[-8+i*3.1,3,3],[0,3,0]],.08,M.gold,'لوله تزریق معرف')}steelFrame(g,0,0,22,14,8,6);return g}
function makeThickener(id,name,x,z,radius,reported=false){const category=id==='TAIL-THICKENER'?'water':'dewatering';const g=group(id,name,category,reported?'PUBLIC_REPORTED_EQUIPMENT_FAMILY':'SYNTHETIC','مدل سه‌بعدی تجهیز آبگیری؛ محل و ابعاد نصب جز موارد صریحاً گزارش‌شده، تأیید نشده است.');C(g,0,.16,0,radius+1.1,radius+1.1,.32,M.concrete,64,'فونداسیون حلقوی تیکنر');C(g,0,1,0,radius,radius,1.6,M.water,64,'حوضچه تیکنر');C(g,1.5,1.9,0,.5,.5,1.5,M.steel,24,'ستون مرکزی');C(g,0,2.5,0,1.3,1.3,.55,M.gold,32,'درایو مرکزی');beam(g,[-radius,2.15,0],[radius,2.15,0],.2,M.steel,'پل تیکنر');beam(g,[0,2.1,-radius*.9],[0,2.1,radius*.9],.12,M.steelDark,'بازوی پارویی');beam(g,[-radius*.8,1.5,-radius*.35],[radius*.8,1.5,radius*.35],.12,M.steelDark,'بازوی پارویی دوم');for(let i=0;i<10;i++){const a=i*Math.PI*2/10;beam(g,[Math.cos(a)*radius*.76,1.1,Math.sin(a)*radius*.76],[Math.cos(a)*radius*.9,.4,Math.sin(a)*radius*.9],.07,M.gold,'پره پارویی')}tube(g,[[-radius-3,3,0],[-radius*.5,3,0],[0,3,0]],.18,M.steel,'لوله خوراک');tube(g,[[0,2,0],[radius*.6,2.4,0],[radius+3,2.4,0]],.16,M.cyan,'کانال سرریز');g.position.set(x,0,z);return g}
function makeFilterPress(id,name,x,z){const g=group(id,name,'dewatering');plinth(g,0,0,17,9,.8);for(let s of [-1,1])beam(g,[-7,.7,s*2.6],[7,.7,s*2.6],.3,M.steel,'تای‌بار فیلترپرس');B(g,-7,3,0,1,5,7,M.steelDark,'صفحه ثابت');B(g,7,3,0,1,5,7,M.steelDark,'صفحه متحرک');for(let i=0;i<18;i++){const x=-5.8+i*.68;B(g,x,3,0,.35,4.1,5.8,i%2?M.blue:M.steel,'صفحه فیلتر');}
C(g,8.8,3,0,.6,.6,3,M.yellow,24,'سیلندر هیدرولیک');B(g,-5,5.8,0,4,.35,7,M.steel,'ریل بالایی');B(g,5,1.2,0,4,.3,7,M.steelDark,'سینی جمع‌آوری کیک');B(g,-9,1.7,0,2.2,2.2,3,M.yellowDark,'پاورپک هیدرولیک');tube(g,[[-9,2,0],[-7,4,0],[8,4,0]],.12,M.gold,'شلنگ هیدرولیک');stairs(g,-9,.5,4,2);g.position.set(x,0,z);return g}
function makeTank(id,name,x,z,r=3,h=7){const g=group(id,name,'water');C(g,0,h/2,0,r,r,h,M.blue,36,'پوسته مخزن آب');C(g,0,h+.1,0,r*1.02,r*1.02,.25,M.steel,36,'سقف مخزن');for(let i=0;i<4;i++){const a=i*Math.PI/2;beam(g,[Math.cos(a)*r*.8,.5,Math.sin(a)*r*.8],[Math.cos(a)*r*.8,h,Math.sin(a)*r*.8],.14,M.steelDark,'پایه مخزن')}tube(g,[[-r,2,0],[-r-2,2,0],[-r-2,4,0]],.14,M.cyan,'خط ورودی آب');tube(g,[[r,3,0],[r+2,3,0],[r+2,1,0]],.14,M.cyan,'خط خروجی آب');g.position.set(x,0,z);return g}
function makeConcentrateShed(id,name,x,z,color){const g=group(id,name,'product');B(g,0,.4,0,26,.8,18,M.concrete,'فونداسیون انبار روی تراز زمین');steelFrame(g,0,0,24,16,13,6);for(let xx of [-12,12])for(let zz of [-8,8])beam(g,[xx,12,zz],[0,17,zz],.18,M.steel,'خرپای سقف');const roof=B(g,0,13,0,25,.5,18,M.steelDark,'سقف سوله');roof.rotation.z=0;const pile=addMesh(g,new THREE.ConeGeometry(6,4,12),color,0,3,0,'دپوی کنسانتره');pile.scale.set(1.7,1,1.1);makeConveyor(id+'-LOAD','نوار بارگیری محصول',[x,2,z],[x+19,4,z],.8);g.position.set(x,0,z);return g}
function makeUtilities(){
 let g=group('SUBSTATION','پست برق، ترانسفورماتور و MCC','utilities');plinth(g,0,0,22,15,.8);for(let i=0;i<3;i++){B(g,-7+i*7,3,0,4,5,5,M.steelDark,'ترانسفورماتور');for(let j=0;j<4;j++)C(g,-8.2+i*7+j*.8,6,0,.18,.18,1.5,M.white,12,'بوشینگ برق')}B(g,0,1.8,7,15,3,3,M.blue,'تابلوهای MCC');steelFrame(g,0,0,22,14,8,6);g.position.set(145,0,100);
 g=group('WORKSHOP','تعمیرگاه و کارگاه نگهداری','utilities');B(g,0,4,0,30,8,22,M.concrete,'سوله تعمیرگاه');B(g,0,8,0,30,.5,22,M.steelDark,'سقف تعمیرگاه');for(let x of [-9,0,9])B(g,x,3,11.2,5,5,.25,M.yellow,'در صنعتی');beam(g,[-12,7,0],[12,7,0],.25,M.gold,'ریل جرثقیل سقفی');B(g,0,7,0,2,.7,2,M.yellow,'جرثقیل سقفی');g.position.set(185,0,100);
 g=group('LAB','آزمایشگاه نمونه‌برداری و کنترل کیفیت','utilities');B(g,0,2,0,20,4,14,M.white,'ساختمان آزمایشگاه');for(let x of [-6,-2,2,6])B(g,x,1.2,0,2.5,1.2,2,M.steelDark,'میز آزمایش');B(g,0,3.5,0,8,.25,5,M.steel,'سقف');g.position.set(115,0,-95);
 g=group('CONTROL-ROOM','اتاق کنترل و اپراتور','utilities');B(g,0,2,0,18,4,12,M.concrete,'ساختمان کنترل');B(g,0,4.1,0,18,.25,12,M.steelDark,'سقف');for(let x=-5;x<=5;x+=2.5)B(g,x,2.2,5.9,2,.9,.12,M.glass,'پنجره اتاق کنترل');for(let x=-4;x<=4;x+=4)B(g,x,1,0,3,1.2,1.5,M.dark,'کنسول اپراتور');g.position.set(75,0,-95);
}
function makeAncillaries(){for(let i=0;i<5;i++){const x=140+i*9;const g=group('PUMP-'+(i+1),'پمپ و ایستگاه انتقال پالپ '+(i+1),'grinding');B(g,0,.6,0,5,1.2,4,M.concrete,'فونداسیون پمپ');C(g,0,2,0,1,1,1.8,M.steelDark,24,'پوسته پمپ');C(g,0,3.2,0,.55,.55,1,M.yellow,20,'موتور پمپ');tube(g,[[-1,2,0],[-2,2,0],[-2,4,0]],.16,M.steel,'لوله پالپ');g.position.set(x,0,65)}
 // road lights and tree clusters as contextual scale
 for(let x=-185;x<=135;x+=22)for(let z of [-75,75]){C(world,x,2,z,.2,.3,4,M.steel,8,'پایه روشنایی');B(world,x,4.2,z,.9,.18,.35,M.gold,'چراغ محوطه')}
}
function makeWholeSite(){
 makeTerrain();
 // mining fleet and faces
 for(let i=0;i<3;i++)makeDrill('DRILL-RIG-'+(i+1),-165+i*20,-4.1,-28,i);
 makeExcavator('EXCAVATOR-01',-165,-8.2,24);makeExcavator('EXCAVATOR-02',-117,-8.2,-10);
 makeDozer('DOZER-01',-186,-32);makeLoader('LOADER-01',-110,34);
 makeMineToPlantRoad();
 for(let i=0;i<5;i++)makeTruck('DUMP-TRUCK-'+(i+1),-105+i*17,25-(i%2)*9,i*.7);
 // feed and primary / secondary crushing
 const rom=group('ROM-PILE','دپوی سنگ معدن ROM','feed');const pile=addMesh(rom,new THREE.ConeGeometry(13,10,16),M.rockLight,0,5,0,'توده سنگ ROM');pile.scale.set(1.7,1,1.25);B(rom,0,.5,0,38,1,26,M.concrete,'سکوی دپو');B(rom,0,1.8,12,24,2,1,M.steelDark,'دیوار حائل');rom.position.set(0,0,0);
 const gr=group('GRIZZLY','گریزلی و هاپر دریافت','feed');B(gr,0,1,0,13,2,12,M.steelDark,'هاپر دریافت');for(let i=0;i<12;i++)beam(gr,[-5,3,-5+i*.9],[5,3,-5+i*.9],.13,M.steel,'میله گریزلی');B(gr,0,.2,0,15,.4,14,M.concrete,'فونداسیون هاپر');gr.position.set(22,0,0);
 const cr=makeCrusher();cr.position.set(48,0,0);
 makeScreen('VIB-SCREEN-01',76,-11,0);makeScreen('VIB-SCREEN-02',76,11,1);
 const cone=makeConeCrusher();cone.position.set(104,0,0);
 const bin=makeBin();bin.position.set(130,0,0);
 makeConveyor('BELT-ROM-CR','نوار نقاله ROM تا گریزلی',[19,6,0],[22,5,0],1.3);
 makeConveyor('BELT-GRIZZLY-CRUSHER','نوار خوراک گریزلی به سنگ‌شکن',[29,8,0],[39,9,0],1.15);
 makeConveyor('BELT-CR-SCREEN','نوار خروجی سنگ‌شکن به سرند',[55,9,0],[69,8,-7],1.05);
 makeConveyor('BELT-SCREEN-CONE','نوار برگشتی سرند به مخروطی',[83,7,11],[104,8,0],.95);
 makeConveyor('BELT-CONE-BIN','نوار محصول خردایش به فاین‌بین',[111,8,0],[130,11,0],1.0);
 // covered transfer stations / chutes
 for(let i=0;i<4;i++){const x=30+i*24;const g=group('TRANSFER-CHUTE-'+(i+1),'شوت انتقال مواد '+(i+1),'handling');B(g,0,3,0,3,5,3,M.steelDark,'بدنه شوت');C(g,0,5,0,2.1,2.1,1.1,M.steel,16,'قیف ورودی');g.position.set(x,0,-24)}
 // grinding, classification, slurry pumping
 const mill=makeBallMill();mill.position.set(160,0,0);
 const cycl=makeCyclones(); // set already at local x75
 for(let i=0;i<3;i++)makeSump('SUMP-PUMP-'+(i+1),'سامپ و پمپ پالپ '+(i+1),145+i*20,30);
 makeConveyor('BELT-FEED-MILL','نوار خوراک فاین‌بین به آسیاب',[134,10,0],[153,8,0],.9);
 // flotation process in two branches; labels and physical piping
 makeConditioning('COND-TANK-CU','مخزن آماده‌سازی پالپ مس',210,-32);
 makeFlotation('FLOT-CU','بانک فلوتاسیون مس',244,-32,M.green);
 makeConditioning('COND-TANK-ZN','مخزن آماده‌سازی پالپ روی',210,32);
 makeFlotation('FLOT-ZN','بانک فلوتاسیون روی',244,32,M.blue);
 makeReagents();const reag=registry.get('REAGENT-STATION');reag.position.set(210,0,78);
 const reagentHeader=group('REAGENT-HEADER','مانیفولد توزیع معرف','handling');B(reagentHeader,0,4,0,2.4,.8,2.4,M.steelDark,'بدنه مانیفولد');C(reagentHeader,0,4.6,0,.35,.35,1.1,M.gold,20,'کلکتور اصلی');reagentHeader.position.set(220,0,78);
 makeProcessPipe('PIPE-MILL-CYCLONE','خط پالپ آسیاب به هیدروسیکلون',[[160,5,0],[170,5,-12],[180,6,-30]],.32,M.cyan);
 makeProcessPipe('BELT-MILL-CU','خط لوله پالپ طبقه‌بندی تا آماده‌سازی مس',[[180,5,-30],[190,5,-30],[198,5,-32],[210,5,-32]],.3,M.cyan);
 makeProcessPipe('BELT-MILL-ZN','خط لوله پالپ طبقه‌بندی تا آماده‌سازی روی',[[180,5,-30],[190,5,-10],[198,5,20],[210,5,32]],.3,M.cyan);
 // concentrate and tailings thickening
 makeThickener('CU-THICKENER','تیکنر کنسانتره مس',310,-44,8,false);
 makeThickener('ZN-THICKENER','تیکنر کنسانتره روی',310,44,8,false);
 makeThickener('TAIL-THICKENER','تیکنر باطله مفهومی',350,0,15,true);
 makeFilterPress('FILTER-PRESS-CU','فیلترپرس کنسانتره مس',330,-72);
 makeFilterPress('FILTER-PRESS-ZN','فیلترپرس کنسانتره روی',330,72);
 makeFilterPress('FILTER-PRESS-TAIL','فیلترپرس باطله',390,0);
 makeTank('WATER-TANK-01','مخزن آب برگشتی شماره ۱',420,-32,4,8);makeTank('WATER-TANK-02','مخزن آب فرآیندی شماره ۲',420,32,4,8);
 const reclaimHeader=group('RECLAIM-HEADER','مانیفولد توزیع آب بازیافتی','handling');B(reclaimHeader,0,4,0,2.4,.8,2.4,M.steelDark,'بدنه مانیفولد آب');C(reclaimHeader,0,4.6,0,.35,.35,1.1,M.water,20,'کلکتور آب بازیافتی');reclaimHeader.position.set(370,0,12);
 // product sheds and tailings stack
 makeConcentrateShed('CU-STOCK','انبار کنسانتره مس',405,-100,M.gold);
 makeConcentrateShed('ZN-STOCK','انبار کنسانتره روی',405,100,M.blue);
 const tail=group('TAILINGS-STACK','محوطه مدیریت و دپوی باطله','water');B(tail,0,.3,0,56,.6,34,M.soil,'پد مدیریت باطله');for(let s of [-1,1])B(tail,0,1.8,s*16,58,3,2,M.rock,'خاکریز محیطی');const pond=addMesh(tail,new THREE.CircleGeometry(12,48),M.water,0,.65,0,'حوضچه آب برگشتی');pond.rotation.x=-Math.PI/2;tail.position.set(470,0,0);
 makeUtilities();makeAncillaries();
 // full connected water / slurry / concentrate pipelines
 makeProcessPipe('PIPE-CU-FLOT','خط پالپ آماده‌سازی تا فلوتاسیون مس',[[210,5,-32],[226,5,-32],[244,5,-32]],.3,M.cyan);
 makeProcessPipe('PIPE-ZN-FLOT','خط پالپ آماده‌سازی تا فلوتاسیون روی',[[210,5,32],[226,5,32],[244,5,32]],.3,M.cyan);
 makeProcessPipe('PIPE-CU-CONC','خط کنسانتره مس به تیکنر',[[244,4,-32],[268,4,-36],[290,4,-42],[310,3,-44]],.3,M.gold);
 makeProcessPipe('PIPE-CU-THICKENER-FILTER','خط زیرریز تیکنر مس به فیلترپرس',[[310,3,-44],[320,3,-55],[330,3,-72]],.26,M.gold);
 makeProcessPipe('PIPE-ZN-CONC','خط کنسانتره روی به تیکنر',[[244,4,32],[268,4,36],[290,4,42],[310,3,44]],.3,M.gold);
 makeProcessPipe('PIPE-ZN-THICKENER-FILTER','خط زیرریز تیکنر روی به فیلترپرس',[[310,3,44],[320,3,55],[330,3,72]],.26,M.gold);
 makeProcessPipe('PIPE-CU-TAIL','خط باطله مدار مس به تیکنر باطله',[[244,3,-38],[270,3,-24],[315,3,-8],[350,3,0]],.34,M.red);makeProcessPipe('PIPE-ZN-TAIL','خط باطله مدار روی به تیکنر باطله',[[244,3,38],[270,3,24],[315,3,8],[350,3,0]],.34,M.red);
 makeProcessPipe('PIPE-TAIL-FILTER','خط زیرریز تیکنر باطله به فیلترپرس',[[365,3,0],[378,3,0],[390,3,0]],.26,M.red);
 makeConveyor('BELT-TAILINGS-STACK','نوار انتقال کیک باطله به محوطه دپو',[399,4,0],[442,4,0],1.2);
 makeConveyor('BELT-CU-FILTER-STOCK','نوار انتقال کیک کنسانتره مس به انبار',[339,4,-72],[392,4,-100],.9);
 makeConveyor('BELT-ZN-FILTER-STOCK','نوار انتقال کیک کنسانتره روی به انبار',[339,4,72],[392,4,100],.9);
 makeProcessPipe('PIPE-RECLAIM-WATER-HEADER','هدر آب بازیافتی تیکنر تا مانیفولد',[[350,4,12],[370,4,12]],.22,M.water);
 makeProcessPipe('PIPE-RECLAIM-WATER','خط آب بازیافتی به مخزن شماره ۱',[[370,4,12],[380,4,-20],[400,4,-40],[420,4,-32]],.22,M.water);
 makeProcessPipe('PIPE-RECLAIM-WATER-02','خط آب بازیافتی به مخزن شماره ۲',[[370,4,12],[380,4,32],[400,4,48],[420,4,32]],.22,M.water);
 makeProcessPipe('PIPE-PROCESS-WATER-CU','خط آب برگشتی به مدار مس',[[420,4,-32],[432,4,-32],[432,4,-122],[260,4,-122],[210,4,-32]],.2,M.water);
 makeProcessPipe('PIPE-REAGENT-HEADER','هدر اصلی تزریق معرف',[[210,4,78],[220,4,78]],.12,M.gold);
 makeProcessPipe('PIPE-REAGENT-CU','خط تزریق معرف به آماده‌سازی مس',[[220,4,78],[220,4,-32],[210,4,-32]],.12,M.gold);makeProcessPipe('PIPE-PROCESS-WATER-ZN','خط آب برگشتی به مدار روی',[[420,4,32],[432,4,32],[432,4,122],[260,4,122],[210,4,32]],.2,M.water);
 makeProcessPipe('PIPE-REAGENT-ZN','خط تزریق معرف به آماده‌سازی روی',[[220,4,78],[220,4,32],[210,4,32]],.12,M.gold);
 // visual section labels along single continuous site axis
 label('معدن و استخراج',-151,48,0,23);label('جاده حمل و تحویل خوراک',-47,28,5,18);
 label('دپوی ROM و خردایش',70,30,-15,20);label('آسیاب و طبقه‌بندی',160,30,0,18);
 label('فلوتاسیون مس و روی',250,30,0,19);label('آبگیری، محصولات و باطله',380,48,0,20);
}

makeWholeSite();
registerUnclaimedSceneComponents();

// User-defined assets live in the canonical mine-to-plant coordinate system.
let customRoot=null,sceneObjectsRoot=null;
const pickables=[];
function rebuildPickables(){pickables.length=0;registry.forEach(g=>{g.traverse(o=>{if(o.isMesh){o.userData.owner=g;pickables.push(o)}})});}
function disposeCustomRoot(){
 if(customRoot){removeSceneComponentTree(customRoot);customRoot.traverse(o=>{if(o.geometry)o.geometry.dispose();});world.remove(customRoot);customRoot=null;}
 for(const [id] of [...registry.entries()])if(id.startsWith('USER-EQ-'))registry.delete(id);for(const key of Object.keys(layers))layers[key]=layers[key].filter(g=>!String(g.userData?.id||'').startsWith('USER-EQ-'));
}
function makeUserEquipment(){
 disposeCustomRoot();
 customRoot=new THREE.Group();customRoot.name='USER-PROJECT-ASSETS';customRoot.userData={id:'USER-PROJECT-ASSETS',name:'دارایی‌های افزوده‌شده پروژه',category:'utilities',status:'USER_ASSUMED',componentNameCounts:{},componentId:'SCENE-GROUP:USER-PROJECT-ASSETS',systemRoot:true};world.add(customRoot);registerSceneComponent(customRoot,null,'ASSEMBLY');
 const project=window.SargazProjectStore?.load?.();if(!project||!Array.isArray(project.equipment))return;
 const baseline=new Set(['CR-01','ML-01','FLOT-CU','TH-TL']);
 const refs={'CR-01':'JAW-CRUSHER','ML-01':'BALL-MILL','FLOT-CU':'FLOT-CU','TH-TL':'TAIL-THICKENER'};
 Object.values(refs).forEach(id=>{const base=registry.get(id);if(base){base.userData.projectEnabled=false;base.visible=false;}});
 project.equipment.forEach((e,index)=>{
  const base=baseline.has(e.id)?registry.get(refs[e.id]):null;
  if(base){base.userData.projectEquipmentId=e.id;base.userData.projectEnabled=e.enabled!==false;base.userData.projectVisible=e.visible!==false;base.visible=e.visible!==false;if(!base.userData.unscaledBounds){const b=new THREE.Box3().setFromObject(base),v=b.getSize(new THREE.Vector3());base.userData.unscaledBounds=v.toArray();}const original=base.userData.unscaledBounds||[1,1,1],dims=e.dims||[4,3,3];if(dims.some((v,i)=>Math.abs(Number(v)-[4,3,3][i])>.001))base.scale.set(Number(dims[0])/Math.max(original[0],.001),Number(dims[2])/Math.max(original[1],.001),Number(dims[1])/Math.max(original[2],.001));else base.scale.set(1,1,1);if(e.position)base.position.set(Number(e.position.x)||0,Number(e.position.y)||0,Number(e.position.z)||0);return;}
  if(e.visible===false)return;
  const p=e.position||{x:320+(index%4)*24,y:0,z:58+Math.floor(index/4)*22};
  const dims=Array.isArray(e.dims)?e.dims:[4,3,3],w=THREE.MathUtils.clamp(Number(dims[0])||4,1,28),d=THREE.MathUtils.clamp(Number(dims[1])||3,1,28),h=THREE.MathUtils.clamp(Number(dims[2])||3,1,22);
  const primary=e.status==='VENDOR_DATA_UNVERIFIED'?M.blue:e.status==='CONCEPT_DESIGN'?M.yellow:M.steelDark;
  const g=group('USER-EQ-'+e.id,e.name,'utilities',e.status||'USER_ASSUMED','تجهیز افزوده‌شده در مدل پروژه؛ مختصات و ابعاد واردشده توسط کاربر و هنوز تأیید مهندسی/سازنده نشده است.',customRoot);
  g.userData.projectEquipmentId=e.id;g.userData.projectEnabled=e.enabled!==false;g.userData.projectVisible=e.visible!==false;g.position.set(Number(p.x)||0,Number(p.y)||0,Number(p.z)||0);
  plinth(g,0,0,w+1.6,d+1.6,.65);
  if(e.type==='crusher'){B(g,0,h*.38,0,w*.72,h*.62,d*.72,primary,'بدنه سنگ‌شکن');C(g,0,h*.88,0,w*.32,w*.42,h*.22,M.steel,24,'هاپر ورودی');B(g,w*.38,h*.2,0,w*.22,h*.24,d*.28,M.yellow,'محرک');}
  else if(e.type==='mill'){const shell=C(g,0,h*.52,0,h*.34,h*.34,w*.78,primary,36,'پوسته آسیاب');shell.rotation.z=Math.PI/2;for(const side of [-1,1]){const tr=C(g,side*w*.34,h*.52,0,h*.38,h*.38,.35,M.steel,28,'هد آسیاب');tr.rotation.z=Math.PI/2;}B(g,-w*.22,h*.15,d*.28,w*.3,h*.24,d*.25,M.yellow,'موتور');}
  else if(e.type==='flotation'){const n=Math.max(2,Math.min(7,Math.floor(w/2.5)));for(let j=0;j<n;j++){const xx=(j-(n-1)/2)*(w/(n+1));C(g,xx,h*.3,0,Math.min(d*.34,1.8),Math.min(d*.34,1.8),h*.6,primary,24,'سلول فلوتاسیون');C(g,xx,h*.68,0,.34,.34,.7,M.yellow,16,'موتور همزن');}beam(g,[-w*.48,h*.78,0],[w*.48,h*.78,0],.12,M.steel,'پل دسترسی');}
  else if(e.type==='pump'){B(g,0,.8,0,w*.8,.7,d*.8,primary,'شاسی پمپ');C(g,-w*.15,h*.48,0,Math.min(w,d)*.25,Math.min(w,d)*.25,h*.55,M.steel,'پوسته پمپ');C(g,w*.25,h*.38,0,.45,.45,h*.45,M.yellow,20,'الکتروموتور');}
  else if(e.type==='thickener'){C(g,0,.9,0,w*.44,w*.44,1.1,M.water,40,'حوضچه تیکنر');C(g,0,1.65,0,.55,.55,.5,M.gold,24,'درایو مرکزی');beam(g,[-w*.4,1.5,0],[w*.4,1.5,0],.12,M.steel,'پل تیکنر');}
  else if(e.type==='filter'){B(g,0,h*.48,0,w*.78,h*.72,d*.72,primary,'فریم فیلترپرس');const n=Math.max(4,Math.min(16,Math.floor(w*1.1)));for(let j=0;j<n;j++)B(g,(j-(n-1)/2)*(w*.68/n),h*.48,0,.13,h*.58,d*.6,j%2?M.blue:M.steel,'صفحه فیلتر');}
  else if(e.type==='tank'){C(g,0,h*.5,0,w*.42,w*.42,h*.9,primary,32,'مخزن');C(g,0,h*.96,0,w*.44,w*.44,.2,M.steel,32,'درپوش');}
  else{B(g,0,h*.45,0,w*.78,h*.72,d*.78,primary,'بدنه ماشین سفارشی');B(g,0,h*.84,0,w*.55,.3,d*.55,M.steel,'پوشش بالایی');for(const sx of [-1,1])for(const sz of [-1,1])beam(g,[sx*w*.3,.5,sz*d*.3],[sx*w*.3,h*.18,sz*d*.3],.09,M.steel,'پایه ماشین');}
 });
 const positions=new Map(project.equipment.filter(e=>!baseline.has(e.id)&&e.enabled!==false).map(e=>[e.id,registry.get('USER-EQ-'+e.id)]));
 project.links.forEach(link=>{
  if(!positions.has(link.from)&&!positions.has(link.to))return;
  const from=positions.get(link.from)||registry.get(refs[link.from]||''),to=positions.get(link.to)||registry.get(refs[link.to]||'');
  if(!from||!to)return;
  const a=from.getWorldPosition(new THREE.Vector3()),b=to.getWorldPosition(new THREE.Vector3()),midX=(a.x+b.x)/2,midZ=(a.z+b.z)/2,top=Math.max(a.y,b.y)+7;
  const material=/آب|water/i.test(link.kind)?M.cyan:/کنسانتره|product/i.test(link.kind)?M.gold:M.blue;
  const route=group('USER-LINK-'+link.id,'مسیر '+link.kind,'utilities',link.status||'USER_ASSUMED','مسیر اتصال فرآیندی',customRoot);route.userData.connectionRef=String(link.id);route.userData.geometryRole='PIPE';route.userData.projectLayer='processConnections';route.userData.sourceRef=link.sourceRef||null;makeSupportedPipe(route,[[a.x,4,a.z],[midX,top,midZ],[b.x,4,b.z]],.13,material,'اتصال پروژه: '+link.kind);
 });
 const cameraButton=document.querySelector('[data-camera="custom"]');if(cameraButton)cameraButton.hidden=positions.size===0;
}
makeUserEquipment();
makeUserSceneObjects();
registerUnclaimedSceneComponents();
syncSceneComponentManifest();
applySceneComponentOverrides();
rebuildPickables();

// Canonical workspace contract UWS-03: every persistent assembly and geometry part has a canonical editable record.
let selectedEquipmentId=null,selectedSceneComponentRuntimeId=null,activeHighlight=null,placement=null;
let processOverlayVisible=false,processOverlayRequested=false,processOverlayGroup=null,operationalOverlayGroup=null;
const sceneRefs={'CR-01':'JAW-CRUSHER','ML-01':'BALL-MILL','FLOT-CU':'FLOT-CU','TH-TL':'TAIL-THICKENER'};
function disposeSceneObjectsRoot(){
 if(sceneObjectsRoot){removeSceneComponentTree(sceneObjectsRoot);sceneObjectsRoot.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});world.remove(sceneObjectsRoot);sceneObjectsRoot=null;}
 for(const [id] of [...registry.entries()])if(id.startsWith('USER-OBJ-'))registry.delete(id);
 for(const key of Object.keys(layers))layers[key]=layers[key].filter(g=>!String(g.userData?.id||'').startsWith('USER-OBJ-'));
}
function makeUserSceneObjects(){
 disposeSceneObjectsRoot();sceneObjectsRoot=new THREE.Group();sceneObjectsRoot.name='CANONICAL-USER-SCENE-OBJECTS';sceneObjectsRoot.userData={id:'CANONICAL-USER-SCENE-OBJECTS',name:'اشیای مکانی و سازه‌ای پروژه',category:'utilities',status:'USER_ASSUMED',componentNameCounts:{},componentId:'SCENE-GROUP:CANONICAL-USER-SCENE-OBJECTS',systemRoot:true};world.add(sceneObjectsRoot);registerSceneComponent(sceneObjectsRoot,null,'ASSEMBLY');
 const project=window.SargazProjectStore?.load?.();if(!project)return;
 const categoryFor={mineTerrain:'mine',plantEquipment:'utilities',processConnections:'utilities',operationalState:'utilities',geometryDocuments:'utilities',simulationResults:'utilities'};
 (project.sceneObjects||[]).forEach(item=>{
  const category=categoryFor[item.layer]||'utilities';
  const g=group('USER-OBJ-'+item.id,item.name,category,item.geometryStatus||'USER_ASSUMED','شیء افزوده‌شده توسط کاربر؛ هندسه و مختصات فقط مطابق ورودی ثبت‌شده و فاقد تأیید As-built مگر آنکه مدرک آن پیوست شود. / User-defined geometry and coordinates; not As-built verified unless evidence is attached.',sceneObjectsRoot);
  g.userData.projectSceneObjectId=item.id;g.userData.projectLayer=item.layer;g.userData.projectEnabled=item.enabled!==false;g.userData.projectVisible=item.visible!==false;
  g.position.set(item.position.x,item.position.y,item.position.z);g.rotation.set(item.rotation?.x||0,item.rotation?.y||0,item.rotation?.z||0);
  const [length,width,height]=item.dims.map(v=>Math.max(.1,Number(v)||.1));
  const kind=String(item.kind||'generic').toLowerCase();
  const base=item.geometryStatus==='SURVEYED'||item.geometryStatus==='AS_BUILT'?M.steelDark:M.yellowDark;
  if(kind==='stockpile'||kind==='stockpile-cone'){
   C(g,0,height/2,0,Math.max(width,length)*.5,.1,height,base,24,'توده دپو مفهومی');
  }else if(kind==='pipeline'||kind==='pipe'){
   beam(g,[-length/2,height*.5,0],[length/2,height*.5,0],Math.max(.12,Math.min(width,height)*.12),M.water,'خط لوله مفهومی');
   for(let x=-length/2;x<=length/2;x+=Math.max(4,length/4))beam(g,[x,.25,0],[x,height*.5,0],.1,M.steelDark,'پایه لوله');
  }else if(kind==='waterbody'||kind==='pond'){
   const waterMat=new THREE.MeshStandardMaterial({color:0x267d91,transparent:true,opacity:.72,roughness:.2});
   B(g,0,.1,0,length,.2,width,waterMat,'سطح آب مفهومی');
  }else if(kind==='road'||kind==='ramp'||kind==='bench'||kind==='terrain'){
   B(g,0,.12,0,length,.24,width,kind==='road'||kind==='ramp'?M.road:kind==='bench'?M.rockLight:M.soil,'سطح '+item.name);
  }else if(kind==='conveyor'||kind==='conveyor-belt'){
   B(g,0,height*.35,0,length,height*.7,width*.42,M.steelDark,'سازه نوار نقاله');
   B(g,0,height*.75,0,length*.08,.16,width*.5,M.belt,'تسمه نقاله');
   for(let x=-length/2;x<=length/2;x+=Math.max(3,length/8))C(g,x,height*.27,0,.16,.16,width*.62,M.steel,10,'غلتک نوار');
  }else if(kind==='building'||kind==='plant-building'){
   plinth(g,0,0,length,width,.55);B(g,0,height*.5,0,length,height,width,base,'حجم ساختمان');
   for(let x=-length/2+.5;x<length/2;x+=Math.max(3,length/4))for(const z of [-width/2,width/2])beam(g,[x,.4,z],[x,height,z],.12,M.steel,'ستون ساختمان');
  }else if(kind==='marker'||kind==='document-marker'){
   S(g,0,height*.5,0,Math.max(.5,Math.min(length,width,height)*.35),M.gold,'نشانگر دارایی/مدرک');
  }else{
   plinth(g,0,0,length,width,.45);B(g,0,height*.5,0,length,height,width,base,'حجم عمومی مفهومی');
  }
  g.visible=item.visible!==false;
 });
}
function resolveSceneGroup(id){const key=String(id||'');return registry.get(key)||registry.get('USER-EQ-'+key)||registry.get('USER-OBJ-'+key)||registry.get(sceneRefs[key]||'')||null;}
function sceneComponentInventory(){
 const records=window.SargazProjectStore?.getSceneComponents?.()||[];
 const active=records.filter(x=>!x.orphaned),ownerNames=new Map(active.map(x=>[x.id,x.name]));
 return {total:records.length,active:active.length,orphaned:records.length-active.length,assemblies:active.filter(x=>x.kind==='ASSEMBLY').length,parts:active.filter(x=>x.kind!=='ASSEMBLY').length,
  components:active.map(item=>({...item,ownerName:item.ownerId?ownerNames.get(item.ownerId)||item.ownerId:null,runtimePresent:componentRegistry.has(item.id)}))};
}
function auditSceneComponents(){
 const inventory=sceneComponentInventory(),project=window.SargazProjectStore?.load?.()||{},records=project.sceneComponents||[],activeRecords=records.filter(x=>!x.orphaned),ids=new Set(activeRecords.map(x=>x.id)),equipmentIds=new Set((project.equipment||[]).map(x=>String(x.id))),sceneObjectIds=new Set((project.sceneObjects||[]).map(x=>String(x.id))),connectionIds=new Set((project.links||[]).map(x=>String(x.id))),issues=[];
 componentRegistry.forEach(({object,record},id)=>{
  if(!ids.has(id))issues.push({code:'SCENE_COMPONENT_NOT_PERSISTED',id,name:record.name});
  if(record.ownerId&&!componentRegistry.has(record.ownerId))issues.push({code:'SCENE_COMPONENT_OWNER_MISSING',id,ownerId:record.ownerId});
  if(object.isMesh||object.isLine||object.isPoints){const box=new THREE.Box3().setFromObject(object);if(box.isEmpty())issues.push({code:'EMPTY_RENDERED_BOUNDS',id,name:record.name});}
 });
 records.filter(x=>!x.orphaned&&!componentRegistry.has(x.id)).forEach(x=>issues.push({code:'PERSISTED_COMPONENT_NOT_RENDERED',id:x.id,name:x.name}));
 activeRecords.filter(x=>x.ownerId&&!ids.has(x.ownerId)).forEach(x=>issues.push({code:'PERSISTED_OWNER_MISSING',id:x.id,ownerId:x.ownerId}));
 activeRecords.filter(x=>x.equipmentRef&&!equipmentIds.has(String(x.equipmentRef))).forEach(x=>issues.push({code:'UNKNOWN_EQUIPMENT_REFERENCE',id:x.id,equipmentRef:x.equipmentRef}));
 activeRecords.filter(x=>x.sceneObjectRef&&!sceneObjectIds.has(String(x.sceneObjectRef))).forEach(x=>issues.push({code:'UNKNOWN_SPATIAL_OBJECT_REFERENCE',id:x.id,sceneObjectRef:x.sceneObjectRef}));
 activeRecords.filter(x=>x.connectionRef&&!connectionIds.has(String(x.connectionRef))).forEach(x=>issues.push({code:'UNKNOWN_PROCESS_CONNECTION_REFERENCE',id:x.id,connectionRef:x.connectionRef}));
 activeRecords.filter(x=>Object.values(x.baseBounds||{}).some(v=>!Number.isFinite(Number(v))||Number(v)<0)).forEach(x=>issues.push({code:'INVALID_BASE_BOUNDS',id:x.id}));
 activeRecords.filter(x=>x.kind==='MESH'&&!x.geometryDefinition?.fingerprint).forEach(x=>issues.push({code:'MISSING_GEOMETRY_DEFINITION',id:x.id}));

 const unlinkedProcessGeometryRecords=activeRecords.filter(x=>x.layer==='processConnections'&&!x.connectionRef),incompleteGeometryRecords=activeRecords.filter(x=>x.kind==='MESH'&&x.geometryDefinition&&!x.geometryDefinition.dataComplete),unlinkedProcessGeometry=unlinkedProcessGeometryRecords.length,incompleteGeometryDefinitions=incompleteGeometryRecords.length;const warnings=[];if(unlinkedProcessGeometry)warnings.push({code:'PROCESS_GEOMETRY_WITHOUT_CONNECTION_REF',count:unlinkedProcessGeometry,ids:unlinkedProcessGeometryRecords.slice(0,100).map(x=>x.id),detail:'هندسه مفهومی مسیر هنوز به رکورد اتصال canonical متصل نشده است.'});if(incompleteGeometryDefinitions)warnings.push({code:'INCOMPLETE_GEOMETRY_DATA',count:incompleteGeometryDefinitions,ids:incompleteGeometryRecords.slice(0,100).map(x=>x.id),detail:'برای برخی هندسه‌های سفارشی داده کامل رأس/شاخص/attributeها ذخیره نشده است؛ fingerprint و نمونه‌ها موجودند.'});return {valid:issues.length===0,summary:{registered:inventory.active,assemblies:inventory.assemblies,parts:inventory.parts,orphaned:inventory.orphaned,unlinkedProcessGeometry,incompleteGeometryDefinitions,issues:issues.length,warnings:warnings.length},issues,warnings};
}
function selectSceneComponent(id){
 const entry=componentRegistry.get(String(id));if(!entry)return false;
 const object=entry.object;selectedSceneComponentRuntimeId=String(id);clearSceneHighlight();
 const bounds=new THREE.Box3().setFromObject(object);if(!bounds.isEmpty()){activeHighlight=new THREE.Box3Helper(bounds,0xe4bd70);scene.add(activeHighlight);}
 const record=window.SargazProjectStore?.getSceneComponents?.().find(x=>x.id===String(id))||entry.record;
 selection.textContent=record.name+' · '+record.id;
 window.dispatchEvent(new CustomEvent('sargaz:scene-component-selection',{detail:{id:record.id,ownerId:record.ownerId,name:record.name,kind:record.kind,equipmentRef:record.equipmentRef,sceneObjectRef:record.sceneObjectRef}}));
 return true;
}
function focusSceneComponent(id){
 const entry=componentRegistry.get(String(id));if(!entry)return false;selectSceneComponent(id);
 const bounds=new THREE.Box3().setFromObject(entry.object),target=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 const direction=camera.position.clone().sub(controls.target).normalize(),distance=Math.max(16,Math.min(180,Math.max(size.x,size.y,size.z,4)*2.8));
 cameraTween={fromP:camera.position.clone(),toP:target.clone().addScaledVector(direction,distance),fromT:controls.target.clone(),toT:target,start:performance.now(),duration:560};controls.enabled=false;return true;
}
function updateSceneComponent(id,patch){return window.SargazProjectStore.updateSceneComponent(id,patch);}
function setSceneComponentVisibility(id,visible){return window.SargazProjectStore.setSceneComponentVisibility(id,visible);}
function clearSceneHighlight(){if(activeHighlight){scene.remove(activeHighlight);activeHighlight.geometry.dispose();activeHighlight=null;}}
function selectSceneEquipment(id){const g=resolveSceneGroup(id);if(!g)return false;selectedSceneComponentRuntimeId=null;selectedEquipmentId=String(id);selection.textContent=g.userData.name+' · '+g.userData.id;clearSceneHighlight();const bounds=new THREE.Box3().setFromObject(g);if(!bounds.isEmpty()){activeHighlight=new THREE.Box3Helper(bounds,0xe4bd70);scene.add(activeHighlight);}window.dispatchEvent(new CustomEvent('sargaz:scene-selection',{detail:{id:selectedEquipmentId,name:g.userData.name,category:g.userData.category,status:g.userData.status}}));return true;}
function boundsRadius(g){const b=new THREE.Box3().setFromObject(g),v=b.getSize(new THREE.Vector3());return Math.max(v.x,v.y,v.z,8);}
function focusSceneEquipment(id){const g=resolveSceneGroup(id);if(!g)return false;selectSceneEquipment(id);const target=g.getWorldPosition(new THREE.Vector3()),direction=camera.position.clone().sub(controls.target).normalize(),distance=Math.max(24,Math.min(220,boundsRadius(g)*2.8));cameraTween={fromP:camera.position.clone(),toP:target.clone().addScaledVector(direction,distance),fromT:controls.target.clone(),toT:target,start:performance.now(),duration:560};controls.enabled=false;return true;}
function setSceneLayerVisibility(key,visible){registry.forEach(g=>{if(key==='all'||g.userData.category===key)g.visible=!!visible&&g.userData.projectVisible!==false;});}
function showAnalysisResult(kind,result){const id=result?.limitingEquipment?.[0]?.id||(kind==='water'||kind==='mass'?'TH-TL':kind==='recovery'?'FLOT-CU':kind==='qaqc'?'LAB':null);if(id)focusSceneEquipment(id);window.dispatchEvent(new CustomEvent('sargaz:analysis-result',{detail:{kind,result,modelRevision:window.SargazProjectStore?.load?.()?.model?.revision??0}}));return id;}
function saveProject(project){return window.SargazProjectStore.save(project);}
function addProjectEquipment(data){const p=window.SargazProjectStore.load(),id=String(data.id||('USER-'+Date.now().toString(36).toUpperCase()));if(p.equipment.some(e=>e.id===id))throw new Error('شناسه تجهیز تکراری است.');p.equipment.push({id,name:String(data.name||id),type:String(data.type||'other'),capacity:Number(data.capacity)||0,availability:Number(data.availability??90),power:Number(data.power)||0,eff:Number(data.eff??85),dims:(data.dims||[4,3,3]).map(Number),position:data.position||{x:320,y:0,z:58},enabled:true,status:String(data.status||'USER_ASSUMED'),source:'USER_DEFINED',notes:String(data.notes||'')});saveProject(p);selectSceneEquipment(id);return id;}
function updateProjectEquipment(id,patch){const p=window.SargazProjectStore.load(),e=p.equipment.find(x=>x.id===String(id));if(!e)throw new Error('تجهیز پیدا نشد.');Object.assign(e,patch);if(patch.dims)e.dims=patch.dims.map(Number);if(patch.position)e.position={x:Number(patch.position.x),y:Number(patch.position.y||0),z:Number(patch.position.z)};saveProject(p);return e;}
function removeProjectEquipment(id){const p=window.SargazProjectStore.load();if(!p.equipment.some(x=>x.id===String(id)))return false;p.equipment=p.equipment.filter(x=>x.id!==String(id));p.links=p.links.filter(x=>x.from!==String(id)&&x.to!==String(id));p.model.feedNodeIds=(p.model.feedNodeIds||[]).filter(x=>x!==String(id));p.model.productNodeIds=(p.model.productNodeIds||[]).filter(x=>x!==String(id));saveProject(p);return true;}
function setProjectEquipmentVisibility(id,visible){const p=window.SargazProjectStore.load(),e=p.equipment.find(x=>x.id===String(id));if(!e)throw new Error('تجهیز پیدا نشد.');e.visible=!!visible;saveProject(p);return e.visible;}
function startPlacement(id){const g=resolveSceneGroup(id);if(!g)return false;placement={id:String(id),group:g,original:g.position.clone()};controls.enabled=false;canvas.style.cursor='crosshair';return true;}
function commitPlacement(){if(!placement)return false;const p=window.SargazProjectStore.load(),e=p.equipment.find(x=>x.id===placement.id);if(!e){cancelPlacement();return false;}e.position={x:placement.group.position.x,y:placement.group.position.y,z:placement.group.position.z};placement=null;controls.enabled=true;canvas.style.cursor='grab';saveProject(p);return true;}
function cancelPlacement(){if(!placement)return false;placement.group.position.copy(placement.original);placement=null;controls.enabled=true;canvas.style.cursor='grab';return true;}
function drawProcessOverlay(){
 if(processOverlayGroup){processOverlayGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});world.remove(processOverlayGroup);processOverlayGroup=null;}
 if(!processOverlayVisible)return {drawn:0,skipped:0};
 processOverlayGroup=new THREE.Group();processOverlayGroup.name='CANONICAL-PROCESS-LINK-OVERLAY';world.add(processOverlayGroup);
 const p=window.SargazProjectStore?.load?.(),links=p?.links||[];let drawn=0,skipped=0;
 links.forEach(link=>{
  if(link.visible===false)return;
  const from=resolveSceneGroup(link.from),to=resolveSceneGroup(link.to);if(!from||!to){skipped++;return;}
  const a=from.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,7,0));
  const b=to.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,7,0));
  if(a.distanceTo(b)<1){skipped++;return;}
  const mid=a.clone().lerp(b,.5).add(new THREE.Vector3(0,7,0));
  const curve=new THREE.CatmullRomCurve3([a,mid,b]);
  const rate=Number(link.rate)||0,color=rate>0?0x55b8a5:0xc49b58;
  const line=new THREE.Mesh(new THREE.TubeGeometry(curve,32,.48,7,false),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.92}));
  processOverlayGroup.add(line);
  const direction=b.clone().sub(mid).normalize(),arrow=new THREE.Mesh(new THREE.ConeGeometry(1.7,5,12),new THREE.MeshBasicMaterial({color}));
  arrow.position.copy(b).addScaledVector(direction,-3);arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);processOverlayGroup.add(arrow);
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=144;const ctx=canvas.getContext('2d');
  ctx.fillStyle='rgba(8,17,27,.94)';ctx.strokeStyle=rate>0?'#55b8a5':'#c49b58';ctx.lineWidth=4;ctx.roundRect(4,4,632,136,18);ctx.fill();ctx.stroke();
  ctx.fillStyle='#f0dfbd';ctx.font='bold 34px Tahoma';ctx.textAlign='center';ctx.textBaseline='middle';
  const text=String(link.from)+' → '+String(link.to)+' · '+(rate>0?rate+' t/h':'بدون محدودیت ثبت‌شده');
  ctx.fillText(text,320,72);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));
  sprite.position.copy(mid).add(new THREE.Vector3(0,5,0));sprite.scale.set(18,4.05,1);processOverlayGroup.add(sprite);drawn++;
 });
 return {drawn,skipped,meaning:'TOPOLOGY_AND_DECLARED_LINK_LIMITS_ONLY_NOT_SOLVED_STREAM_FLOWS'};
}
function showProcessOverlay(visible=true){processOverlayRequested=!!visible;const p=window.SargazProjectStore?.load?.();processOverlayVisible=processOverlayRequested&&p?.model?.layerVisibility?.processConnections!==false;return drawProcessOverlay();}
let baselineComparisonVisible=false,baselineComparisonGroup=null;
function disposeBaselineComparison(){
 if(!baselineComparisonGroup)return;
 baselineComparisonGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
 world.remove(baselineComparisonGroup);baselineComparisonGroup=null;
}
function getSceneGeometryAudit(){
 const records=[],collisionBounds=[],missing=[];
 for(const [id,g] of registry){
  if(!g||!g.parent)continue;
  const box=new THREE.Box3().setFromObject(g);
  if(box.isEmpty()){missing.push(String(id));continue;}
  const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  const worldPosition=g.getWorldPosition(new THREE.Vector3()),worldRotation=g.getWorldQuaternion(new THREE.Quaternion()),worldScale=g.getWorldScale(new THREE.Vector3());
  const samples=Array.isArray(g.userData?.routeSamples)?g.userData.routeSamples:null;
  const radius=Array.isArray(g.userData?.routeRadius)?g.userData.routeRadius:[0,0,0];
  const segments=[];
  if(samples&&samples.length>1){
   for(let i=0;i<samples.length-1;i++){
    const a=samples[i],b=samples[i+1];
    segments.push({min:[0,1,2].map(k=>Math.min(a[k],b[k])-radius[k]),max:[0,1,2].map(k=>Math.max(a[k],b[k])+radius[k])});
   }
  }else segments.push({min:box.min.toArray(),max:box.max.toArray()});
  records.push({
   id:String(id),name:String(g.userData?.name||id),category:String(g.userData?.category||'unclassified'),
   status:String(g.userData?.status||'UNSPECIFIED'),geometryRole:String(g.userData?.geometryRole||'EQUIPMENT_OR_ASSEMBLY'),
   groupPosition:worldPosition.toArray(),groupRotation:worldRotation.toArray(),groupScale:worldScale.toArray(),
   routeStart:samples?.[0]||null,routeEnd:samples?.[samples.length-1]||null,routeSampleCount:samples?.length||0,routeRadius:samples?radius:null,
   min:box.min.toArray(),max:box.max.toArray(),center:center.toArray(),dimensions:size.toArray(),
   dimensionsSource:'RENDERED_WORLD_AABB',geometryStatus:'RENDERED_BOUNDS_NOT_SURVEYED'
  });
  collisionBounds.push(segments);
 }
 const pointBoxDistance=(p,box)=>{const dx=Math.max(box.min[0]-p[0],0,p[0]-box.max[0]),dy=Math.max(box.min[1]-p[1],0,p[1]-box.max[1]),dz=Math.max(box.min[2]-p[2],0,p[2]-box.max[2]);return Math.sqrt(dx*dx+dy*dy+dz*dz);};
 const pointDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const potentialOverlaps=[];
 for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++){
  const a=records[i],b=records[j],aa=collisionBounds[i],bb=collisionBounds[j];
  let hitCount=0,maxVolume=0,bestOverlap=null;
  for(const x of aa)for(const y of bb){
   const dx=Math.min(x.max[0],y.max[0])-Math.max(x.min[0],y.min[0]);
   const dy=Math.min(x.max[1],y.max[1])-Math.max(x.min[1],y.min[1]);
   const dz=Math.min(x.max[2],y.max[2])-Math.max(x.min[2],y.min[2]);
   if(dx>.25&&dy>.25&&dz>.25){
    hitCount++;const volume=dx*dy*dz;
    if(volume>maxVolume){maxVolume=volume;bestOverlap=[dx,dy,dz];}
   }
  }
  if(hitCount){
   const routeA=['PIPE','CONVEYOR','ROAD'].includes(a.geometryRole);
   const routeB=['PIPE','CONVEYOR','ROAD'].includes(b.geometryRole);
   let reviewStatus='ASSET_AABB_CANDIDATE_REQUIRES_VISUAL_OR_CAD_REVIEW',contactLocation='ASSET_GROUP_AABB',endpointDistance=null;
   if(routeA&&routeB){
    const distances=[];
    for(const pa of [a.routeStart,a.routeEnd])for(const pb of [b.routeStart,b.routeEnd])if(pa&&pb)distances.push(pointDistance(pa,pb));
    endpointDistance=distances.length?Math.min(...distances):null;
    contactLocation=endpointDistance!==null&&endpointDistance<=3?'SHARED_ENDPOINT_OR_JUNCTION':'ROUTE_BODY_CROSSING';
    reviewStatus=contactLocation==='SHARED_ENDPOINT_OR_JUNCTION'?'ROUTE_SHARED_ENDPOINT_CANDIDATE_REQUIRES_JUNCTION_REVIEW':'ROUTE_CROSSING_CANDIDATE_REQUIRES_REVIEW';
   }else if(routeA||routeB){
    const route=routeA?a:b,asset=routeA?b:a;
    const distances=[route.routeStart,route.routeEnd].filter(Boolean).map(p=>pointBoxDistance(p,asset));
    endpointDistance=distances.length?Math.min(...distances):null;
    contactLocation=endpointDistance!==null&&endpointDistance<=3?'NEAR_ROUTE_ENDPOINT':'ALONG_ROUTE_BODY';
    reviewStatus=contactLocation==='NEAR_ROUTE_ENDPOINT'?'ROUTE_ENDPOINT_CONTACT_CANDIDATE_REQUIRES_PORT_REVIEW':'ROUTE_BODY_CLEARANCE_CANDIDATE_REQUIRES_REVIEW';
   }
   potentialOverlaps.push({a:a.id,b:b.id,overlap:bestOverlap,volume:maxVolume,overlappingSegmentPairs:hitCount,contactLocation,endpointDistance,reviewStatus});
  }
 }
 potentialOverlaps.sort((a,b)=>b.volume-a.volume);
 const sceneBounds=new THREE.Box3();
 records.forEach(r=>{sceneBounds.expandByPoint(new THREE.Vector3(...r.min));sceneBounds.expandByPoint(new THREE.Vector3(...r.max));});
 const sceneSize=sceneBounds.isEmpty()?new THREE.Vector3():sceneBounds.getSize(new THREE.Vector3());
 return {
  schemaVersion:'1.1.0',auditType:'ROUTE_SEGMENT_AND_ASSET_AABB_BROADPHASE',candidateMethod:'ROUTE_SEGMENT_AABB_V1',
  coordinateBasis:'LOCAL_CONCEPTUAL_SCENE_UNITS_NOT_SURVEYED_METRES',sourceRevision:'SARGAZ-3D-MASTER-LOCK-001',layoutRevision:'SARGAZ-CONCEPT-LAYOUT-003',
  summary:{registeredGroups:records.length,groupsWithoutRenderedBounds:missing.length,potentialAabbOverlaps:potentialOverlaps.length},
  sceneBounds:sceneBounds.isEmpty()?null:{min:sceneBounds.min.toArray(),max:sceneBounds.max.toArray(),dimensions:sceneSize.toArray()},
  missingGeometry:missing,objects:records,potentialOverlaps,
  limitations:[
   'Route candidates use sampled centerline segment AABBs expanded by nominal visual radius; this is a broadphase approximation, not exact mesh-to-mesh collision detection.',
   'Route support legs, foundations and maintenance clearances are not included in the route centerline envelope.',
   'Equipment-to-equipment comparisons still use rendered group AABBs; nested assemblies and intentional contacts can be flagged.',
   'Connection-end overlaps may be intentional and require canonical port/connection review.',
   'Scene coordinates and dimensions are conceptual and are not survey-verified metres.',
   'No automatic geometry correction or asset deletion is performed.'
  ]
 };
}

function getEquipmentGeometrySnapshot(){
 const p=window.SargazProjectStore?.load?.(),out={};
 (p?.equipment||[]).forEach(e=>{
  const g=resolveSceneGroup(e.id);if(!g)return;
  const box=new THREE.Box3().setFromObject(g);if(box.isEmpty())return;
  const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  out[String(e.id)]={center:center.toArray(),size:size.toArray(),source:'MASTER_SCENE_WORLD_BOUNDS'};
 });
 return out;
}
function drawBaselineComparison(){
 disposeBaselineComparison();
 if(!baselineComparisonVisible)return {visible:false,baselineObjects:0,workingObjects:0};
 const store=window.SargazProjectStore,baseline=store?.getBaseline?.(),comparison=store?.compareBaseline?.();
 if(!baseline||!comparison?.available)return {visible:true,baselineObjects:0,workingObjects:0,reason:'BASELINE_NOT_AVAILABLE'};
 baselineComparisonGroup=new THREE.Group();baselineComparisonGroup.name='BASELINE-WORKING-DIFFERENCE-OVERLAY';world.add(baselineComparisonGroup);
 const changed=new Map((comparison.equipment||[]).map(x=>[String(x.id),x]));
 let baselineObjects=0,workingObjects=0,estimated=0;
 const addBox=(geometry,color,opacity)=>{
  if(!geometry?.center||!geometry?.size)return false;
  const size=geometry.size.map(v=>Math.max(.15,Number(v)||.15));
  const edges=new THREE.EdgesGeometry(new THREE.BoxGeometry(size[0],size[1],size[2]));
  const lines=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color,transparent:true,opacity,depthTest:false}));
  lines.position.set(...geometry.center.map(Number));lines.renderOrder=20;baselineComparisonGroup.add(lines);return true;
 };
 const baselineById=new Map((baseline.equipment||[]).map(e=>[String(e.id),e]));
 const workingById=new Map((window.SargazProjectStore.load().equipment||[]).map(e=>[String(e.id),e]));
 const addDetailedGhost=(sourceGroup,targetGeometry,color,opacity)=>{
  if(!sourceGroup||!targetGeometry?.center||!targetGeometry?.size)return false;
  const currentBox=new THREE.Box3().setFromObject(sourceGroup);if(currentBox.isEmpty())return false;
  const currentCenter=currentBox.getCenter(new THREE.Vector3()),currentSize=currentBox.getSize(new THREE.Vector3());
  const targetCenter=new THREE.Vector3(...targetGeometry.center.map(Number)),targetSize=new THREE.Vector3(...targetGeometry.size.map(Number));
  const worldPosition=sourceGroup.getWorldPosition(new THREE.Vector3()),worldQuaternion=sourceGroup.getWorldQuaternion(new THREE.Quaternion()),worldScale=sourceGroup.getWorldScale(new THREE.Vector3());
  const clone=new THREE.Group();clone.position.copy(worldPosition);clone.quaternion.copy(worldQuaternion);clone.scale.copy(worldScale);
  clone.scale.multiply(new THREE.Vector3(targetSize.x/Math.max(currentSize.x,.001),targetSize.y/Math.max(currentSize.y,.001),targetSize.z/Math.max(currentSize.z,.001)));
  clone.position.add(targetCenter.sub(currentCenter));
  const copyTree=(source,parent)=>{
   let target;
   if(source.isMesh){
    const material=new THREE.MeshBasicMaterial({color,wireframe:true,transparent:true,opacity,depthWrite:false});
    target=new THREE.Mesh(source.geometry.clone(),material);target.castShadow=false;target.receiveShadow=false;target.renderOrder=19;
   }else target=new THREE.Group();
   target.position.copy(source.position);target.quaternion.copy(source.quaternion);target.scale.copy(source.scale);target.visible=source.visible;
   parent.add(target);source.children.forEach(child=>copyTree(child,target));
  };
  sourceGroup.children.forEach(child=>copyTree(child,clone));
  baselineComparisonGroup.add(clone);return true;
 };
 (baseline.equipment||[]).forEach((e,index)=>{
  const change=changed.get(String(e.id));if(!change||e.enabled===false)return;
  let geometry=baseline.sceneGeometry?.[String(e.id)];
  if(!geometry){
   const pos=e.position||{x:320+(index%4)*24,y:0,z:58+Math.floor(index/4)*22};
   const d=e.dims||[4,3,3];
   geometry={center:[Number(pos.x)||0,(Number(d[2])||3)/2,Number(pos.z)||0],size:[Number(d[0])||4,Number(d[2])||3,Number(d[1])||3]};
   estimated++;
  }
  const current=resolveSceneGroup(e.id),typeChanged=change.fields.some(x=>x.field==='type');
  const rendered=geometry.source==='MASTER_SCENE_WORLD_BOUNDS'&&!typeChanged&&addDetailedGhost(current,geometry,0xe0a64f,.82);
  if(rendered||addBox(geometry,0xe0a64f,geometry.source==='MASTER_SCENE_WORLD_BOUNDS' ? 0.95 : 0.48))baselineObjects++;
 });
 (comparison.equipment||[]).forEach(change=>{
  const e=workingById.get(String(change.id));if(!e||e.enabled===false)return;
  const g=resolveSceneGroup(change.id);if(!g)return;
  const box=new THREE.Box3().setFromObject(g);if(box.isEmpty())return;
  const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  if(addDetailedGhost(g,{center:center.toArray(),size:size.toArray()},0x48d7a4,.72))workingObjects++;
 });
 return {visible:true,baselineObjects,workingObjects,estimatedBaselineGeometry:estimated,changedEquipment:comparison.equipment.length,meaning:'AMBER=REFERENCE_BASELINE_GREEN=WORKING_MODEL'};
}
function showBaselineComparison(visible=true){baselineComparisonVisible=!!visible;return drawBaselineComparison();}
let dagOverlayGroup=null,lastDagResult=null;
function disposeDagOverlay(){
 if(!dagOverlayGroup)return;
 dagOverlayGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>{if(m.map)m.map.dispose();m.dispose()});else{if(o.material.map)o.material.map.dispose();o.material.dispose();}}});
 world.remove(dagOverlayGroup);dagOverlayGroup=null;
}
function drawDagResults(result=lastDagResult){
 disposeDagOverlay();
 if(!result)return {drawn:0,skipped:0};
 const currentRevision=window.SargazProjectStore?.load?.()?.model?.revision;
 if(result.sceneModelRevision!==undefined&&currentRevision!==result.sceneModelRevision){lastDagResult=null;registry.forEach(g=>{delete g.userData.dagResult;});window.dispatchEvent(new CustomEvent('sargaz:dag-results',{detail:{status:'STALE',drawn:0,skipped:0,modelRevision:currentRevision}}));return {drawn:0,skipped:0,stale:true};}
 dagOverlayGroup=new THREE.Group();dagOverlayGroup.name='SARGAZ-DAG-SOLVED-STREAMS';world.add(dagOverlayGroup);
 registry.forEach(g=>{delete g.userData.dagResult;});
 Object.entries(result.nodeResults||{}).forEach(([id,value])=>{
  const g=resolveSceneGroup(id);if(!g)return;g.userData.dagResult=value;
  if(value.utilizationPct===null||value.utilizationPct===undefined)return;
  const pct=Number(value.utilizationPct),color=pct>=100?0xe05d5d:pct>=85?0xe5b35d:0x55c59b,bounds=new THREE.Box3().setFromObject(g);
  if(bounds.isEmpty())return;
  const helper=new THREE.Box3Helper(bounds,color);dagOverlayGroup.add(helper);
  const c=document.createElement('canvas');c.width=420;c.height=100;const ctx=c.getContext('2d');
  ctx.fillStyle='rgba(5,14,24,.94)';ctx.strokeStyle='#'+color.toString(16).padStart(6,'0');ctx.lineWidth=4;ctx.fillRect(4,4,412,92);ctx.strokeRect(4,4,412,92);
  ctx.fillStyle='#f3e5c4';ctx.font='bold 34px Tahoma';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('ظرفیت مؤثر '+pct.toFixed(1)+'%',210,50);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));
  sprite.position.set(bounds.getCenter(new THREE.Vector3()).x,bounds.max.y+7,bounds.getCenter(new THREE.Vector3()).z);sprite.scale.set(20,4.8,1);dagOverlayGroup.add(sprite);
 });
 const edges=Array.isArray(result.edgeResults)?result.edgeResults:[],maxFlow=Math.max(1,...edges.map(e=>Number(e.stream?.solids_tph)||0));let drawn=0,skipped=0;
 edges.forEach(edge=>{
  const from=resolveSceneGroup(edge.from),to=resolveSceneGroup(edge.to);if(!from||!to){skipped++;return;}
  const a=from.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,8,0));
  const b=to.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,8,0));if(a.distanceTo(b)<1){skipped++;return;}
  const stream=edge.stream||{},flow=Math.max(0,Number(stream.solids_tph)||0),ratio=Math.min(1,flow/maxFlow),color=new THREE.Color().setHSL(.48-.12*ratio,.82,.52);
  const mid=a.clone().lerp(b,.5).add(new THREE.Vector3(0,9,0)),curve=new THREE.CatmullRomCurve3([a,mid,b]);
  const radius=Math.max(.22,Math.min(1.5,.22+1.15*Math.sqrt(ratio)));
  dagOverlayGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve,36,radius,9,false),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.96})));
  const direction=b.clone().sub(mid).normalize(),arrow=new THREE.Mesh(new THREE.ConeGeometry(1.8,5,12),new THREE.MeshBasicMaterial({color}));
  arrow.position.copy(b).addScaledVector(direction,-3);arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);dagOverlayGroup.add(arrow);
  const c=document.createElement('canvas');c.width=760;c.height=180;const ctx=c.getContext('2d');
  ctx.fillStyle='rgba(5,14,24,.94)';ctx.strokeStyle='#55c6a5';ctx.lineWidth=4;ctx.fillRect(4,4,752,172);ctx.strokeRect(4,4,752,172);
  ctx.fillStyle='#f3e5c4';ctx.font='bold 30px Tahoma';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(Number(stream.solids_tph||0).toFixed(1)+' t/h  ·  H₂O '+Number(stream.water_m3ph||0).toFixed(1)+' m³/h',380,62);
  ctx.font='26px Tahoma';ctx.fillText('Cu '+Number(stream.cu_kgph||0).toFixed(1)+' kg/h  ·  Zn '+Number(stream.zn_kgph||0).toFixed(1)+' kg/h',380,120);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));
  sprite.position.copy(mid).add(new THREE.Vector3(0,5,0));sprite.scale.set(34,8,1);dagOverlayGroup.add(sprite);drawn++;
 });
 window.dispatchEvent(new CustomEvent('sargaz:dag-results',{detail:{status:result.status,drawn,skipped,modelRevision:result.modelRevision}}));
 return {drawn,skipped,status:result.status};
}
function showDagResults(result,visible=true){lastDagResult=visible?result:null;const p=window.SargazProjectStore?.load?.();if(!lastDagResult){disposeDagOverlay();return {drawn:0,skipped:0,hidden:true};}const runRevision=Number(lastDagResult.modelRevision??lastDagResult.sceneModelRevision??lastDagResult.model_revision);const stale=Number.isFinite(runRevision)&&runRevision!==Number(p?.model?.revision);if(p?.model?.layerVisibility?.simulationResults===false||stale){disposeDagOverlay();return {drawn:0,skipped:0,hidden:p?.model?.layerVisibility?.simulationResults===false,stale,runRevision,currentRevision:p?.model?.revision};}return drawDagResults(lastDagResult);}
function disposeOperationalOverlay(){
 if(!operationalOverlayGroup)return;
 operationalOverlayGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});
 world.remove(operationalOverlayGroup);operationalOverlayGroup=null;
}
function drawOperationalOverlay(){
 disposeOperationalOverlay();operationalOverlayGroup=new THREE.Group();operationalOverlayGroup.name='WORKING-MODEL-OPERATIONAL-STATE';world.add(operationalOverlayGroup);
 let count=0;
 registry.forEach(g=>{
  if(typeof g.userData.projectEnabled!=='boolean'||g.userData.projectEnabled===false&&g.userData.projectVisible===false)return;
  if(!['crushing','handling','grinding','flotation','dewatering','water','product','utilities'].includes(g.userData.category))return;
  const box=new THREE.Box3().setFromObject(g);if(box.isEmpty())return;
  const center=box.getCenter(new THREE.Vector3());center.y+=box.getSize(new THREE.Vector3()).y*.5+2.5;
  const enabled=g.userData.projectEnabled!==false,color=enabled?0x55b98b:0xd56b61;
  const dot=new THREE.Mesh(new THREE.SphereGeometry(1.25,12,10),new THREE.MeshBasicMaterial({color,depthTest:false}));dot.position.copy(center);operationalOverlayGroup.add(dot);
  const c=document.createElement('canvas');c.width=420;c.height=100;const ctx=c.getContext('2d');ctx.fillStyle='rgba(5,14,24,.92)';ctx.strokeStyle=enabled?'#55b98b':'#d56b61';ctx.lineWidth=3;ctx.fillRect(2,2,416,96);ctx.strokeRect(2,2,416,96);ctx.fillStyle='#f3e5c4';ctx.font='bold 30px Tahoma';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(enabled?'فعال در مدل کاری / Enabled in Working Model':'غیرفعال در مدل کاری / Disabled in Working Model',210,50);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));sprite.position.copy(center).add(new THREE.Vector3(0,2.4,0));sprite.scale.set(15,3.6,1);operationalOverlayGroup.add(sprite);count++;
 });
 return {visible:true,count,meaning:'WORKING_MODEL_ENABLED_STATE_NOT_LIVE_TELEMETRY'};
}
const TWIN_LAYER_CATEGORIES={
 mineTerrain:['mine','haul','feed'],
 plantEquipment:['crushing','handling','grinding','flotation','dewatering','water','product','utilities']
};
function applyTwinLayerVisibility(){
 const project=window.SargazProjectStore?.load?.();if(!project)return;
 const state=project.model?.layerVisibility||{};
 registry.forEach(g=>{
  const category=g.userData.category;
  let allowed=true;
  if(TWIN_LAYER_CATEGORIES.mineTerrain.includes(category))allowed=state.mineTerrain!==false;
  if(TWIN_LAYER_CATEGORIES.plantEquipment.includes(category))allowed=state.plantEquipment!==false;
  if(g.userData.projectLayer&&state[g.userData.projectLayer]===false)allowed=false;
  if(!allowed){
   if(!g.userData.twinLayerHidden){g.userData.twinLayerPriorVisible=g.visible!==false;g.userData.twinLayerHidden=true;}
   g.visible=false;
  }else if(g.userData.twinLayerHidden){
   g.visible=g.userData.twinLayerPriorVisible!==false;g.userData.twinLayerHidden=false;delete g.userData.twinLayerPriorVisible;
  }
  if(g.userData.projectVisible===false)g.visible=false;
 });
 processOverlayVisible=processOverlayRequested&&state.processConnections!==false;
 drawProcessOverlay();
 if(state.operationalState===false||state.plantEquipment===false)disposeOperationalOverlay();else drawOperationalOverlay();
 if(state.simulationResults===false)disposeDagOverlay();else if(lastDagResult){const rr=Number(lastDagResult.modelRevision??lastDagResult.sceneModelRevision??lastDagResult.model_revision);if(Number.isFinite(rr)&&rr!==Number(project.model.revision))disposeDagOverlay();else drawDagResults(lastDagResult);}
 document.querySelectorAll('[data-twin-layer]').forEach(button=>{
  const visible=state[button.dataset.twinLayer]!==false;button.setAttribute('aria-pressed',String(visible));
 });
 return state;
}
function setTwinLayerVisibility(layer,visible){
 const result=window.SargazProjectStore.setTwinLayerVisibility(layer,visible);
 applyTwinLayerVisibility();return result;
}
function refreshProjectScene(){makeUserEquipment();makeUserSceneObjects();registerUnclaimedSceneComponents();syncSceneComponentManifest();applySceneComponentOverrides();rebuildPickables();clearSceneHighlight();if(selectedSceneComponentRuntimeId&&componentRegistry.has(selectedSceneComponentRuntimeId))selectSceneComponent(selectedSceneComponentRuntimeId);else if(selectedEquipmentId)selectSceneEquipment(selectedEquipmentId);applyTwinLayerVisibility();if(baselineComparisonVisible)drawBaselineComparison();}
window.SargazSceneAPI=Object.freeze({
 version:'UWS-03',
 getSnapshot(){const p=window.SargazProjectStore?.load?.(),inventory=sceneComponentInventory();return {version:'UWS-03',selectedEquipmentId,projectId:p?.projectId||null,projectRevision:p?.model?.revision||0,equipmentCount:p?.equipment?.length||0,sceneObjectCount:registry.size,sceneComponentCount:inventory.active,sceneAssemblyCount:inventory.assemblies,scenePartCount:inventory.parts,layers:Object.keys(layers),camera:{position:camera.position.toArray(),target:controls.target.toArray()}};},
 selectEquipment:selectSceneEquipment,focusEquipment:focusSceneEquipment,highlightEquipment:selectSceneEquipment,clearHighlight:clearSceneHighlight,setLayerVisibility:setSceneLayerVisibility,setTwinLayerVisibility,showAnalysisResult,showProcessOverlay,showDagResults,clearDagResults(){lastDagResult=null;disposeDagOverlay();return true;},
 showBaselineComparison,getEquipmentGeometrySnapshot,getSceneGeometryAudit,
 getSceneInventory:sceneComponentInventory,getSceneComponentManifest:sceneComponentManifest,auditSceneComponents,selectSceneComponent,focusSceneComponent,updateSceneComponent,setSceneComponentVisibility,
  setMineSimulation(config={}){const requested=Math.max(0,Math.floor(Number(config.truckCount)||0));animated.forEach((g,i)=>{g.visible=i<requested;});mineSpeedMultiplier=THREE.MathUtils.clamp(35/Math.max(1,Number(config.cycleMinutes)||35),.45,2.2);return {requestedTruckCount:requested,renderedTruckCount:Math.min(requested,animated.length),syntheticFleetLimit:animated.length};},
 addEquipment:addProjectEquipment,updateEquipment:updateProjectEquipment,removeEquipment:removeProjectEquipment,setEquipmentVisibility:setProjectEquipmentVisibility,
 duplicateEquipment(id,options){const item=window.SargazProjectStore.duplicateEquipment(id,options);selectSceneEquipment(item.id);return item;},
 clearEquipment(filter){return window.SargazProjectStore.clearEquipment(filter);},
 addSceneObject(data){const item=window.SargazProjectStore.addSceneObject(data);selectSceneEquipment(item.id);return item;},
 updateSceneObject(id,patch){const item=window.SargazProjectStore.updateSceneObject(id,patch);return item;},
 duplicateSceneObject(id,options){const item=window.SargazProjectStore.duplicateSceneObject(id,options);selectSceneEquipment(item.id);return item;},
 removeSceneObject(id){return window.SargazProjectStore.removeSceneObject(id);},
 setSceneObjectVisibility(id,visible){return window.SargazProjectStore.setSceneObjectVisibility(id,visible);},
 clearSceneObjects(filter){return window.SargazProjectStore.clearSceneObjects(filter);},
 startPlacement,commitPlacement,cancelPlacement,refresh:refreshProjectScene,
 subscribeProject(callback){return window.SargazProjectStore?.subscribe?.(callback)||(()=>{});}
});
window.SargazProjectStore?.subscribe?.(change=>{if(change?.changeKind==='sceneComponent'){applySceneComponentOverrides();rebuildPickables();clearSceneHighlight();if(selectedSceneComponentRuntimeId&&componentRegistry.has(selectedSceneComponentRuntimeId))selectSceneComponent(selectedSceneComponentRuntimeId);applyTwinLayerVisibility();if(baselineComparisonVisible)drawBaselineComparison();}else refreshProjectScene();});
applyTwinLayerVisibility();
canvas.addEventListener('pointermove',e=>{if(!placement)return;const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,camera);const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),point=new THREE.Vector3();if(ray.ray.intersectPlane(plane,point)){placement.group.position.set(point.x,0,point.z);selection.textContent='پیش‌نمایش جانمایی · '+placement.id+' — تأیید یا لغو کنید';}});
window.dispatchEvent(new CustomEvent('sargaz:scene-ready',{detail:{version:'UWS-03'}}));
const views={
 overview:{p:[150,650,930],t:[150,0,0]},mine:{p:[-185,72,112],t:[-145,-8,0]},
 haul:{p:[-42,55,92],t:[-40,0,25]},crushing:{p:[88,105,145],t:[88,4,0]},
 plant:{p:[235,145,205],t:[235,4,0]},flotation:{p:[244,95,135],t:[244,3,0]},
 water:{p:[405,145,205],t:[405,3,0]},product:{p:[405,125,220],t:[405,3,0]},custom:{p:[235,170,245],t:[235,4,82]},
 top:{p:[150,1050,.1],t:[150,0,0]}
};
function moveCamera(key){const portrait=host.clientWidth/Math.max(1,host.clientHeight)<.9;let p,t;if(key==='overview'&&portrait){camera.up.set(1,0,0);p=[150,1050,0];t=[150,0,0]}else if(key==='top'){camera.up.set(0,0,-1);p=views.top.p;t=views.top.t}else{camera.up.set(0,1,0);const v=views[key]||views.overview;p=v.p;t=v.t}cameraTween={fromP:camera.position.clone(),toP:new THREE.Vector3(...p),fromT:controls.target.clone(),toT:new THREE.Vector3(...t),start:performance.now(),duration:560};controls.enabled=false;document.querySelectorAll('[data-camera]').forEach(b=>b.classList.toggle('selected',b.dataset.camera===key))}
document.querySelectorAll('[data-camera]').forEach(b=>b.addEventListener('click',()=>moveCamera(b.dataset.camera)));
document.querySelectorAll('[data-twin-layer]').forEach(button=>button.addEventListener('click',()=>{
 const key=button.dataset.twinLayer,current=window.SargazProjectStore.load().model.layerVisibility?.[key]!==false;
 try{setTwinLayerVisibility(key,!current);}catch(error){console.error('Twin layer visibility failed',error);}
}));
const layerButtons=[...document.querySelectorAll('[data-layer]')];
layerButtons.forEach(b=>b.addEventListener('click',()=>{const key=b.dataset.layer;registry.forEach(g=>{g.visible=key==='all'||g.userData.category===key});document.querySelectorAll('[data-layer]').forEach(x=>x.classList.toggle('selected',x===b));}));

canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(pickables,false)[0];if(hit){const o=hit.object.userData.owner;selection.textContent=o.userData.name+' · '+o.userData.id;canvas.style.cursor='pointer'}else{selection.textContent='برای شناسایی تجهیز، نشانگر را روی آن قرار دهید';canvas.style.cursor='grab'}});
let pointerStart=null;canvas.addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY,id:e.pointerId}},{passive:true});canvas.addEventListener('pointerup',e=>{if(!pointerStart||pointerStart.id!==e.pointerId)return;const moved=Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y);pointerStart=null;if(moved>7)return;const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(pickables,false)[0];if(hit){const componentId=hit.object.userData.sceneComponentId;if(componentId){focusSceneComponent(componentId);}else{const o=hit.object.userData.owner||hit.object;selectSceneEquipment(o.userData.projectEquipmentId||o.userData.projectSceneObjectId||o.userData.id);}}});canvas.addEventListener('pointercancel',()=>{pointerStart=null});
let firstFit=true;function resize(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;if(firstFit){moveCamera('overview');firstFit=false}camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(host);resize();
let t=0,lastFrame=0;const frameInterval=smallGpu?1000/24:1000/30;function animate(now=0){if(document.hidden)return;requestAnimationFrame(animate);if(now-lastFrame<frameInterval)return;const frameScale=lastFrame?Math.min((now-lastFrame)/16.67,2):1;lastFrame=now;t+=.003*frameScale*mineSpeedMultiplier;animated.forEach((g,i)=>{const u=((t*.055+g.userData.routePhase*.19)%1+1)%1;const p=haulCurve.getPointAt(u),tan=haulCurve.getTangentAt(u);g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(tan.z,tan.x)});if(cameraTween){const q=Math.min(1,(performance.now()-cameraTween.start)/cameraTween.duration),e=q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2;camera.position.lerpVectors(cameraTween.fromP,cameraTween.toP,e);controls.target.lerpVectors(cameraTween.fromT,cameraTween.toT,e);if(q>=1){cameraTween=null;controls.enabled=true}}if(controls.enabled)controls.update();renderer.render(scene,camera)}document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastFrame=0;requestAnimationFrame(animate)}});animate();
loading.classList.add('hidden');
