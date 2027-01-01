"""Prepare the expanded benchmark and an unlabelled second-review form."""
import csv, json
from pathlib import Path
from subprocess import check_output

original=json.loads(Path('documents.json').read_text())
extra=[]
for i,line in enumerate(Path('evaluation/extra.txt').read_text().splitlines(),1):
    scope,labels,text=line.split('|')
    extra.append(dict(id=f'X{i:02}',scope=scope,labels=labels.split(',') if labels else [],pages=[text]))
docs=original+extra
Path('evaluation/expanded.json').write_text(json.dumps(docs,indent=2))
topics=json.loads(check_output(['node','-e',"const {rules,notice}=require('./engine'); console.log(JSON.stringify({nbfc:rules,notice}))"]))
with open('evaluation/blind.csv','w',encoding='utf8',newline='') as f:
    w=csv.writer(f)
    w.writerow(['document','text','check','topic','present_1_absent_0','evidence_or_reason'])
    for doc in docs:
        for code,_,title,*rest in topics[doc['scope']]:
            w.writerow([doc['id'],' '.join(doc['pages']),code,title,'',''])
