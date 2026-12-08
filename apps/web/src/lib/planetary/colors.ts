import type {WorkplaneShape} from '@/types/layerling';
export function planetaryPartColor(colors:Record<string,string>|undefined,key:string,fallback:string){return colors?.[key]??(key.startsWith('planet-')?colors?.planets:key.startsWith('outer-planet-')?colors?.['outer-planets']:undefined)??fallback;}
/** Appearance-only patch: preserves all mesh arrays and the manufacturing geometry key. */
export function recolorPlanetary(shape:WorkplaneShape,key:string,color:string):Partial<WorkplaneShape>{
 if(!shape.planetary||!/^#[0-9a-f]{6}$/i.test(color))throw Error('Choose a valid component color.');
 const prefix=key==='planets'?'planet-':key==='outer-planets'?'outer-planet-':null;
 const previous=prefix?Object.fromEntries(Object.entries(shape.planetary.colors??{}).filter(([k])=>!k.startsWith(prefix))):shape.planetary.colors;
 const colors={...previous,[key]:color};
 return {planetary:{...shape.planetary,colors},groupedShapes:shape.groupedShapes?.map((p,i)=>({...p,color:planetaryPartColor(colors,i===0?'sun':i===1?'ring':i<shape.planetary!.planets+2?`planet-${i-1}`:i===shape.planetary!.planets+2?'outer-ring':`outer-planet-${i-shape.planetary!.planets-2}`,p.color)}))};
}
