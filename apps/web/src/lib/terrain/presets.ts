import { categories, defaultTerrain, type Category, type TerrainSettings } from './model';

const masks:Record<string,Category[]>={
  'Terrain Only':[], 'Lake Map':['water','roads','labels'],
  'Street Map':['roads','buildings','water','labels'],
  'Detailed City':['buildings','roads','water','parks','labels'],
  'Hiking Map':['trails','water','labels'], 'Layered Laser Map':['buildings','roads','water'],
};
export const terrainPresetNames=Object.keys(masks);
export function terrainPreset(settings:TerrainSettings,name:string):Partial<TerrainSettings> {
  const enabled=masks[name];if(!enabled)return {};
  const features=Object.fromEntries(categories.map(c=>[c,{...settings.features[c],enabled:enabled.includes(c)}])) as TerrainSettings['features'];
  if(name==='Layered Laser Map'){
    const defaults=defaultTerrain().settings;
    for(const c of categories)features[c]={...features[c],laser:'engrave'};
    return {features,mode:'laser',layers:defaults.layers,thickness:defaults.thickness};
  }
  return {features};
}
