/** Reuse completed assertions only after literal-only expected-value corrections. */
import ts from 'typescript';
export function expectationSkeleton(text){
 const file=ts.createSourceFile('test.ts',text,ts.ScriptTarget.Latest,true),ranges=[];
 if(file.parseDiagnostics.length)throw Error('Cannot reuse a syntactically invalid test.');
 const visit=node=>{
  if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&['toBe','toEqual','toStrictEqual','toMatchObject'].includes(node.expression.name.text)){
   // Only literal values in matcher arguments; fixtures, actual values, test names and executable code stay exact.
   const literal=n=>{if(ts.isStringLiteral(n)||ts.isNumericLiteral(n)){ranges.push([n.getStart(file),n.end,ts.SyntaxKind[n.kind]]);return;}ts.forEachChild(n,literal);};
   node.arguments.forEach(literal);
  }else ts.forEachChild(node,visit);
 };visit(file);
 let result=text;for(const [start,end,kind]of ranges.sort((a,b)=>b[0]-a[0]))result=result.slice(0,start)+`<${kind}>`+result.slice(end);return result;
}
export function assertExpectationOnly(oldText,newText){if(oldText===newText||expectationSkeleton(oldText)!==expectationSkeleton(newText))throw Error('Recovery permits only literal expected-value edits, not test logic, names, fixtures or production changes.');}
export function assertRecoveryInputs(before,after,files,toolingFiles){
 const allowed=new Set([...files,...toolingFiles]);
 const changed=[...new Set([...Object.keys(before.source),...Object.keys(after.source)])].filter(p=>before.source[p]!==after.source[p]);
 if(changed.some(p=>!allowed.has(p)))throw Error('Unrelated inputs changed: '+changed.filter(p=>!allowed.has(p)).join(', '));
 if(JSON.stringify(before.environment)!==JSON.stringify(after.environment))throw Error('Dependency/runtime/environment baseline changed; results cannot be reused.');
 const context=x=>{const {tooling,...rest}=x.context;return rest;};
 if(JSON.stringify(context(before))!==JSON.stringify(context(after)))throw Error('Checkpoint, target or Git context changed.');
 return changed;
}
export function verifyFilteredRetry(original,retry){
 const all=original.testResults.flatMap(s=>s.assertionResults.map(a=>({...a,file:s.name}))),failed=all.filter(a=>a.status==='failed');
 if(!failed.length||all.some(a=>!['passed','failed'].includes(a.status))||original.numTotalTests!==all.length||original.numRuntimeErrorTestSuites>0||original.testResults.some(s=>s.message))throw Error('Original report is incomplete.');
 const id=a=>a.file+'\0'+a.fullName,needed=new Set(failed.map(id));if(needed.size!==failed.length)throw Error('Ambiguous failed test names.');
 const actual=retry.testResults.flatMap(s=>(s.assertionResults??[]).map(a=>({...a,file:s.name}))),executed=actual.filter(a=>a.status!=='pending'&&a.status!=='skipped');
 if(!retry.success||retry.numRuntimeErrorTestSuites>0||retry.testResults.some(s=>s.message)||executed.length!==failed.length||executed.some(a=>a.status!=='passed'||!needed.has(id(a)))||failed.some(a=>!executed.some(b=>id(a)===id(b))))throw Error('Filtered retry failed, omitted failures or ran unexpected tests.');
 return {passed:all.length,reused:all.length-failed.length,retried:failed.length,coveredFiles:[...new Set(all.map(a=>a.file))]};
}
