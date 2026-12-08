// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {defaultSideDrive,validateSideDrive} from '@/lib/planetary/sideDriveModel';
import {sideDriveClickerMeasures,CLICKER_TRAVEL} from '@/lib/planetary/sideDriveClicker';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapes} from '@/lib/editorMeshCore';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
const settings=(mode:'free'|'click'='free')=>({...defaultSideDrive(),clicker:{mode,engagement:.2,wire:1.2}});
it.each(['free','click'] as const)('builds a connected native spring module and screw-compatible dock in %s mode',mode=>{
 const s=settings(mode),shape=buildSideDrive(s,r,'clicker'),parts=restoreGroupedChildren(shape),pawl=parts.find(p=>p.sideDriveRole==='clicker')!,body=mountObjectSolid(pawl,r),pieces=body.decompose();
 try{expect(pieces).toHaveLength(1);expect(body.status()).toBe('NoError');}finally{pieces.forEach(p=>p.delete());body.delete();}
 expect(parts.filter(p=>p.sideDriveRole==='clicker-bolt')).toHaveLength(2);expect(sideDriveIsComplete(shape)).toBe(true);expect(sideDriveClickerMeasures(s).travel).toBe(mode==='free'?CLICKER_TRAVEL:0);
},30_000);
it('keeps quiet mode clear while reporting only intended elastic tip contacts in click mode',()=>{
 const quiet=inspectSideDrive(buildSideDrive(settings(),r),r,9),click=inspectSideDrive(buildSideDrive(settings('click'),r),r,13);
 expect(quiet.collisions).toEqual([]);expect(quiet.flexContacts).toEqual([]);expect(click.collisions).toEqual([]);expect(click.flexContacts.length).toBeGreaterThan(0);expect(click.scope).toContain('not simulated');
},60_000);
it('grounds independent clicker parts and validates bounded settings',()=>{
 const shape=buildSideDrive({...settings(),layout:'print'},r);for(const p of restoreGroupedChildren(shape))expect(boundsForShapes([p]).minY).toBeCloseTo(0,4);
 expect(sideDriveIsComplete({...shape,groupedShapes:shape.groupedShapes!.filter(p=>p.sideDriveRole!=='clicker')})).toBe(false);
 expect(()=>validateSideDrive({...settings(),clicker:{mode:'click',engagement:1,wire:1.2}})).toThrow('Clicker');
},30_000);

it('never treats contact with an unmarked body or outside the designed tip as elastic clearance',async()=>{
 const {expectedSideDriveClickerContact}=await import('@/lib/planetary/sideDriveClicker'),{kitPrimitive}=await import('@/lib/planetary/crankMount');
 const s=settings('click'),d=sideDriveClickerMeasures(s),pawl={...kitPrimitive('box',1,1,1),sideDriveRole:'clicker' as const},ring={...kitPrimitive('box',1,1,1),sideDriveContactTrack:true};
 const hit={min:[-.2,d.bottom,d.trackRadius-.1],max:[.2,d.bottom+3,d.trackRadius]};
 expect(expectedSideDriveClickerContact(s,pawl,ring,hit)).toBe(true);expect(expectedSideDriveClickerContact(s,pawl,{...ring,sideDriveContactTrack:false},hit)).toBe(false);
 expect(expectedSideDriveClickerContact(s,pawl,ring,{...hit,min:[-10,...hit.min.slice(1)]})).toBe(false);expect(expectedSideDriveClickerContact(settings('free'),pawl,ring,hit)).toBe(false);
});

it('inspects clicker contact in the native mechanism frame regardless of rigid workplane pose',()=>{
 const shape=buildSideDrive(settings('click'),r,'posed-clicker'),before=JSON.stringify(shape),plain=inspectSideDrive(shape,r,8),posed=inspectSideDrive({...shape,x:120,z:-45,elevation:30,rotation:47,rotationX:25,rotationZ:12,mirrorX:true},r,8);
 expect(posed.collisions).toEqual([]);expect(posed.flexContacts.length).toBe(plain.flexContacts.length);expect(JSON.stringify(shape)).toBe(before);
 expect(()=>inspectSideDrive({...shape,width:shape.width*1.1},r,8)).toThrow('Restore generated size');
},60_000);
it('saves the actual clicker recipe and exports independent printable spring and screws',async()=>{
 const {exportLylProject,importLylProject}=await import('@/lib/lylProject'),{DEFAULT_WORKPLANE_WORKSPACE}=await import('@/lib/workplaneSettings'),{sideDrivePrintArchive}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate');
 const shape=buildSideDrive({...settings('click'),layout:'print'},r,'clicker-persist'),saved=await importLylProject(await exportLylProject({projectId:'clicker',projectName:'Clicker',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE})),restored=saved.shapes[0];
 expect(sideDriveIsComplete(restored)).toBe(true);expect(restored.sideDrive!.clicker).toEqual(settings('click').clicker);
 const files=unzipSync(await sideDrivePrintArchive(restored)),recipe=JSON.parse(strFromU8(files['recipe.json'])),model=strFromU8(unzipSync(files['Cranky-print-kit.3mf'])['3D/3dmodel.model']);
 expect(recipe.clicker).toEqual(settings('click').clicker);expect(model.match(/<item /g)).toHaveLength(16);expect(strFromU8(files['ASSEMBLY.txt'])).toContain('3 mm radial travel');
},30_000);

it.each([1,1.6])('builds the bounded spring-band endpoint %s mm at maximum engagement',wire=>{
 const shape=buildSideDrive({...settings('click'),clicker:{mode:'click',engagement:.4,wire}},r,'clicker-limits');expect(sideDriveIsComplete(shape)).toBe(true);
},30_000);
