/** Content-based validation evidence. Index staging is audit data, never a cache key. */
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, renameSync, mkdirSync, readdirSync, lstatSync, readlinkSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {execFileSync} from 'node:child_process';
export const hash = value => createHash('sha256').update(value).digest('hex');
export const digest = value => hash(JSON.stringify(value));
export function save(path, value) {
 mkdirSync(dirname(path), {recursive:true});
 const temp = `${path}.${process.pid}.tmp`;
 writeFileSync(temp, JSON.stringify(value,null,2)+'\n'); renameSync(temp,path);
}
export function read(path, fallback=null) {try{return JSON.parse(readFileSync(path,'utf8'));}catch(error){if(error.code==='ENOENT')return fallback;throw error;}}
export function fileHash(path) {
 try {const s=lstatSync(path);return s.isSymbolicLink()?hash('symlink:'+readlinkSync(path)):hash(readFileSync(path));}
 catch(error){if(error.code==='ENOENT')return null;throw error;}
}
export function tree(path, base=path) {
 if(!existsSync(path))return {};
 if(!lstatSync(path).isDirectory())return {[path.slice(base.length).replace(/^\//,'')]:fileHash(path)};
 return Object.fromEntries(readdirSync(path).sort().flatMap(name=>Object.entries(tree(join(path,name),base))));
}
export function environment(root) {
 const pkg=read(join(root,'package.json'),{});
 const installed=Object.fromEntries(Object.keys({...pkg.dependencies,...pkg.devDependencies}).sort().map(name=>[name,fileHash(join(root,'node_modules',name,'package.json'))]));
 const runtime=Object.fromEntries(['brepjs','occt-wasm','manifold-3d'].map(name=>[name,digest(tree(join(root,'node_modules',name)))]));
 return {node:process.version,npm:execFileSync('npm',['--version'],{encoding:'utf8'}).trim(),platform:process.platform,arch:process.arch,
  options:process.env.NODE_OPTIONS??'',ci:process.env.CI??'',tz:process.env.TZ??'',locale:process.env.LANG??'',execArgv:process.execArgv,
  localEnvironmentFiles:Object.fromEntries(['.env','.env.local','.env.production','.env.production.local','.env.test','.env.test.local'].flatMap(p=>[p,'apps/web/'+p]).map(p=>[p,fileHash(join(root,p))])),
  buildEnvironment:Object.fromEntries(Object.keys(process.env).filter(k=>/^(NEXT_PUBLIC_|VITEST_|NEXT_TELEMETRY_DISABLED$)/.test(k)).sort().map(k=>[k,hash(process.env[k])])),
  lockfile:fileHash(join(root,'package-lock.json')),installedLock:fileHash(join(root,'node_modules/.package-lock.json')),installed,runtime};
}
export function snapshot(root, git, config, context, workers) {
 const paths=[...new Set(git('ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean))].sort();
 const generated=p=>config.generatedInputs.some(prefix=>p===prefix||p.startsWith(prefix+'/'));
 const source=Object.fromEntries(paths.filter(p=>!p.startsWith('.upstream-sync/')&&!generated(p)).map(p=>[p,fileHash(join(root,p))]));
 const env=environment(root);
 // Documentation-only edits do not affect executable validation. Tooling and policy do.
 const inputs=Object.fromEntries(Object.entries(source).filter(([p])=>p!=='UPSTREAM_SYNC.md'));
 const common={inputs,env,context};
 return {source,sourceFingerprint:digest(source),generatedSource:Object.fromEntries(paths.filter(generated).map(p=>[p,fileHash(join(root,p))])),environment:env,context,
  changes:{staged:git('diff','--cached','--raw'),unstaged:git('diff','--raw')},
  keys:{typecheck:digest({...common,command:['npm','run','typecheck']}),
   targeted:digest({...common,workers,tests:config.targeted}),
   tests:digest({...common,workers,command:['npm','test','--',`--maxWorkers=${workers}`]}),
   build:digest({...common,commands:config.build})}};
}
export function artifacts(root, config) {return Object.fromEntries(config.artifacts.map(p=>[p,existsSync(join(root,p))?digest(tree(join(root,p))):null]));}
export function reusable(receipt, stage, snapshot, output=null) {
 const saved=receipt?.stages?.[stage];
 return receipt?.schema===1&&saved?.status==='passed'&&saved.exitCode===0&&saved.key===snapshot.keys[stage]&&Array.isArray(saved.evidence)&&saved.evidence.length>0&&saved.evidence.every(e=>fileHash(e.path)===e.hash)&&
  (stage!=='build'||digest(saved.artifacts)===digest(output));
}
