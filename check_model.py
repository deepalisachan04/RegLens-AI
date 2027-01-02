"""Run real local inference on synthetic phrases. Pass the GGUF path as argument."""
import sys, json, subprocess
from review import review
from local_model import generate
from pathlib import Path
for text in ['You can withdraw consent in Settings.',
             'You can withdraw consent. You cannot withdraw consent.',
             'We retain your records for seven years.']:
    raw = subprocess.check_output(['node','audit.js'],input=json.dumps({'pages':[text],'scope':'nbfc'}).encode())
    report=json.loads(raw)
    calls=[]
    def ask(path,prompt):
        reply=generate(path,prompt)
        calls.append(reply)
        return reply
    answer=review(report,sys.argv[1],ask)
    print(json.dumps({'text':text,'model':Path(sys.argv[1]).name,'calls':calls,
        'result':[(r['id'],r['decision']) for r in answer['suggestions'] if r['decision']!='no evidence']}),flush=True)
