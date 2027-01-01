from review import review
evidence={'quote':'You may withdraw consent.','page':2}
row=dict(id='C04',status='Review',title='Withdrawal',action='Verify',ref='13(2)',evidence=[evidence])
doc=dict(scope='nbfc',version='test',source='test',rows=[row])
def result(reply):
    return review(doc,'fixture',lambda m,p:reply)['suggestions'][0]
reply=dict(index=0,decision='support',reason='Direct language',quote='fabricated')
assert result(reply)['evidence']==evidence
for v in [-1,1,False,None,'0']:
    assert result(dict(reply,index=v))['decision']=='uncertain'
assert result(dict(reply,decision='compliant'))['decision']=='uncertain'
row['evidence']=[]
assert result(reply)['decision']=='no evidence'
print('Model adapter fixtures passed')
row['evidence']=[evidence,dict(quote='You cannot withdraw consent.',page=4)]
def simulate(second):
    calls=[]
    def fake(model,prompt):
        calls.append(prompt['role'])
        assert 'decision' not in prompt
        return reply if prompt['role']=='reviewer' else second
    candidate=review(doc,'fixture',fake)['suggestions'][0]
    assert calls==['reviewer','verifier']
    return candidate
assert simulate(reply)['decision']=='support'
for other in [dict(reply,index=1),dict(reply,decision='conflict'),dict(reply,index=10),{}]:
    r=simulate(other)
    assert r['decision']=='uncertain' and 'evidence' not in r
row['conflict']=True
assert simulate(reply)['decision']=='uncertain'
print('Reviewer and verifier checks passed')
