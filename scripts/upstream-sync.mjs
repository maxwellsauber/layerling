#!/usr/bin/env node
/** Deliberate, resumable upstream integration. No resets or unconditional validation bypass. */
import {execFileSync, spawnSync} from 'node:child_process';
import {readFileSync, mkdirSync, openSync, closeSync, unlinkSync, existsSync, cpSync, mkdtempSync} from 'node:fs';
import {resolve, join, dirname} from 'node:path';
import {hostname, tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {assertExpectationOnly,assertRecoveryInputs,verifyFilteredRetry} from './upstream-sync-recovery.mjs';
import {hash, digest, save, read, fileHash, tree, snapshot, artifacts, reusable, environment} from './upstream-sync-receipt.mjs';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']}).trimEnd();
const root=git('rev-parse','--show-toplevel');process.chdir(root);
const [mode='report',ref='upstream/main',...extra]=process.argv.slice(2);
const home=join(root,'.upstream-sync');mkdirSync(home,{recursive:true});
const stateFile=join(home,'state.json'),receiptFile=join(home,'receipt.json');
const config=read(join(root,'scripts/upstream-sync.protection.json'));
if(!config)throw Error('Missing scripts/upstream-sync.protection.json');
const workers=process.env.UPSTREAM_SYNC_TEST_WORKERS??'2';
if(!/^(?:[1-9]|[12][0-9]|3[0-2])$/.test(workers))throw Error('UPSTREAM_SYNC_TEST_WORKERS must be an integer from 1 to 32.');
let state=read(stateFile), lockOwned=false;
const exists=ref=>{try{git('rev-parse','--verify',ref);return true;}catch{return false;}};
const matches=(path,entries)=>entries.some(p=>p.endsWith('/')?path.startsWith(p):path===p);
function persist(){save(stateFile,state);summary();}
function summary(){
 if(!state)return;
 save(join(home,'summary.json'),{version:state.version,target:state.target,checkpoint:state.checkpoint,branch:state.branch,
  elapsedSeconds:Math.round((Date.now()-Date.parse(state.started))/1000),result:state.phase,
  ...state.metrics,outstanding:state.failure??null,logs:state.logs??[]});
}
function metric(name,n=1){state.metrics[name]=(state.metrics[name]??0)+n;persist();}
function command(cmd,args,{allowFailure=false,cwd=root}={}){
 const log=join(home,'logs',`${Date.now()}-${state?.logs?.length??0}-${cmd.replace(/\W/g,'')}.log`);mkdirSync(dirname(log),{recursive:true});
 if(state){state.logs.push(log);state.pending={cmd,args,log};persist();}
 const fd=openSync(log,'w');let result;
 try{result=spawnSync(cmd,args,{cwd,stdio:['ignore',fd,fd],timeout:Number(process.env.UPSTREAM_SYNC_COMMAND_TIMEOUT_MS??7200000),maxBuffer:1024*1024});}finally{closeSync(fd);}
 if(state){state.pending=null;persist();}
 if(result.status!==0&&!allowFailure){
  const excerpt=readFileSync(log,'utf8').split('\n').slice(-18).join('\n');
  throw Error(`${cmd} ${args.join(' ')} failed (${result.status??result.signal??result.error?.code}). Log: ${log}\n${excerpt}`);
 }
 return {...result,log};
}
function acquire(){
 const path=join(home,'lock.json'),previous=read(path);
 if(previous){
  if(previous.host!==hostname())throw Error('Another host owns the sync lock. Inspect .upstream-sync/lock.json before removing it.');
  let alive=true;try{process.kill(previous.pid,0);}catch(error){if(error.code==='ESRCH')alive=false;else throw error;}
  if(alive)throw Error(`Sync command already running (pid ${previous.pid}).`);
  unlinkSync(path);
 }
 const fd=openSync(path,'wx');closeSync(fd);lockOwned=true;save(path,{pid:process.pid,host:hostname()});
}
function permissions(){
 const path=join(resolve(git('rev-parse','--git-common-dir')),`upstream-sync-probe-${process.pid}`);
 try{const fd=openSync(path,'wx');closeSync(fd);unlinkSync(path);return true;}
 catch(error){if(['EACCES','EPERM','EROFS'].includes(error.code))return false;throw error;}
}
function requireGit(){
 if(permissions())return;
 if(state&&!state.handoffPending){state.handoffPending=true;metric('manualHandoffs');}
 const action=state&&state.phase!=='done'?'resume':'run';
 const error=Error(`Git metadata is read-only in this environment. In Terminal, from this repository, run:\nnode scripts/upstream-sync.mjs ${action}\nExisting matching validation receipts will be reused.`);error.exitCode=4;throw error;
}
function init(){
 if(state&&state.phase!=='done')return;
 if(exists('MERGE_HEAD')){
  state={schema:1,started:new Date().toISOString(),phase:'merging',originalBranch:git('branch','--show-current'),branch:git('branch','--show-current'),
   checkpoint:git('rev-parse','HEAD'),target:git('rev-parse','MERGE_HEAD'),metrics:{},logs:[],accepted:{}};
  try{state.version=JSON.parse(git('show',`${state.target}:package.json`)).version;}catch{state.version='unknown';}
  state.remote=git('remote','get-url','origin');state.base=git('merge-base',state.checkpoint,state.target);captureProtection();persist();return;
 }
 throw Error('No active synchronization. Use run/start in Terminal; validate can also adopt an existing merge.');
}
function context(){
 if(!state)throw Error('No synchronization state.');
 if(git('branch','--show-current')!==state.branch)throw Error(`Expected branch ${state.branch}. Switch back before resuming.`);
 const head=git('rev-parse','HEAD');
 if(head!==state.checkpoint&&head!==state.commit)throw Error('HEAD changed outside this synchronization. Inspect state before continuing.');
 if(exists('MERGE_HEAD')&&git('rev-parse','MERGE_HEAD')!==state.target)throw Error('Merge target changed.');
 return {checkpoint:state.checkpoint,target:state.target,base:state.base,branch:state.branch,remote:state.remote,
  tooling:digest([fileHash(fileURLToPath(import.meta.url)),fileHash(fileURLToPath(new URL('./upstream-sync-receipt.mjs',import.meta.url))),config])};
}
function captureProtection(){
 const paths=git('ls-tree','-r','--name-only',state.checkpoint).split('\n').filter(p=>matches(p,config.standalone)||matches(p,config.shared));
 state.protected=Object.fromEntries(paths.map(p=>[p,hash(execFileSync('git',['show',`${state.checkpoint}:${p}`],{maxBuffer:64*1024*1024}))]));
}
function sanity(){
 context();
 const paths=[...new Set(git('ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean))];
 const markers=paths.filter(p=>{try{return /^(?:<{7} |={7}$|>{7} )/m.test(readFileSync(p,'utf8'));}catch{return false;}});
 if(markers.length)throw Error('Unresolved source conflict markers: '+markers.join(', '));
 const unexpected=Object.entries(state.protected).filter(([p,before])=>{
  const now=fileHash(join(root,p));
  return matches(p,config.standalone)?now!==before&&state.accepted[p]?.hash!==now:now===null;
 }).map(([p])=>p);
 if(unexpected.length)throw Error(`Protected custom files changed or disappeared: ${unexpected.join(', ')}. Review each change; record intentional content with accept <path> <reason>.`);
 command('git',['diff','HEAD','--check']);
 for(const p of git('ls-files','--others','--exclude-standard','-z').split('\0').filter(Boolean)){
  if(p.startsWith('.upstream-sync/'))continue;
  const result=command('git',['diff','--no-index','--check','--','/dev/null',p],{allowFailure:true});
  if(![0,1].includes(result.status)||readFileSync(result.log,'utf8').trim())throw Error(`Untracked file whitespace/error: ${p}. See ${result.log}`);
 }
}
function takeSnapshot(){return snapshot(root,git,config,context(),workers);}
function testReport(path){
 const report=read(path);
 if(!report||!Array.isArray(report.testResults)||report.testResults.length===0||!Number.isInteger(report.numTotalTests)||report.numTotalTests<1)throw Error(`Incomplete test report: ${path}`);
 const assertions=report.testResults.flatMap(s=>(s.assertionResults??[]).map(a=>({...a,file:s.name})));
 if(assertions.length!==report.numTotalTests||assertions.some(a=>!['passed','failed'].includes(a.status))||report.numPendingTests>0||report.numRuntimeErrorTestSuites>0||report.numTotalTestSuites<report.testResults.length||report.numPendingTestSuites>0||report.numTodoTests>0||report.testResults.some(s=>s.message)||report.testResults.some(s=>s.status!=='passed'&&s.status!=='failed'))throw Error(`Incomplete, skipped or infrastructure-failed test run: ${path}`);
 const failed=assertions.filter(a=>a.status==='failed');
 return {report,failed,assertions};
}
function testRun(files,maxWorkers,label,{filter,filtered=false}={}){
 const path=join(home,'logs',`${Date.now()}-${label}.json`);
 const progress=path.replace(/\.json$/,'.progress.jsonl'),reporter=join(dirname(fileURLToPath(import.meta.url)),'upstream-sync-progress.mjs');
 const beforeProgress=process.env.UPSTREAM_SYNC_PROGRESS_FILE;process.env.UPSTREAM_SYNC_PROGRESS_FILE=progress;
 let result;try{result=command('npm',['test','--',...files,...(filter?['--testNamePattern',filter]:[]),`--maxWorkers=${maxWorkers}`,'--reporter=json',`--reporter=${reporter}`,`--outputFile=${path}`],{allowFailure:true});}finally{if(beforeProgress===undefined)delete process.env.UPSTREAM_SYNC_PROGRESS_FILE;else process.env.UPSTREAM_SYNC_PROGRESS_FILE=beforeProgress;}

 if(result.signal||result.error)throw Error(`Interrupted test process; never reusable. See ${result.log}`);
 const parsed=filtered?{report:read(path),assertions:[],failed:[]}:testReport(path);if(result.status!==0){state.lastFailedTestPath=path;persist();}return {...parsed,...result,path};
}
function tests(files,full){
 metric(full?'fullValidationExecutions':'targetedExecutions');
 let selection=files;
 if(full){const receipt=read(receiptFile),current=takeSnapshot();if(reusable(receipt,'targeted',current)){
   const covered=receipt.stages.targeted.coveredFiles??(receipt.stages.targeted.reports??[]).flatMap(p=>testReport(p).report.testResults.map(s=>s.name));
   const excluded=[...new Set(covered.map(p=>p.startsWith(root+'/')?p.slice(root.length+1):p).filter(p=>/^tests\/unit\/.*\.test\.ts$/.test(p)))];
   selection=excluded.flatMap(p=>['--exclude',p]);state.fullTestExclusions=excluded;persist();
   console.log(`Full validation: reusing ${excluded.length} already-validated test files; running the remaining standard suite.`);
 }}
 const result=testRun(selection,workers,full?'full':'targeted');
 if(result.status===0&&result.report.success===true&&result.failed.length===0)return [result.path];
 const timeout=a=>/timed out|timeout/i.test((a.failureMessages??[]).join('\n'));
 if(!result.failed.length||!result.failed.every(timeout)){
  const category=result.failed.some(a=>/hash|fingerprint/i.test(a.fullName))?'numerical fingerprint (compare pinned upstream; do not relax expectations)':'assertion/infrastructure';
  throw Error(`${category} failure. Inspect ${result.path}. Run targeted or baseline with the failing test files; do not rerun the entire suite for diagnosis.`);
 }
 metric('timeouts',result.failed.length);
 const reports=[result.path];
 for(const file of [...new Set(result.failed.map(a=>a.file))]){
  metric('targetedExecutions');const retry=testRun([file],1,'timeout-retry');reports.push(retry.path);
  const needed=result.failed.filter(a=>a.file===file);
  if(retry.status!==0||retry.report.success!==true||retry.failed.length||needed.some(a=>!retry.assertions.some(b=>b.fullName===a.fullName&&b.status==='passed')))throw Error(`Isolated timeout retry failed or omitted failed tests. See ${retry.path}`);
 }
 return reports;
}

function repairExpectations(){
 init();sanity();const receipt=read(receiptFile),before=receipt?.snapshot,current=takeSnapshot();
 if(!before||receipt.stages.targeted?.status!=='failed')throw Error('Requires a completed failed targeted stage.');
 const reportPath=state.lastFailedTestPath,original=testReport(reportPath),files=[...new Set(original.failed.map(a=>a.file.startsWith(root+'/')?a.file.slice(root.length+1):a.file))];
 const tooling=['AGENTS.md','UPSTREAM_SYNC.md','scripts/upstream-sync.mjs','scripts/upstream-sync-recovery.mjs','scripts/upstream-sync-progress.mjs','tests/maintenance/upstream-sync-recovery.test.mjs'];
 const changed=assertRecoveryInputs(before,current,files,tooling);
 for(const file of files){const old=execFileSync('git',['show',`${state.checkpoint}:${file}`],{encoding:'utf8',maxBuffer:64*1024*1024});if(hash(old)!==before.source[file])throw Error('The original test input is not recoverable from the checkpoint: '+file);assertExpectationOnly(old,readFileSync(join(root,file),'utf8'));}
 const escaped=original.failed.map(a=>a.fullName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 save(join(home,'expectation-recovery-before.json'),receipt);
 metric('targetedExecutions');const retry=testRun(files,1,'expectation-retry',{filter:'^(?:'+escaped.join('|')+')$',filtered:true});
 if(retry.status!==0)throw Error('Expectation retry failed: '+retry.path);
 const coverage=verifyFilteredRetry(original.report,retry.report),after=takeSnapshot();if(current.keys.targeted!==after.keys.targeted)throw Error('Inputs changed during the retry.');
 const audit=join(home,'expectation-recovery.json');save(audit,{checkpoint:state.checkpoint,target:state.target,changed,coverage,original:{path:reportPath,hash:fileHash(reportPath)},retry:{path:retry.path,hash:fileHash(retry.path)},before,after});
 const evidence=[...new Set([reportPath,retry.path,audit,join(home,'expectation-recovery-before.json')])].map(path=>({path,hash:fileHash(path)}));
 if(reusable(receipt,'typecheck',before))receipt.stages.typecheck={...receipt.stages.typecheck,key:after.keys.typecheck,recoveredFromKey:receipt.stages.typecheck.key,evidence:[...receipt.stages.typecheck.evidence,...evidence]};
 receipt.snapshot=after;receipt.stages.targeted={status:'passed',exitCode:0,key:after.keys.targeted,finished:new Date().toISOString(),reports:[reportPath,retry.path],coveredFiles:coverage.coveredFiles,recovery:audit,evidence};
 save(receiptFile,receipt);state.failure=null;state.phase='merging';state.metrics.reusedAssertions=coverage.reused;persist();console.log(`Reused ${coverage.reused} passing assertions; ${coverage.retried} corrected expectations passed. Run validate for the remaining suite/build.`);
}

function validate(){
 init();sanity();
 const lock=fileHash(join(root,'package-lock.json'));
 const baselineLock=(()=>{try{return hash(execFileSync('git',['show',`${state.checkpoint}:package-lock.json`]));}catch{return null;}})();
 if(lock!==baselineLock&&state.installedDependencyLock!==lock){
  command('npm',['ci','--no-audit','--no-fund']);state.installedDependencyLock=lock;persist();
 }
 let receipt=read(receiptFile,{schema:1,stages:{}});
 const stages=['typecheck','targeted','tests','build'];
 for(const stage of stages){
  const before=takeSnapshot();
  if(reusable(receipt,stage,before,stage==='build'?artifacts(root,config):null)){metric('reusedValidationStages');console.log(`${stage}: reused verified receipt`);continue;}
  const previous=receipt.stages[stage];
  if(previous?.status==='failed'&&previous.key===before.keys[stage])throw Error(`${stage} previously failed with identical inputs. Inspect ${previous.log}; fix inputs or use retry-stage ${stage} after investigating.`);
  receipt={schema:1,snapshot:before,policy:{workers,commands:{typecheck:['npm','run','typecheck'],targeted:['npm','test','--',...config.targeted,`--maxWorkers=${workers}`],tests:['npm','test','--',`--maxWorkers=${workers}`],build:config.build},testConfig:fileHash(join(root,'tests/vitest.config.ts'))},stages:receipt.stages};
  receipt.stages[stage]={status:'running',key:before.keys[stage],started:new Date().toISOString()};save(receiptFile,receipt);
  console.log(`${stage}: running (logs in .upstream-sync/logs)`);
  try{
   let reports=[];
   if(stage==='typecheck')command('npm',['run','typecheck']);
   else if(stage==='targeted')reports=tests(config.targeted,false);
   else if(stage==='tests')reports=tests([],true);
   else {for(const [cmd,...args] of config.build){if(args.includes('build'))metric('productionBuildExecutions');command(cmd,args);}}
   if(stage==='build'&&Object.values(artifacts(root,config)).some(v=>v===null))throw Error('Build finished without required generated artifacts. Inspect artifact paths in the protection policy.');
   const after=takeSnapshot();if(before.keys[stage]!==after.keys[stage])throw Error('Validation inputs changed during execution; rerun the affected stage.');
   receipt.snapshot=after;receipt.stages[stage]={...receipt.stages[stage],status:'passed',exitCode:0,finished:new Date().toISOString(),reports,
    log:state.logs.at(-1),evidence:[...new Set([...reports,state.logs.at(-1)])].map(path=>({path,hash:fileHash(path)})),artifacts:stage==='build'?artifacts(root,config):undefined};save(receiptFile,receipt);
  }catch(error){receipt.stages[stage]={...receipt.stages[stage],status:'failed',exitCode:1,error:error.message,log:state.logs.at(-1)};save(receiptFile,receipt);throw error;}
 }
 state.phase='validated';state.failure=null;persist();console.log('Validation complete. finish will verify this receipt without rerunning validation.');
}
function checkReceipt(){
 const current=takeSnapshot(),receipt=read(receiptFile);
 const invalid=['typecheck','targeted','tests','build'].filter(s=>!reusable(receipt,s,current,s==='build'?artifacts(root,config):null));
 if(invalid.length)throw Error(`Missing/stale/unsuccessful validation: ${invalid.join(', ')}. Run validate; matching stages will be reused.`);
}
function archiveRerere(){
 const source=join(resolve(git('rev-parse','--git-common-dir')),'rr-cache');
 if(existsSync(source))cpSync(source,join(home,'rerere'),{recursive:true});
 save(join(home,'rerere-origin.json'),{remote:state.remote});
}
function finish(){
 init();requireGit();
 if(!state.commit&&git('rev-parse','HEAD')!==state.checkpoint&&!exists('MERGE_HEAD')){
  const candidate=git('rev-parse','HEAD'),parents=git('show','-s','--format=%P','HEAD').split(' ');
  if(parents.length===2&&parents[0]===state.checkpoint&&parents[1]===state.target&&git('show','-s','--format=%s','HEAD')===`Merge Layerling ${state.version} and preserve Max's Playground`){state.commit=candidate;persist();}
 }
 context();
 if(!state.commit){
  // A previous process may have committed before it could persist the commit ID.
  if(!exists('MERGE_HEAD'))throw Error('Merge missing. Inspect HEAD/state before finalizing; no commit will be guessed.');
  sanity();checkReceipt();
  command('git',['rerere']);archiveRerere();
  command('git',['add','-A']);command('git',['diff','--cached','--check']);
  if(git('diff','--name-only','--diff-filter=U'))throw Error('Unmerged index paths remain.');
  checkReceipt();
  command('git',['commit','-m',`Merge Layerling ${state.version} and preserve Max's Playground`]);
  state.commit=git('rev-parse','HEAD');state.phase='committed';persist();
 }
 checkReceipt();
 if(git('remote','get-url','origin')!==state.remote)throw Error('Origin URL changed. Inspect before pushing.');
 command('git',['push','--set-upstream','origin',`HEAD:refs/heads/${state.branch}`]);
 const parents=git('show','-s','--format=%P','HEAD').split(' ');
 if(parents.length!==2||parents[0]!==state.checkpoint||parents[1]!==state.target)throw Error('Unexpected merge parents.');
 command('git',['merge-base','--is-ancestor',state.target,'HEAD']);
 const remote=git('ls-remote','--heads','origin',`refs/heads/${state.branch}`).split(/\s/)[0];
 if(remote!==state.commit||git('rev-parse','HEAD')!==state.commit||git('branch','--show-current')!==state.branch)throw Error('Local/remote branch verification failed.');
 if(git('status','--porcelain'))throw Error('Push succeeded, but working tree has retained changes. Inspect git status.');
 state.phase='done';state.failure=null;persist();console.log(`Pushed and verified ${state.branch} (${state.commit.slice(0,12)}). Summary: .upstream-sync/summary.json`);
}
function start(){
 requireGit();
 if(state&&state.phase!=='done')throw Error('A synchronization already exists. Use resume; its target will not change.');
 if(exists('MERGE_HEAD'))throw Error('Existing merge: use validate to adopt it.');
 const branch=git('branch','--show-current');if(!branch)throw Error('Detached HEAD; switch to your working branch first.');
 if(state)save(join(home,'history',`${state.started.replace(/\W/g,'')}.json`),{state,receipt:read(receiptFile)});
 state={schema:1,started:new Date().toISOString(),phase:'preparing',originalBranch:branch,branch,metrics:{},logs:[],accepted:{},remote:git('remote','get-url','origin'),selectedRef:ref};persist();
 prepare();
}
function prepare(){
 requireGit();
 if(!state.checkpoint){
  const changes=git('status','--porcelain');
  if(changes){
   const paths=git('ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean);
   const suspicious=paths.filter(p=>/(^|\/)(\.env(?!\.example)|id_rsa|credentials|.*\.pem$)/.test(p));
   if(suspicious.length)throw Error('Review potentially private checkpoint files before proceeding: '+suspicious.join(', '));
   command('git',['add','-A']);command('git',['diff','--cached','--check']);command('git',['commit','-m','Checkpoint Max’s Playground before upstream synchronization']);
  }
  state.checkpoint=git('rev-parse','HEAD');state.backup=`backup/pre-upstream-${state.started.replace(/[-:.]/g,'')}`;persist();
 }
 command('git',['push','origin',`${state.checkpoint}:refs/heads/${state.originalBranch}`,`${state.checkpoint}:refs/heads/${state.backup}`]);
 if(!state.target){
  command('git',['fetch','upstream']);state.target=git('rev-parse',`${state.selectedRef}^{commit}`);
  state.version=JSON.parse(git('show',`${state.target}:package.json`)).version;state.base=git('merge-base',state.checkpoint,state.target);captureProtection();persist();
 }
 command('git',['config','rerere.enabled','true']);command('git',['config','rerere.autoupdate','false']);
 if(read(join(home,'rerere-origin.json'))?.remote===state.remote&&existsSync(join(home,'rerere')))cpSync(join(home,'rerere'),join(resolve(git('rev-parse','--git-common-dir')),'rr-cache'),{recursive:true,force:false});
 const already=spawnSync('git',['merge-base','--is-ancestor',state.target,state.checkpoint],{stdio:'ignore'});
 if(already.status===0){state.phase='done';persist();console.log('Pinned upstream already included. Checkpoint pushed; no application validation needed.');return;}
 if(state.branch===state.originalBranch){
  state.branch=`integration/upstream-${state.started.replace(/[-:.]/g,'')}`;
  if(git('branch','--show-current')!==state.branch){
   if(exists(`refs/heads/${state.branch}`))throw Error('Integration branch already exists. Inspect it before resuming preparation.');
   command('git',['switch','-c',state.branch]);
  }
  persist();
 }
 if(!exists('MERGE_HEAD')){
  const result=command('git',['merge','--no-ff','--no-commit',state.target],{allowFailure:true});
  if(result.status!==0&&!exists('MERGE_HEAD'))throw Error(`Merge could not start. See ${result.log}`);
 }
 state.phase='merging';state.conflicts=git('diff','--name-only','--diff-filter=U').split('\n').filter(Boolean);persist();
 const remaining=git('rerere','remaining').split('\n').filter(Boolean);
 state.metrics.conflictsAutomaticallyResolved=state.conflicts.filter(p=>!remaining.includes(p)).length;
 state.metrics.conflictsRequiringIntervention=remaining.length;persist();
 command('git',['rerere','diff']);
 console.log(`Pinned Layerling ${state.version} (${state.target.slice(0,12)}). Conflicts: ${state.conflicts.length}; unfamiliar: ${remaining.length}.`);
 if(remaining.length)throw Error(`Resolve unfamiliar conflicts, then resume: ${remaining.join(', ')}`);
}
function resume(){
 if(!state)throw Error('No saved synchronization. Use run.');
 if(state.phase==='done'){console.log('Synchronization already completed. See .upstream-sync/summary.json');return;}
 requireGit();if(state.phase==='preparing')prepare();
 if(state.phase==='done')return;
 if(state.commit||(!exists('MERGE_HEAD')&&state.target&&git('rev-parse','HEAD')!==state.checkpoint)){finish();return;}
 validate();finish();
}
function baseline(files){
 init();if(!files.length)throw Error('Use baseline <failing test file> [...]. Only those tests run.');
 if(files.some(p=>!/^tests\/.*\.test\.[cm]?[jt]sx?$/.test(p)||p.includes('..')))throw Error('Specify repository-relative test paths.');
 const key=digest({target:state.target,environment:environment(root),files});const cached=join(home,'baselines',key+'.json');
 if(read(cached)?.complete){console.log(`Pinned upstream baseline reused: ${cached}`);return;}
 const temp=mkdtempSync(join(tmpdir(),'layerling-upstream-baseline-'));
 command('git',['archive',`--output=${join(temp,'source.tar')}`,state.target]);command('tar',['-xf',join(temp,'source.tar'),'-C',temp]);
 // Install the pinned lockfile independently; never mutate the working dependency tree.
 command('npm',['ci','--no-audit','--no-fund'],{cwd:temp});
 metric('targetedExecutions');const report=join(temp,'baseline.json');
 const result=command('npm',['test','--',...files,'--maxWorkers=1','--reporter=json',`--outputFile=${report}`],{cwd:temp,allowFailure:true});
 const parsed=testReport(report);if(result.signal||result.error)throw Error('Upstream baseline interrupted; not cached.');
 save(cached,{complete:true,target:state.target,environment:environment(root),files,exitCode:result.status,report:parsed.report,installedEnvironment:environment(temp),log:result.log,temp});
 const fork=state.lastFailedTestPath?read(state.lastFailedTestPath):null;
 const inherited=parsed.failed.filter(a=>fork?.testResults?.some(s=>(s.assertionResults??[]).some(b=>b.status==='failed'&&b.fullName===a.fullName&&digest(b.failureMessages)===digest(a.failureMessages)))).map(a=>a.fullName);
 console.log(`Matching failing assertions (exact messages): ${inherited.length}. Inspect baseline report; no failures are waived.`);
 console.log(`Pinned upstream baseline ${result.status===0?'passed':'FAILED (inherited candidate; compare failure details explicitly)'}: ${cached}. Fork validation is still required.`);
}
try{
 if(mode==='permissions')console.log(permissions()?'Git metadata writable.':'Git metadata read-only. Use Terminal for run/resume/finish; validate works here.');
 else if(mode==='report')console.log(JSON.stringify({summary:read(join(home,'summary.json')),pending:state?.pending,conflicts:state?.conflicts,validation:Object.fromEntries(Object.entries(read(receiptFile)?.stages??{}).map(([k,v])=>[k,{status:v.status,finished:v.finished,log:v.log}])),details:'.upstream-sync/state.json; .upstream-sync/receipt.json'},null,2));
 else {
  acquire();
  if(mode==='start'||mode==='run'){start();if(mode==='run'&&state.phase!=='done'){validate();finish();}}
  else if(mode==='resume')resume();
  else if(mode==='validate')validate();
  else if(mode==='repair-expectations')repairExpectations();
  else if(mode==='finish'||mode==='finalize')finish();
  else if(mode==='targeted'){init();sanity();tests([ref,...extra],false);}
  else if(mode==='baseline')baseline(ref==='upstream/main'?[]:[ref,...extra]);
  else if(mode==='accept'){
   init();const reason=extra.join(' ').trim();if(!reason||!state.protected[ref]||fileHash(join(root,ref))===null)throw Error('accept requires an existing protected file and a review reason; deleted modules cannot be accepted.');
   state.accepted[ref]={hash:fileHash(join(root,ref)),reason};persist();console.log('Accepted only the reviewed current content: '+ref);
  }else if(mode==='retry-stage'){
   if(!['typecheck','targeted','tests','build'].includes(ref))throw Error('Specify typecheck, targeted, tests or build.');
   const receipt=read(receiptFile);if(receipt){delete receipt.stages[ref];save(receiptFile,receipt);}console.log('Stage evidence cleared. Run validate to execute it again; this does not skip validation.');
  }else throw Error('Usage: upstream-sync.mjs [run|start|resume|validate|finish|report|permissions|targeted|baseline|accept|retry-stage] [ref/path/stage]');
 }
}catch(error){if(state){state.failure=error.message;persist();}console.error(error.message);process.exitCode=error.exitCode??1;}
finally{if(lockOwned)unlinkSync(join(home,'lock.json'));}
