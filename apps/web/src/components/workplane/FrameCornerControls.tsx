'use client';
import { cubeDimensions, cubeStaggered, cubeRailMinimumHeight, type CubeCornerSettings } from '@/lib/terrain/frameCube';
import type { WorkplaneShape } from '@/types/layerling';
import { MIN_CORNER_EXTENSION } from '@/lib/terrain/frameInterfaces';
import type { TerrainFrameSettings } from '@/lib/terrain/model';
import { CORNER_ASSEMBLIES, CORNER_STYLES, cornerBlock, miterRelief, type CornerBlockSettings } from '@/lib/terrain/frameAssembly';
import { TerrainHelp, TerrainNumber, TerrainSection } from './TerrainFields';
/** Shared by terrain and standalone frames. Mechanical fit remains in the
 * existing Connector fit section, not duplicated per assembly method. */
export function FrameCornerControls({frame,onChange,disabled,shape}:{frame:TerrainFrameSettings;shape?:WorkplaneShape;onChange:(patch:Partial<TerrainFrameSettings>)=>void;disabled:boolean}){
 const railFront=(p:WorkplaneShape|undefined):number|undefined=>{if(!p)return;if(/^(North|East|South|West) rail /.test(p.name))return p.height+3;for(const child of p.groupedShapes??[]){const height=railFront(child);if(height)return height;}};
 const actualRailFront=Math.max(railFront(shape)??18.1,frame.cornerAssembly==='blocks'&&frame.cornerBlock?.style==='cube'&&cubeStaggered(frame)?cubeRailMinimumHeight(frame):18.1);
 const b=cornerBlock(frame),c=cubeDimensions(frame,actualRailFront),cube=(patch:CubeCornerSettings)=>onChange({cornerBlock:{...b,cube:{...b.cube,...patch}}}),update=(patch:Partial<CornerBlockSettings>)=>onChange({cornerBlock:{...b,...patch}});
 const num=(label:string,key:Exclude<keyof CornerBlockSettings,'style'|'cube'>,min:number,max:number,step=.1,help?:string)=><TerrainNumber label={label} help={help} value={b[key]} min={min} max={max} step={step} disabled={disabled} onChange={value=>update({[key]:value})}/>;
 const relief=miterRelief(frame),setRelief=(patch:Partial<typeof relief>)=>onChange({miterRelief:{...relief,...patch}});
 const limit=frame.profileWidth-frame.rimWidth-frame.clearance-3;
 const bodyHelp=`Cube size and rail face width are independent. Narrow rails use vertically staggered pockets for the same straight clips; depth increases when needed. Artwork margin and panel dimensions stay unchanged. Body: ${c.width.toFixed(1)} × ${c.depth.toFixed(1)} × ${c.height.toFixed(1)} mm. Minimum width/depth: ${c.minimumFootprint} mm. Minimum height at this offset: ${Math.max(18.1,c.minimumHeight).toFixed(1)} mm. Height and front offset must enclose the pockets and alignment keys. Cube backs may project behind the backing.`;
 return <TerrainSection title="Corner Assembly" open help="Mitered corners use hidden L-shaped clips. Dedicated corner blocks use two standard straight clips each, plus any rail splice clips. The export includes a production corner test using your current settings.">
  <label className="terrain-field edge-modifier-field"><span>Assembly Type</span><select aria-label="Assembly Type" value={frame.cornerAssembly??'mitered'} disabled={disabled} onChange={e=>onChange({cornerAssembly:e.target.value as TerrainFrameSettings['cornerAssembly']})}>{CORNER_ASSEMBLIES.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}</select></label>
  {frame.cornerAssembly==='blocks'?<>
   <label className="terrain-field edge-modifier-field"><span>Corner style<TerrainHelp label="Corner style" text="The decorative exterior changes independently of the shared straight connector interface. Four matching blocks use eight straight clips; long rail splices use the same clips."/></span><select aria-label="Corner style" value={b.style} disabled={disabled} onChange={e=>{const style=e.target.value as CornerBlockSettings['style'];onChange({cornerBlock:{...b,style,...(style==='cube'?{cube:{...b.cube,size:b.cube?.size??c.size,recessDepth:b.cube?.recessDepth??2,insideOverlap:b.cube?.insideOverlap??2}}:{})}});}}>{CORNER_STYLES.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}</select></label>
   {b.style==='cube'?<>
    <label className="terrain-check"><input type="checkbox" aria-label="Slim block depth" checked={b.cube?.slim??false} disabled={disabled} onChange={e=>cube({slim:e.target.checked})}/>Slim block depth<TerrainHelp label="Slim block depth" text="Keeps the square block faces but reduces front-to-back thickness to the space needed for the rails and sockets. Staggered clip pockets move closer, retaining a 1.2 mm wall. Existing straight clips still fit; reprint rails and blocks together. Independent dimensions override automatic block thickness. Turn off for full cubes."/></label>
    {!c.independent?<TerrainNumber label="Block size (mm)" value={c.size} min={c.minimumSize} max={500} disabled={disabled} help={bodyHelp} onChange={size=>cube({size})}/>:null}
    <label className="terrain-field edge-modifier-field"><span>Edge treatment</span><select aria-label="Edge treatment" value={c.edge} disabled={disabled} onChange={e=>cube({edge:e.target.value as CubeCornerSettings['edge']})}><option value="sharp">Sharp</option><option value="chamfered">Chamfered</option><option value="rounded">Rounded</option></select></label>
    {c.edge!=='sharp'?<TerrainNumber label={c.edge==='rounded'?'Block edge radius (mm)':'Block edge chamfer (mm)'} value={c.edgeSize} min={.2} max={Math.min(frame.rimWidth+frame.clearance-1.5,3)} step={.1} disabled={disabled} help="Softens exterior edges while preserving material around panel grooves and connectors." onChange={edgeSize=>cube({edgeSize})}/>:null}
    <TerrainSection title="Rail seating" help="These settings control how the rails enter the cube and how much of the junction is hidden. They do not change the connector design.">
     <TerrainNumber label="Rail recess depth (mm)" value={c.recessDepth} min={0} max={Math.min(6,frame.profileWidth-19.4-b.seamGap)} step={.25} disabled={disabled} help="Rail ends tuck behind the cube face. Zero restores the exposed butt joint. Changing recess or rail width requires matching regenerated rails and blocks; existing clips still fit." onChange={recessDepth=>cube({recessDepth})}/>
     <TerrainNumber label="Inside corner overlap (mm)" value={c.insideOverlap} min={0} max={6} step={.25} disabled={disabled} help="Moves the whole cube inward over the rail junction, keeping its size and flat faces. Internal sockets and panel recesses provide clearance. Zero restores the original position. Rails, clips and panel sizes stay unchanged." onChange={insideOverlap=>cube({insideOverlap,...(insideOverlap>0?{frontOffset:Math.max(c.frontOffset,frame.clearance+1.2)}:{})})}/>
     <TerrainNumber label="Front offset (mm)" value={c.frontOffset} min={c.recessDepth||c.insideOverlap?frame.clearance+1.2:0} max={200} step={.5} disabled={disabled} help="How far the cube projects beyond the rail front. Its height and position must leave material around both receiving pockets and alignment keys." onChange={frontOffset=>cube({frontOffset})}/>
    </TerrainSection>
    <TerrainSection title="Custom block dimensions" open={c.independent} help={bodyHelp}>
     <label className="terrain-check"><input type="checkbox" aria-label="Independent block dimensions" checked={c.independent} disabled={disabled} onChange={e=>cube({independent:e.target.checked,...(e.target.checked?{width:c.width,height:c.height,depth:c.depth}:{size:Math.max(c.width,c.height,c.depth)})})}/>Independent block dimensions</label>
     {c.independent?(['width','height','depth'] as const).map(key=><TerrainNumber key={key} label={`Block ${key} (mm)`} value={c[key]} min={key==='height'?Math.max(18.1,c.minimumHeight):c.minimumFootprint} max={500} disabled={disabled} help={bodyHelp} onChange={value=>cube({[key]:value})}/>):null}
    </TerrainSection>
   </>:num('Corner extension (mm)','extension',MIN_CORNER_EXTENSION,100,1,`Block length is ${(frame.profileWidth+b.extension).toFixed(1)} mm along each edge. Leaves room for the standard connectors while preserving panel dimensions.`)}
   {b.style==='rounded'?num('Corner radius (mm)','radius',1,limit):null}
   {b.style==='chamfered'?num('Corner chamfer (mm)','chamfer',1,limit):null}
   {b.style==='raised'?num('Raised corner offset (mm)','raisedOffset',.4,4):null}
   <TerrainSection title="Seam appearance" help="Cosmetic seam settings leave clip and catch dimensions unchanged. Mechanical fit uses the Connector fit controls.">
    {num('Seam gap (mm)','seamGap',0,.6,.05,'Intentional visual gap between adjoining parts. Separate from connector fit.')}{!(b.style==='cube'&&c.recessDepth>0)?num('Seam chamfer (mm)','seamChamfer',0,1,.1,'Small bevel on visible mating edges. Hidden recessed joints do not need it.'):null}
   </TerrainSection>
  </>:<>
   <label className="terrain-check"><input type="checkbox" aria-label="Relieve hidden miter faces" checked={relief.enabled} disabled={disabled} onChange={e=>setRelief({enabled:e.target.checked})}/>Relieve hidden miter faces<TerrainHelp label="Relieve hidden miter faces" text="Recesses hidden mating surfaces while preserving visible seam edges, alignment keys and pocket walls. Starts at 0.25 mm per face. Existing clips still fit. Accommodates surface imperfections, not inaccurate angles or rail lengths. The corner test uses the same relief."/></label>
   {relief.enabled?<>
    <TerrainNumber label="Relief depth per face (mm)" value={relief.depth} min={.1} max={.5} step={.05} disabled={disabled} onChange={depth=>setRelief({depth})}/>
    <TerrainNumber label="Miter contact band (mm)" value={relief.contactBand} min={1} max={3} step={.1} disabled={disabled} onChange={contactBand=>setRelief({contactBand})}/>
   </>:null}
  </>}
 </TerrainSection>;
}
