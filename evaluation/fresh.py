"""Build fresh synthetic cases separately, then export an unlabelled review sheet."""
import csv, json, subprocess
from pathlib import Path
root = Path('evaluation')
docs = json.loads((root/'expanded.json').read_text())
fresh = []
for n, line in enumerate((root/'fresh.txt').read_text(encoding='utf8').splitlines(), 1):
    scope, labels, text = line.split('|')
    fresh.append(dict(id=f'H{n:02}', scope=scope, labels=labels.split(',') if labels else [], pages=[text]))
all_docs = docs + fresh
assert len(fresh) == 64 and len({d['id'] for d in all_docs}) == 104
assert len({' '.join(d['pages']).lower() for d in all_docs}) == len(all_docs)
for name, cases in [('fresh',fresh),('combined',all_docs)]:
    (root/(name+'.json')).write_text(json.dumps(cases,indent=2)+'\n')
topics=json.loads(subprocess.check_output(['node','-e',"const {rules,notice}=require('./engine'); console.log(JSON.stringify({nbfc:rules,notice}))"]))
with (root/'review104.csv').open('w',encoding='utf8',newline='') as f:
    w=csv.writer(f)
    w.writerow(['document','scope','text','check','topic','present_1_absent_0','evidence_or_reason'])
    for d in all_docs:
        for code,_,title,*_ in topics[d['scope']]:
            w.writerow([d['id'],d['scope'],' '.join(d['pages']),code,title,'',''])
