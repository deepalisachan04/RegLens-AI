// Stateless audit interface for local integrations
const {audit}=require('./engine')
const {pages,scope}=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
const rows=audit(pages,scope)
process.stdout.write(JSON.stringify({version:'0.5',source:rows[0].source,scope,rows,
 warning:'Screening aid only. Human review required. No legal advice.'}))
