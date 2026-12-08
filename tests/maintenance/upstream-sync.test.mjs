import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
const cli=resolve('scripts/upstream-sync.mjs');
const shell=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
function fixture(t){
 const temp=mkdtempSync(join(tmpdir(),'sync-tool-test-'));t.after(()=>rmSync(temp,{recursive:true,force:true}));
 const repo=join(temp,'work'),origin=join(temp,'origin.git'),upstream=join(temp,'upstream.git');
 mkdirSync(repo);shell(temp,'init','--bare',origin);shell(temp,'init','--bare',upstream);shell(repo,'init','-b','main');
 shell(repo,'config','user.name','Sync Test');shell(repo,'config','user.email','sync@example.invalid');shell(repo,'config','commit.gpgsign','false');
 const write=(p,s)=>{mkdirSync(join(repo,p,'..'),{recursive:true});writeFileSync(join(repo,p),s);};
 write('.gitignore','.upstream-sync/\nnode_modules/\nout/\n');
 write('package.json',JSON.stringify({name:'sync-fixture',version:'1.0.0',scripts:{typecheck:'node step.cjs typecheck',test:'node step.cjs tests',build:'node step.cjs build'}}));
 write('package-lock.json','{"lockfileVersion":3,"packages":{}}');
 write('source.txt','base\n');write('custom.txt','custom\n');
 write('scripts/upstream-sync.protection.json',JSON.stringify({standalone:['custom.txt'],shared:['source.txt'],targeted:['tests/example.test.js'],generatedInputs:['generated.txt'],artifacts:['out/result'],build:[['npm','run','build']]}));
 write('tests/example.test.js','// test fixture\n');
 write('step.cjs',`const fs=require('fs');const stage=process.argv[2];const home='.upstream-sync';fs.mkdirSync(home,{recursive:true});const p=home+'/counts.json';const counts=fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):{};counts[stage]=(counts[stage]||0)+1;fs.writeFileSync(p,JSON.stringify(counts));
if(stage==='build'){fs.mkdirSync('out',{recursive:true});fs.writeFileSync('out/result','built');fs.writeFileSync('generated.txt','normal build output\\n');}
if(stage==='tests'){const a=process.argv.slice(3);const output=a.find(x=>x.startsWith('--outputFile=')).slice(13);const behavior=fs.readFileSync('source.txt','utf8');const failed=behavior.includes('assertion')||(behavior.includes('timeout')&&!a.includes('--maxWorkers=1'));const missing=behavior.includes('incomplete');const report={success:!failed,numTotalTests:1,numTotalTestSuites:1,numPendingTests:missing?1:0,testResults:[{name:process.cwd()+'/tests/example.test.js',status:failed?'failed':'passed',assertionResults:[{fullName:'fixture works',status:failed?'failed':'passed',failureMessages:failed?[behavior.includes('timeout')?'Test timed out in 5000ms':'AssertionError: wrong answer']:[]}]}]};fs.writeFileSync(output,JSON.stringify(report));if(failed)process.exitCode=1;}`);
 shell(repo,'add','.');shell(repo,'commit','-m','base');const base=shell(repo,'rev-parse','HEAD');
 shell(repo,'remote','add','origin',origin);shell(repo,'remote','add','upstream',upstream);shell(repo,'push','-u','origin','main');shell(repo,'push','upstream','main');
 shell(repo,'switch','-c','incoming');write('upstream.txt','release\n');shell(repo,'add','.');shell(repo,'commit','-m','incoming');const target=shell(repo,'rev-parse','HEAD');shell(repo,'push','upstream','HEAD:main');shell(repo,'switch','main');
 write('local.txt','fork\n');shell(repo,'add','.');shell(repo,'commit','-m','fork');
 const run=(...args)=>{const r=spawnSync(process.execPath,[cli,...args],{cwd:repo,encoding:'utf8',timeout:60000});return {...r,text:r.stdout+r.stderr};};
 const good=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.text);return r;};
 const counts=()=>JSON.parse(readFileSync(join(repo,'.upstream-sync/counts.json')));
 return {repo,write,run,good,counts,target,base,origin,upstream};
}
test('uninterrupted run pins, validates once, records rerere and verifies pushed merge',t=>{
 const f=fixture(t);f.good('run');assert.deepEqual(f.counts(),{typecheck:1,tests:2,build:1});
 const s=JSON.parse(readFileSync(join(f.repo,'.upstream-sync/state.json')));assert.equal(s.phase,'done');assert.equal(s.target,f.target);
 assert.equal(shell(f.repo,'rev-parse','HEAD'),shell(f.repo,'ls-remote','origin',`refs/heads/${s.branch}`).split(/\s/)[0]);assert.equal(shell(f.repo,'status','--porcelain'),'');
 assert.equal(shell(f.repo,'config','rerere.autoupdate'),'false');f.good('resume');assert.equal(f.counts().build,1);
});
test('staging identical validated content and Terminal finish reuse receipt',t=>{
 const f=fixture(t);f.good('start');f.good('validate');const before=f.counts();shell(f.repo,'add','-A');f.good('validate');assert.deepEqual(f.counts(),before);f.good('finish');assert.deepEqual(f.counts(),before);
});
test('source changes invalidate receipt; finish never launches validation',t=>{
 const f=fixture(t);f.good('start');f.good('validate');f.write('source.txt','edited\n');const before=f.counts();assert.notEqual(f.run('finish').status,0);assert.deepEqual(f.counts(),before);f.good('validate');assert.equal(f.counts().build,2);f.good('finish');
});
test('lockfile and installed runtime changes invalidate evidence',t=>{
 const f=fixture(t);f.good('start');f.good('validate');f.write('package-lock.json','{"lockfileVersion":3,"packages":{},"changed":true}');assert.notEqual(f.run('finish').status,0);f.good('validate');
 f.write('node_modules/manifold-3d/manifold.wasm','changed binary');assert.notEqual(f.run('finish').status,0);
});
test('failed validation blocks finalization and unchanged resume does not rerun full suite',t=>{
 const f=fixture(t);f.good('start');f.write('source.txt','assertion\n');assert.notEqual(f.run('validate').status,0);const before=f.counts();assert.notEqual(f.run('resume').status,0);assert.notEqual(f.run('finish').status,0);assert.deepEqual(f.counts(),before);
});
test('incomplete reports cannot become passing receipts',t=>{
 const f=fixture(t);f.good('start');f.write('source.txt','incomplete\n');assert.notEqual(f.run('validate').status,0);assert.notEqual(f.run('finish').status,0);
});
test('completed timeout failure is retried alone with one worker',t=>{
 const f=fixture(t);f.good('start');f.write('source.txt','timeout\n');f.good('validate');f.good('finish');const s=JSON.parse(readFileSync(join(f.repo,'.upstream-sync/summary.json')));assert.equal(s.timeouts,2);assert.equal(s.fullValidationExecutions,1);
});
test('interrupted stage resumes without repeating completed typecheck',t=>{
 const f=fixture(t);f.good('start');f.good('validate');const path=join(f.repo,'.upstream-sync/receipt.json');const receipt=JSON.parse(readFileSync(path));receipt.stages.tests.status='running';writeFileSync(path,JSON.stringify(receipt));f.good('resume');assert.equal(f.counts().typecheck,1);assert.equal(f.counts().tests,3);assert.equal(f.counts().build,1);
});
test('changed build artifact invalidates only build; generated output does not invalidate itself',t=>{
 const f=fixture(t);f.good('start');f.good('validate');f.write('out/result','tampered');assert.notEqual(f.run('finish').status,0);f.good('validate');assert.deepEqual(f.counts(),{typecheck:1,tests:2,build:2});f.good('finish');
});
test('protected changes require review and exact content acceptance',t=>{
 const f=fixture(t);f.good('start');f.write('custom.txt','intentional change\n');assert.notEqual(f.run('validate').status,0);f.good('accept','custom.txt','Reviewed deliberate integration');f.good('validate');f.write('custom.txt','different unreviewed content\n');assert.notEqual(f.run('finish').status,0);
});
test('novel conflict escalates, resolved merge resumes without fetching a newer target',t=>{
 const f=fixture(t);shell(f.repo,'switch','incoming');f.write('source.txt','upstream\n');shell(f.repo,'add','.');shell(f.repo,'commit','-m','conflicting upstream');const pin=shell(f.repo,'rev-parse','HEAD');shell(f.repo,'push','upstream','HEAD:main');shell(f.repo,'switch','main');f.write('source.txt','local\n');shell(f.repo,'add','.');shell(f.repo,'commit','-m','conflicting fork');assert.notEqual(f.run('run').status,0);
 const s=JSON.parse(readFileSync(join(f.repo,'.upstream-sync/state.json')));assert.equal(s.target,pin);assert.equal(s.metrics.conflictsRequiringIntervention,1);f.write('source.txt','reviewed combined answer\n');f.good('resume');assert.equal(shell(f.repo,'rev-parse','HEAD^2'),pin);assert.ok(existsSync(join(f.repo,'.upstream-sync/rerere')));
});
test('push interruption resumes without another application validation',t=>{
 const f=fixture(t);f.good('start');f.good('validate');const hook=join(f.origin,'hooks/pre-receive');writeFileSync(hook,'#!/bin/sh\nexit 1\n',{mode:0o755});assert.notEqual(f.run('finish').status,0);const before=f.counts();rmSync(hook);f.good('resume');assert.deepEqual(f.counts(),before);
});
