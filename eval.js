// Target-topic retrieval probes. Each line is one synthetic document.
// + means relevant, - means distractor. These are development probes only.
const fs=require('fs')
const corpus=fs.readFileSync(process.argv[2]||'probes.txt','utf8').trim().split('\n').map(line=>line.split('|'))
const results={}
for(const name of ['baseline','engine']){
 const {audit}=require('./'+name)
 let tp=0,fp=0,fn=0,tn=0
 const errors=[]
 for(const [id,label,text] of corpus){
  const r=audit([text]).find(row=>row.id===id)
  const found=r.evidence.length>0
  if(label==='+')found?tp++:fn++
  else found?fp++:tn++
  if(found!==(label==='+'))errors.push({id,text,error:found?'false positive':'miss'})
 }
 results[name]={tp,fp,fn,tn,precision:tp/(tp+fp),recall:tp/(tp+fn),errors}
}
console.log(JSON.stringify(results,null,2))
