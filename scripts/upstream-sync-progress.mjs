/** Vitest 5 incremental evidence, alongside the final JSON reporter. */
import {appendFileSync} from 'node:fs';
export default class SyncProgress {
 passed=0;failed=0;started=Date.now();
 onTestCaseResult(test){const state=test.result().state;if(state==='passed')this.passed++;else if(state==='failed')this.failed++;
  if(process.env.UPSTREAM_SYNC_PROGRESS_FILE)appendFileSync(process.env.UPSTREAM_SYNC_PROGRESS_FILE,JSON.stringify({at:new Date().toISOString(),file:test.module.moduleId,test:test.fullName,state,passed:this.passed,failed:this.failed,elapsedSeconds:Math.round((Date.now()-this.started)/1000)})+'\n');
 }
 onTestModuleEnd(module){console.log(`[sync tests] ${this.passed} passed, ${this.failed} failed · ${Math.round((Date.now()-this.started)/1000)}s · ${module.moduleId}`);}
}
