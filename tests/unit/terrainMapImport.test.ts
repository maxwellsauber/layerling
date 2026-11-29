// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { buildMapQuery, importMapData, mapQueryUrl } from '@/lib/terrain/acquisition';

const area={latitude:42.16066053693279,longitude:-71.78144584088392,width:2500,depth:3200};
const outer=[[-71.78,42.16],[-71.77,42.16],[-71.77,42.17],[-71.78,42.17],[-71.78,42.16]];
const inner=[[-71.777,42.163],[-71.773,42.163],[-71.773,42.167],[-71.777,42.167],[-71.777,42.163]];
describe('terrain map imports and bounded acquisition',()=>{
  it('preserves GeoJSON water holes, source identity and mapped building heights',()=>{
    const features=importMapData(JSON.stringify({type:'FeatureCollection',features:[
      {type:'Feature',id:'relation/7',properties:{natural:'water',name:'Test lake'},geometry:{type:'MultiPolygon',coordinates:[[outer,inner]]}},
      {type:'Feature',id:'way/8',properties:{building:'yes',height:12},geometry:{type:'Polygon',coordinates:[outer]}}
    ]}));
    expect(features.find(f=>f.category==='water')).toMatchObject({id:'relation/7/water',polygon:true,geometry:[outer,inner]});
    expect(features.find(f=>f.category==='buildings')?.tags.height).toBe('12');
  });
  it('resolves raw OSM JSON node references without mutating the source',()=>{
    const elements=[...outer.slice(0,-1).map((p,i)=>({type:'node',id:i+1,lon:p[0],lat:p[1]})),{type:'way',id:9,nodes:[1,2,3,4,1]}, {type:'relation',id:10,tags:{natural:'water'},members:[{type:'way',ref:9,role:'outer'}]}];
    const data=JSON.stringify({elements});expect(importMapData(data)[0]).toMatchObject({category:'water',geometry:[outer],polygon:true});
    expect(JSON.stringify({elements})).toBe(data);
  });
  it('imports ordinary OSM XML ways and relations using node references',()=>{
    const nodes=outer.slice(0,-1).map((p,i)=>`<node id="${i+1}" lon="${p[0]}" lat="${p[1]}"/>`).join('');
    const xml=`<osm version="0.6">${nodes}<way id="9"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="building" v="yes"/></way><relation id="10"><member type="way" ref="9" role="outer"/><tag k="natural" v="water"/></relation></osm>`;
    expect(importMapData(xml).map(f=>[f.category,f.geometry])).toEqual([['buildings',[outer]],['water',[outer]]]);
  });
  it('rejects broken polygons, incomplete responses and nongeographic coordinates',()=>{
    expect(()=>importMapData('{"elements":[],"remark":"timeout"}')).toThrow(/Incomplete/);
    expect(()=>importMapData('<osm><way></osm>')).toThrow(/valid OSM/);
    expect(()=>importMapData(JSON.stringify({type:'Feature',properties:{natural:'water'},geometry:{type:'Polygon',coordinates:[outer.slice(0,-1)]}}))).toThrow(/closed/);
    expect(()=>importMapData(JSON.stringify({type:'Feature',properties:{highway:'residential'},geometry:{type:'Point',coordinates:[300,42]}}))).toThrow(/coordinates/);
    expect(importMapData('{"elements":[{"type":"way","id":1,"nodes":[],"tags":{"building":"yes"}}]}')).toEqual([]);
  });
  it('shares the exact bounded query with Turbo and rejects excessive coverage',()=>{
    expect(new URL(mapQueryUrl(area)).searchParams.get('Q')).toBe(buildMapQuery(area));
    expect(buildMapQuery(area)).toContain('way[highway]');
    expect(()=>buildMapQuery({...area,width:20000,depth:20000})).toThrow(/100 km/);
  });
});
