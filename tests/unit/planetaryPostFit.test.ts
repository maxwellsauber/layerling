// @vitest-environment jsdom
import {it,expect} from 'vitest';
import manifoldModule from 'manifold-3d';
import {makeSideDriveMount} from '@/lib/planetary/sideDriveMounts';
import {kitPrimitive} from '@/lib/planetary/crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {makePlanetaryAttachment} from '@/lib/planetary/attachments';
it('seats a screw-in artwork post against a flat gear face without interference',async()=>{const r=await manifoldModule();r.setup();const source=kitPrimitive('box',2,2,2),a={...makePlanetaryAttachment(source,'test'),connector:{kind:'hex-screw' as const,clearance:.25}},m=makeSideDriveMount(kitPrimitive('box',25,25,10),a,0,0,10,r,'test',true),gear=mountObjectSolid(m.mounted,r),post=mountObjectSolid(m.post!,r),hit=gear.intersect(post);expect(hit.volume()).toBeLessThan(.005);hit.delete();post.delete();gear.delete();});
