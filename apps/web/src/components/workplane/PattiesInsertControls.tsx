'use client';
import type {PattiesSettings,WorkplaneShape} from '@/types/layerling';
import {normalizePatties,PATTIES_PATTERNS,PATTIES_PRESETS,PATTIES_MOTIFS,pattiesPatternUses,pattiesPatternFixed,pattiesMinSides} from '@/lib/pattiesPattern';
import {t} from '@/lib/i18n';
import {TerrainNumber,TerrainSection,TerrainHelp} from './TerrainFields';
import {PattiesMotifLoader} from './PattiesMotifLoader';
/** Pattern controls use the same settings, presets, field rules and motif loader as Patties. */
export function PattiesInsertControls({value,onChange,disabled,sources=[]}:{value?:Partial<PattiesSettings>;onChange:(value:PattiesSettings)=>void;disabled:boolean;sources?:readonly WorkplaneShape[]}){
 const s=normalizePatties({...value,mode:'stencil',outline:'rectangle'}),set=(patch:Partial<PattiesSettings>)=>onChange(normalizePatties({...s,...patch,mode:'stencil',outline:'rectangle'})),uses=(field:Parameters<typeof pattiesPatternUses>[1])=>pattiesPatternUses(s.pattern,field);
 const select=<K extends keyof PattiesSettings>(label:string,key:K,options:readonly string[],labels?:readonly string[])=><label className="terrain-field"><span>{label}</span><select aria-label={label} value={String(s[key])} disabled={disabled} onChange={e=>set({[key]:e.target.value})}>{options.map((option,i)=><option key={option} value={option}>{labels?.[i]??option.replaceAll('-',' ')}</option>)}</select></label>;
 const number=(label:string,key:keyof PattiesSettings,min:number,max:number,step=1,help?:string)=><TerrainNumber label={label} value={s[key] as number} min={min} max={max} step={step} help={help} disabled={disabled} onChange={v=>set({[key]:v})}/>;
 const check=(label:string,key:keyof PattiesSettings)=><label className="terrain-check"><input type="checkbox" checked={Boolean(s[key])} disabled={disabled} onChange={e=>set({[key]:e.target.checked})}/>{label}</label>;
 return <>
  <label className="terrain-field"><span>Copy Patties settings<TerrainHelp label="Copy Patties settings" text="Copies the current pattern recipe, including any imported motif. The source stays unchanged. Inserts use stencil mode and the box supplies their outline."/></span><select aria-label="Copy Patties settings" value="" disabled={disabled} onChange={e=>{const source=sources.find(p=>p.id===e.target.value);if(source)set(normalizePatties(source.patties));}}><option value="">Choose Patties shape…</option>{sources.filter(p=>p.kind==='patties').map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
  <label className="terrain-field"><span>{t('prop.pattiesPattern')}</span><select aria-label="Insert pattern" value={s.pattern} disabled={disabled} onChange={e=>{const pattern=e.target.value as PattiesSettings['pattern'];set({...PATTIES_PRESETS[pattern],pattern});}}>{PATTIES_PATTERNS.map(pattern=><option key={pattern} value={pattern}>{t(`patties.pattern.${pattern}`)}</option>)}</select></label>
  {select(t('prop.pattiesLayout'),'layout',['straight','polar'],[t('patties.layout.straight'),t('patties.layout.polar')])}
  {!pattiesPatternFixed(s.pattern)?<>{number(t('prop.pattiesCount'),'count',1,60)}{number(t('prop.pattiesGap'),'gap',.4,20,.1,t('patties.gapHint'))}</>:null}
  {uses('rows')?number(t('prop.pattiesRows'),'rows',0,60,1,t('patties.rowsHint')):null}
  {number('Solid retaining border (mm)','frame',1,20,.1,'The border is kept solid where the spacer rings support the insert. It grows automatically when the box needs more engagement.')}
  {uses('cell')?select(t('prop.pattiesCell'),'cell',['pill','ellipse'],[t('patties.cell.pill'),t('patties.cell.ellipse')]):null}
  {uses('motif')?<>{select(t('prop.pattiesCell'),'motif',PATTIES_MOTIFS.filter(m=>m!=='custom'||!!s.motifLoops?.length),PATTIES_MOTIFS.filter(m=>m!=='custom'||!!s.motifLoops?.length).map(m=>t(`patties.motif.${m}`)))}<TerrainSection title="Import own motif"><PattiesMotifLoader disabled={disabled} onLoaded={motifLoops=>set({motif:'custom',motifLoops})}/></TerrainSection></>:null}
  <TerrainSection title="Pattern shaping">
   {uses('bulge')?number(t('prop.pattiesBulge'),'bulge',-100,100,1,t('patties.bulgeHint')):null}
   {uses('focus')?<>{number(t('prop.pattiesFocusX'),'focusX',-100,100)}{number(t('prop.pattiesFocusY'),'focusY',-100,100)}</>:null}
   {uses('turn')?number(t('prop.pattiesTurn'),'turn',-180,180):null}
   {uses('roundness')?number(t('prop.pattiesRoundness'),'roundness',0,100):null}
   {uses('sides')?number('Corners / petals / bands','sides',pattiesMinSides(s.pattern),12):null}
   {uses('amount')?number('Pattern variation (%)','amount',0,100):null}
   {uses('seed')?number(t('prop.pattiesSeed'),'seed',0,9999):null}
   {s.layout==='polar'?number(t('prop.pattiesHub'),'hub',0,90):null}
   {uses('chamfer')?number(t('prop.pattiesChamfer'),'chamfer',0,10,.1):null}
   {number(t('prop.pattiesTilt'),'tilt',-60,60,1,'Uses Patties’ sloping holes. Tilted inserts are printed; flat holes also have laser-cut outlines in the kit.')}
   {uses('alternate')?select(t('prop.pattiesAlternate'),'alternate',['none','mirror','turn']):null}
   {uses('motif')?<>{select('Alternate directions','motifAlternate',['none','columns','rows','checkerboard'])}{s.motifAlternate!=='none'?select('Alternate by','motifAlternateStyle',['rotate','mirror']):null}{check('Mirror figure horizontally','motifMirrorX')}{check('Mirror figure vertically','motifMirrorY')}{number('Row stagger (%)','motifStagger',0,100)}{number('Figure size (%)','motifScale',10,100)}</>:null}
   {check(t('prop.pattiesSeamless'),'seamless')}{check(t('prop.pattiesCutEdge'),'cutEdge')}
  </TerrainSection>
 </>;
}
