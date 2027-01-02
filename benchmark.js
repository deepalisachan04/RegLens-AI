const fs=require('node:fs'),assert=require('node:assert/strict')
const docs=JSON.parse(fs.readFileSync(process.argv[2]||'documents.json','utf8'))
const result={}
for(const name of ['previous','v05','v06','engine']){
 const run=require('./'+name).audit
 const sets={}
 for(const {id,scope,labels,pages} of docs){
   const rows=run(pages,scope)
   for(const key of labels)assert(rows.some(r=>r.id===key))
   for(const bucket of ['all',scope]){
    const m=sets[bucket]??={tp:0,fp:0,tn:0,fn:0,quotes:0,errors:[]}
    for(const row of rows){
      const found=!!row.evidence.length,expected=labels.includes(row.id)
      const cell=found?expected?'tp':'fp':expected?'fn':'tn'
      m[cell]++
      if(cell[0]==='f')m.errors.push([id,row.id,cell])
      for(const e of row.evidence){
        assert.equal(pages[e.page-1].slice(e.offset,e.offset+e.quote.length),e.quote)
        m.quotes++
      }
    }
   }
 }
 for(const r of Object.values(sets)){
   r.precision=r.tp/(r.tp+r.fp)
   r.recall=r.tp/(r.tp+r.fn)
   r.f1=2*r.tp/(2*r.tp+r.fp+r.fn)
 }
 result[name]=sets
}
console.log(JSON.stringify(result,null,2))
