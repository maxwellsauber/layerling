#!/usr/bin/env node
/** Deliberate upstream integration. No resets, force pushes or blanket conflict resolution. */
import {execFileSync, spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const run=(command,args)=>{const r=spawnSync(command,args,{stdio:'inherit'});if(r.status!==0)throw Error(`${command} failed (${r.status ?? r.signal})`);};
const exists=ref=>{try{git('rev-parse','--verify',ref);return true;}catch{return false;}};
const root=git('rev-parse','--show-toplevel');process.chdir(root);
const [mode='report',ref='upstream/main']=process.argv.slice(2);
function markers(){
 const paths=git('ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean);
 return [...new Set(paths)].filter(p=>{try{return /^(?:<{7} |={7}$|>{7} )/m.test(readFileSync(p,'utf8'));}catch{return false;}});
}
function report(){
 const target=exists('MERGE_HEAD')?'MERGE_HEAD':ref;
 const base=git('merge-base','HEAD',target);
 const conflicts=git('diff','--name-only','--diff-filter=U');
 console.log(`Branch: ${git('branch','--show-current')}\nLocal: ${git('rev-parse','HEAD')}\nUpstream: ${git('rev-parse',target)}\nMerge base: ${base}`);
 console.log('Commits local/upstream:',git('rev-list','--left-right','--count',`HEAD...${target}`));
 console.log('Unmerged index paths:',conflicts?conflicts.split('\n').length:0);
 console.log('Remaining source markers:',markers().join('\n')||'none');
 console.log('Review custom delta: git diff '+base+' HEAD -- <path>');
 console.log('Review upstream delta: git diff '+base+' '+target+' -- <path>');
}
function validate(){
 const remaining=markers();if(remaining.length)throw Error('Resolve source markers first:\n'+remaining.join('\n'));
 run('git',['diff','--check']);
 // A full sync runs every CAD fixture. Keep concurrent WASM heaps bounded;
 // ordinary npm test retains the repository's usual worker policy.
 const workers=process.env.UPSTREAM_SYNC_TEST_WORKERS??'2';
 if(!/^(?:[1-9]|[12][0-9]|3[0-2])$/.test(workers))throw Error('UPSTREAM_SYNC_TEST_WORKERS must be an integer from 1 to 32.');
 run('npm',['run','typecheck']);run('npm',['test','--',`--maxWorkers=${workers}`]);run('npm',['run','build']);
}
try{
 if(mode==='report')report();
 else if(mode==='start'){
  if(exists('MERGE_HEAD'))throw Error('Merge already in progress; use report.');
  if(git('status','--porcelain'))throw Error('Checkpoint outstanding work before starting.');
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15);
  run('git',['config','rerere.enabled','true']);run('git',['config','rerere.autoupdate','false']);
  run('git',['fetch','upstream']);
  run('git',['branch',`backup/pre-upstream-${stamp}`]);
  run('git',['switch','-c',`integration/upstream-${stamp}`]);
  const merged=spawnSync('git',['merge','--no-ff','--no-commit',ref],{stdio:'inherit'});
  if(merged.status!==0&&!exists('MERGE_HEAD'))throw Error('Merge could not start.');
  report();console.log('Resolve conflicts, then validate. Nothing was pushed.');
 }else if(mode==='validate')validate();
 else if(mode==='finish'){
  if(!exists('MERGE_HEAD'))throw Error('No merge is in progress.');
  validate();
  run('git',['rerere']);run('git',['add','-A']);
  if(git('diff','--name-only','--diff-filter=U'))throw Error('Unmerged index paths remain.');
  run('git',['diff','--cached','--check']);
  run('git',['commit','-m','Merge upstream Layerling and preserve Max’s Playground features']);
  console.log('Merge committed locally. Review git show --stat; push the integration branch explicitly.');
 }else throw Error('Usage: node scripts/upstream-sync.mjs [report|start|validate|finish] [upstream/main]');
}catch(error){console.error(error.message);process.exitCode=1;}
