import {Euler,MathUtils,Vector3} from "three";
import type { WorkplaneShape } from "@/types/layerling";

/**
 * What a made group knows about itself and Done in Edit Bundle must not forget (Discussion #1692):
 * a name tag (`layeredText`) or icon tag (`layeredIcon`) bundle, a QR code (`qrCode`) or an SBC board
 * (`sbcBoard`) or a fan (`fan`) or a folding handle (`foldingHandle`). Built again from its parts without these, the group lost its card in the properties
 * panel and showed only the bundle's. The cards read their layers back from the parts, so a tag whose
 * parts no longer make a stack simply shows no card, as before.
 */
export function groupMarksOf(original: WorkplaneShape, rebuilt?: WorkplaneShape): Pick<WorkplaneShape, "layeredText" | "layeredIcon" | "qrCode" | "sbcBoard" | "fan" | "foldingHandle" | "terrain" | "planetary" | "planetaryAxis" | "sideDrive" | "sideDriveAxis" | "axialCartridge" | "sideDriveRole" | "sideDriveAttachmentKey" | "sideDriveContactTrack" | "axialCartridgeRole"> {
  const bundle = original.groupOperation === "bundle";
  // Bundle regrouping recenters its local frame. Keep the world position of the mechanical axis.
  const axis = (value: [number,number] | undefined): [number,number] | undefined => {
    if (!value || !rebuilt) return value ? [...value] : undefined;
    const point = new Vector3(value[0]*(original.mirrorX?-1:1),0,value[1]*(original.mirrorZ?-1:1));
    point.applyEuler(new Euler(MathUtils.degToRad(original.rotationX??0),MathUtils.degToRad(original.rotation),MathUtils.degToRad(original.rotationZ??0)));
    return [original.x+point.x-rebuilt.x,original.z+point.z-rebuilt.z];
  };
  return {
    ...(original.sideDriveRole ? {sideDriveRole: original.sideDriveRole} : {}),
    ...(original.sideDriveAttachmentKey ? {sideDriveAttachmentKey: original.sideDriveAttachmentKey} : {}),
    ...(original.sideDriveContactTrack ? {sideDriveContactTrack: true} : {}),
    ...(original.axialCartridgeRole ? {axialCartridgeRole: original.axialCartridgeRole} : {}),
    ...(bundle && original.planetary ? {planetary: {...structuredClone(original.planetary), generatedFor: 'part-edits-pending'}, planetaryAxis: axis(original.planetaryAxis)} : {}),
    ...(bundle && original.sideDrive ? {sideDrive: {...structuredClone(original.sideDrive), generatedFor: 'part-edits-pending'}, sideDriveAxis: axis(original.sideDriveAxis)} : {}),
    ...(bundle && original.axialCartridge ? {axialCartridge: {...structuredClone(original.axialCartridge), generatedFor: 'part-edits-pending'}, planetaryAxis: axis(original.planetaryAxis)} : {}),
    ...(bundle && original.terrain ? { terrain: structuredClone(original.terrain) } : {}),
    ...(bundle && original.layeredText ? { layeredText: true } : {}),
    ...(bundle && original.layeredIcon ? { layeredIcon: true } : {}),
    ...(original.qrCode ? { qrCode: structuredClone(original.qrCode) } : {}),
    ...(original.sbcBoard ? { sbcBoard: structuredClone(original.sbcBoard) } : {}),
    ...(original.fan ? { fan: structuredClone(original.fan) } : {}),
    ...(original.foldingHandle ? { foldingHandle: structuredClone(original.foldingHandle) } : {}),
  };
}
