import { beforeAll, describe, expect, it, vi } from "vitest";
import manifoldModule from "manifold-3d";
import { strFromU8, unzipSync } from "fflate";
import { colorSeparatedExportMeshes, exportBodiesWithLooseHoles, unionOverlappingExportMeshes } from "@/lib/editorBooleans";
import { meshExportFile } from "@/lib/meshExportFile";
import { exportMeshesToObjBytes } from "@/lib/objExport";
import { exportMeshesToStl } from "@/lib/stlExport";
import { rememberManifoldRuntime } from "@/lib/manifoldHandle";
import type { WorkplaneShape } from "@/types/layerling";

const kernel = vi.hoisted(() => ({ runtime: null as Promise<unknown> | null }));
vi.mock("@/lib/editorMeshCore", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/editorMeshCore")>()),
  getManifoldRuntime: () => kernel.runtime,
}));
beforeAll(async () => {
  kernel.runtime = manifoldModule().then((runtime) => { runtime.setup(); rememberManifoldRuntime(runtime); return runtime; });
  await kernel.runtime;
});

/*
 * The STL, 3MF and OBJ file of a design as one function (it runs in the geometry worker): the bytes are the ones the
 * steps give when taken one by one, as the export window took them before.
 */

const box = (id: string, patch: Record<string, unknown> = {}) => ({ id, name: id, kind: "box", color: "#cc3300", x: 0, z: 0, elevation: 0, size: 20, width: 20, depth: 20, height: 10, rotation: 0, ...patch }) as unknown as WorkplaneShape;
// Two boxes lying in each other, one apart in another colour, and a loose hole through the first.
const design = [box("a"), box("b", { x: 10 }), box("c", { x: 60, color: "#0055aa" }), box("hole", { hole: true, width: 4, depth: 4, size: 4, height: 30, elevation: -5 })];

describe("a mesh file made in one go", () => {
  it("writes the STL the single steps write, and says what was joined", async () => {
    const file = await meshExportFile(design, "stl", "Design");
    const { solids, meshes, cut, holeCutsFailed } = await exportBodiesWithLooseHoles(design);
    const joined = await unionOverlappingExportMeshes(solids, meshes, cut);
    expect(Array.from(file.bytes)).toEqual(Array.from(new Uint8Array(exportMeshesToStl(joined.meshes))));
    expect(file.bytes.byteLength).toBe(84 + 50 * file.triangles);
    expect(file).toMatchObject({ bodies: joined.meshes.length, merged: joined.verschmolzen, failed: joined.gescheitert + holeCutsFailed, splinters: joined.splinters });
    expect(file.merged).toBeGreaterThan(0);
  });

  it("writes the OBJ the single steps write, each body in its colour", async () => {
    const file = await meshExportFile(design, "obj", "Design");
    const { solids, meshes, cut } = await exportBodiesWithLooseHoles(design, { painted: true });
    const joined = await colorSeparatedExportMeshes(solids, meshes, cut);
    const bodies = joined.meshes.map((mesh, index) => ({ ...mesh, color: solids[joined.quellen[index]]?.color, faceColors: undefined }));
    expect(strFromU8(file.bytes)).toBe(strFromU8(exportMeshesToObjBytes(bodies)));
    expect(file.bodies).toBe(joined.meshes.length);
  });

  it("writes a 3MF with the design's title and both colours", async () => {
    const file = await meshExportFile(design, "3mf", "My design");
    const model = strFromU8(unzipSync(file.bytes)["3D/3dmodel.model"]);
    expect(model).toContain("My design");
    expect(model.toLowerCase()).toContain("#cc3300");
    expect(model.toLowerCase()).toContain("#0055aa");
    expect(file.triangles).toBeGreaterThan(0);
  });

  it("writes nothing but a header for a design without bodies", async () => {
    const file = await meshExportFile([box("hole", { hole: true })], "stl", "Empty");
    expect(file).toMatchObject({ bodies: 0, triangles: 0 });
  });
});

it('keeps crank accessories arrangeable and the planetary mechanism registered through ordinary 3MF export',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive');const {defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 const runtime=await kernel.runtime as Awaited<ReturnType<typeof manifoldModule>>;
 const shape=buildSideDrive({...defaultSideDrive(),layout:'print'},runtime,'main-export-drive'),before=JSON.stringify(shape);
 const file=await meshExportFile([shape],'3mf','Cranky'),xml=strFromU8(unzipSync(file.bytes)['3D/3dmodel.model']);
 const build=xml.match(/<build>([\s\S]*?)<\/build>/)![1];expect(build.match(/<item /g)).toHaveLength(13);
 const groups=[...xml.matchAll(/<components>(.*?)<\/components>/g)];expect(groups).toHaveLength(1);expect(groups[0][1].match(/<component /g)).toHaveLength(8);
 expect(JSON.stringify(shape)).toBe(before);expect(file.failed).toBe(0);
},30_000);

it('exports the native axial cartridge as independently arrangeable print objects',async()=>{
 const {buildAxialCartridgeShape}=await import('@/lib/planetary/axialCartridge'),{defaultAxialCartridge}=await import('@/lib/planetary/axialCartridgeModel'),{loadTextFonts}=await import('@/lib/textFonts');await loadTextFonts();
 const runtime=await kernel.runtime as Awaited<ReturnType<typeof manifoldModule>>,shape=buildAxialCartridgeShape({...defaultAxialCartridge(),layout:'print'},runtime,'toolbar-cartridge'),before=JSON.stringify(shape);
 const result=await meshExportFile([shape],'3mf','Axial cartridge'),xml=strFromU8(unzipSync(result.bytes)['3D/3dmodel.model']);
 expect(xml.match(/<item /g)).toHaveLength(13);expect(xml).not.toContain('<components>');expect(JSON.stringify(shape)).toBe(before);
},30_000);

it('keeps the removable clicker and its screws independently arrangeable in toolbar 3MF export',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 const runtime=await kernel.runtime as Awaited<ReturnType<typeof manifoldModule>>,shape=buildSideDrive({...defaultSideDrive(),layout:'print',clicker:{mode:'free',engagement:.2,wire:1.2}},runtime,'toolbar-clicker');
 const result=await meshExportFile([shape],'3mf','Cranky clicker'),xml=strFromU8(unzipSync(result.bytes)['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(16);expect(result.failed).toBe(0);
},30_000);
