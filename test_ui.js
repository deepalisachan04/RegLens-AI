const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
function element(){return {children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]},value:''}}
const nodes={}
const document={getElementById:id=>nodes[id]??=element(),createElement:element}
document.getElementById('scope').value='nbfc'
document.getElementById('doc').value=fs.readFileSync('RegLens-v0.8.html','utf8').split('const example=`')[1].split('`')[0]
const script=fs.readFileSync('RegLens-v0.8.html','utf8').split('<script>')[1].split('</script>')[0]
vm.runInNewContext(script,{document,location:{protocol:'file:'}})
assert.equal(nodes.results.children.length,12)
console.log(nodes.stats.children.map(n=>[n.children[1],n.children[0].textContent]))
nodes.doc.oninput()
assert(nodes.save.disabled)
assert.equal(nodes.results.children.length,0)
nodes.sample.onclick()
assert.equal(nodes.results.children.length,12)
nodes.scope.value='notice'
nodes.sample.onclick()
assert.equal(nodes.results.children.length,5)
assert(nodes.note.textContent.includes('Readiness'))
nodes.scope.value='other'
nodes.scope.onchange()
nodes.run.onclick()
assert.equal(nodes.results.children.length,0)
assert(nodes.note.textContent.includes('Out of scope'))
