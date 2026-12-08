import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assertExpectationOnly,assertRecoveryInputs,verifyFilteredRetry} from '../../scripts/upstream-sync-recovery.mjs';
import Progress from '../../scripts/upstream-sync-progress.mjs';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
test('only expected literal changes qualify; fixtures, names, actual values and logic cannot change',()=>{
 const old="it('same',()=>{const x=.15;expect(x).toMatchObject({gap:.16});});";
 assert.doesNotThrow(()=>assertExpectationOnly(old,old.replace('gap:.16','gap:.15')));
 for(const replacement of [old.replace('const x=.15','const x=.16'),old.replace("'same'","'different'"),old.replace('expect(x)','expect(.15)'),old.replace('toMatchObject','toEqual')])assert.throws(()=>assertExpectationOnly(old,replacement));
});
test('production or runtime changes reject previous results',()=>{
 const a={source:{'a.ts':'1','test.ts':'old'},environment:{runtime:'old'},context:{target:'pinned',tooling:'before'}};
 const b={...a,source:{...a.source,'test.ts':'new'},context:{...a.context,tooling:'after'}};
 assert.deepEqual(assertRecoveryInputs(a,b,['test.ts'],[]),['test.ts']);
 assert.throws(()=>assertRecoveryInputs(a,{...b,source:{...b.source,'a.ts':'2'}},['test.ts'],[]));
 assert.throws(()=>assertRecoveryInputs(a,{...b,environment:{runtime:'new'}},['test.ts'],[]));
});
const report=(states,success)=>({success,numTotalTests:states.length,numRuntimeErrorTestSuites:0,testResults:[{name:'/test.ts',status:success?'passed':'failed',assertionResults:states.map((status,i)=>({fullName:'case '+i,status}))}]});
test('retains passes and requires every failed name to pass in the filtered retry',()=>{
 assert.deepEqual(verifyFilteredRetry(report(['passed','failed'],false),report(['pending','passed'],true)),{passed:2,reused:1,retried:1,coveredFiles:['/test.ts']});
 for(const retry of [report(['pending','failed'],false),report(['pending','pending'],true),report(['passed','passed'],true)])assert.throws(()=>verifyFilteredRetry(report(['passed','failed'],false),retry));
 assert.throws(()=>verifyFilteredRetry(report(['pending','failed'],false),report(['pending','passed'],true)));
});
test('writes incremental completed counts without waiting for final JSON',()=>{
 const dir=mkdtempSync(join(tmpdir(),'sync-progress-')),file=join(dir,'progress.jsonl'),old=process.env.UPSTREAM_SYNC_PROGRESS_FILE;process.env.UPSTREAM_SYNC_PROGRESS_FILE=file;
 try{const p=new Progress();p.onTestCaseResult({module:{moduleId:'/one.test.ts'},fullName:'case',result:()=>({state:'passed'})});const event=JSON.parse(readFileSync(file,'utf8'));assert.equal(event.passed,1);assert.equal(event.failed,0);assert.equal(event.test,'case');}finally{if(old===undefined)delete process.env.UPSTREAM_SYNC_PROGRESS_FILE;else process.env.UPSTREAM_SYNC_PROGRESS_FILE=old;rmSync(dir,{recursive:true,force:true});}
});
