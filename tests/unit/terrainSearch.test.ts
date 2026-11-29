import recordedPlace from '../fixtures/terrain/photon-lake-singletary.json';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_GEOCODER_ENDPOINT, parsePlaces, searchPlaces } from '@/lib/terrain/acquisition';
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});
describe('terrain place search',()=>{
  it('normalizes Photon coordinates and makes readable unique result names',()=>{
    expect(parsePlaces({features:[{geometry:{type:'Point',coordinates:[-71.76,42.14]},properties:{name:'Lake Singletary',city:'Sutton',county:'Worcester County',state:'Massachusetts',country:'United States'}}]})).toEqual([{name:'Lake Singletary, Sutton, Worcester County, Massachusetts, United States',longitude:-71.76,latitude:42.14}]);
    expect(parsePlaces({features:[{geometry:{type:'Point',coordinates:[0,NaN]},properties:{name:'Invalid'}}]})).toEqual([]);
  });
  it('normalizes the recorded live Lake Singletary search result',()=>{const place=parsePlaces(recordedPlace.response)[0];expect(place.name).toContain('Millbury');expect(place.latitude).toBe(42.1698512);expect(place.longitude).toBe(-71.7808478);});
  it('also supports existing custom Nominatim providers',()=>{expect(parsePlaces([{display_name:'A place',lat:'42.1',lon:'-71.2'}])).toEqual([{name:'A place',latitude:42.1,longitude:-71.2}]);});
  it('uses a working default endpoint, caches responses and encodes the query',async()=>{
    const fetch=vi.fn(async()=>new Response(JSON.stringify({features:[{geometry:{type:'Point',coordinates:[-71.76,42.14]},properties:{name:'Lake Singletary'}}]}),{status:200}));vi.stubGlobal('fetch',fetch);
    const found=await searchPlaces('Lake Singletary, MA');expect(found[0].name).toBe('Lake Singletary');const url=new URL(fetch.mock.calls[0][0] as unknown as string);expect(url.origin+url.pathname).toBe(DEFAULT_GEOCODER_ENDPOINT);expect(url.searchParams.get('q')).toBe('Lake Singletary, MA');
    expect(await searchPlaces('Lake Singletary, MA')).toEqual(found);expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('rejects short searches instead of silently doing nothing',async()=>{await expect(searchPlaces('  ')).rejects.toThrow(/at least three/);});
});
