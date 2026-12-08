import * as THREE from "three";
import { disposeBoundsTree } from "three-mesh-bvh";
import { restoreGroupedChildren, colorSeparatedExportMeshes, exportBodiesWithLooseHoles, exportColorOrder, exportFaceColors, multicolorExportSolids, resolvedExportColor, unionOverlappingExportMeshes } from "@/lib/editorBooleans";
import type { MeshData } from "@/lib/editorMeshCore";
import { exportMeshesToObjBytes } from "@/lib/objExport";
import { paintedExportFaceColors } from "@/lib/paintMesh";
import { exportMeshesToStl } from "@/lib/stlExport";
import { exportMeshesTo3mfAsync } from "@/lib/threemfExport";
import type { WorkplaneShape } from "@/types/layerling";

export type MeshExportFormat = "stl" | "3mf" | "obj";

/** A mesh file as it is written, and what making it did to the bodies. */
export type MeshExportFile = {
  bytes: Uint8Array;
  /** The bodies in the file and their triangles together. */
  bodies: number;
  triangles: number;
  /** Bodies that lay in each other and were joined into one. */
  merged: number;
  /** Joins and cuts by loose holes that failed; those bodies are written as they were. */
  failed: number;
  /** Tiny loose pieces a cut left behind, which are not written (#352). */
  splinters: number;
};

/**
 * The STL, 3MF or OBJ file of the given bodies: loose holes cut the bodies they reach (#203), bodies lying in each
 * other are joined (STL) or kept apart by colour (3MF, OBJ), a group showing its parts in their own colours keeps
 * them (#153) and a painted body its paint. `title` is the name a 3MF carries.
 *
 * One function for the export window and the bridge, so that it can run in the geometry worker
 * (meshExportFileOffThread in lib/geometryWorker.ts): on the page it held the editor for seconds on a large design.
 */
export async function meshExportFile(shapes: readonly WorkplaneShape[], format: MeshExportFormat, title: string): Promise<MeshExportFile> {
  // A print-layout drive is a coordinated editor bundle, but its accessories
  // must be independent slicer objects. Expand only these explicit mechanical
  // layouts, before the existing loose-hole/color pipeline; never edit the scene.
  const mechanicalGroups=new Map<string,string>();
  const exportShapes=format==='3mf'?shapes.flatMap((shape,index)=>{
    if(shape.axialCartridge?.layout==='print'&&!shape.hidden&&!shape.hole&&shape.groupedShapes?.length)return restoreGroupedChildren(shape);
    if(!shape.sideDrive||shape.sideDrive.layout!=='print'||shape.hidden||shape.hole||!shape.groupedShapes?.length)return [shape];
    return restoreGroupedChildren(shape).flatMap(part=>{
      if(part.sideDriveRole!=='mechanism'||!part.groupedShapes?.length)return [part];
      const bodies=restoreGroupedChildren(part);
      for(const body of bodies)mechanicalGroups.set(body.id,`${shape.name}: planetary mechanism ${index+1}`);
      return bodies;
    });
  }):shapes;
  const { solids: cutSolids, meshes, cut: wasCut, holeCutsFailed } = await exportBodiesWithLooseHoles(exportShapes, { painted: format !== "stl" });
  // Preserve each registered gear body. The general color-overlap pipeline may
  // combine disconnected same-color bodies; that would erase component identity.
  const ordinaryIndices=cutSolids.flatMap((shape,index)=>mechanicalGroups.has(shape.id)?[]:[index]);
  const mechanicalIndices=cutSolids.flatMap((shape,index)=>mechanicalGroups.has(shape.id)?[index]:[]);
  const ordinaryShapes=ordinaryIndices.map(i=>cutSolids[i]),ordinaryMeshes=ordinaryIndices.map(i=>meshes[i]),ordinaryCuts=ordinaryIndices.map(i=>wasCut[i]);
  const ordinary=await (format==='stl'?unionOverlappingExportMeshes(ordinaryShapes,ordinaryMeshes,ordinaryCuts):colorSeparatedExportMeshes(ordinaryShapes,ordinaryMeshes,ordinaryCuts));
  const joined={...ordinary,meshes:[...ordinary.meshes,...mechanicalIndices.map(i=>meshes[i])],quellen:[...ordinary.quellen.map(i=>ordinaryIndices[i]),...mechanicalIndices]};
  const partFaceColors = (mesh: MeshData, sourceIndex: number) => {
    const source = cutSolids[sourceIndex];
    const painted = paintedExportFaceColors(mesh, source);
    if (painted) return painted;
    const solids = source ? multicolorExportSolids(source) : null;
    if (!source || !solids) return undefined;
    const colors = exportFaceColors(mesh, solids, source.color);
    solids.forEach(({ probe }) => {
      disposeBoundsTree.call(probe.geometry);
      probe.geometry.dispose();
      (probe.material as THREE.Material).dispose();
    });
    return colors;
  };
  let bytes: Uint8Array;
  if (format === "stl") {
    bytes = new Uint8Array(exportMeshesToStl(joined.meshes));
  } else if (format === "3mf") {
    const bodies = joined.meshes.map((mesh, index) => {
      const source = cutSolids[joined.quellen[index]];
      // A Multicolor group of parts in one colour goes in that colour, as it is shown, not in its own hidden one.
      return { ...mesh, name: source?.name || mesh.name, color: resolvedExportColor(source), assemblyGroup: source?mechanicalGroups.get(source.id):undefined, faceColors: partFaceColors(mesh, joined.quellen[index]) };
    });
    // The colours in the order the export window lists them: the slicer's filaments 1, 2, 3 ...
    bytes = await exportMeshesTo3mfAsync(bodies, { title, colorOrder: exportColorOrder(shapes) });
  } else {
    const bodies = joined.meshes.map((mesh, index) => ({ ...mesh, color: resolvedExportColor(cutSolids[joined.quellen[index]]), faceColors: partFaceColors(mesh, joined.quellen[index]) }));
    bytes = exportMeshesToObjBytes(bodies);
  }
  return {
    bytes,
    bodies: joined.meshes.length,
    triangles: joined.meshes.reduce((total, mesh) => total + mesh.faces.length, 0),
    merged: joined.verschmolzen,
    failed: joined.gescheitert + holeCutsFailed,
    splinters: joined.splinters,
  };
}
