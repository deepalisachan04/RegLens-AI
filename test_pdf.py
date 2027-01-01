from reportlab.pdfgen.canvas import Canvas
from io import BytesIO
from server import app
from fastapi.testclient import TestClient
buf=BytesIO()
c=Canvas(buf)
for s in ['We store data only in India.', 'You can withdraw consent.']:
    c.drawString(72,720,s)
    c.showPage()
c.save()
client=TestClient(app,base_url='http://127.0.0.1:8133')
headers={'origin':'http://127.0.0.1:8133','content-type':'application/pdf'}
def post(data):
    return client.post('/extract',headers=headers,content=data)
assert client.get('/').status_code==200
assert post(buf.getvalue()).json()['pages'][1].strip()=='You can withdraw consent.'
assert post(b'invalid').status_code==422
assert post(b'0'*3000001).status_code==413
headers['origin']='https://example.org'
assert post(buf.getvalue()).status_code==403
print('PDF checks passed')
import os
from unittest.mock import patch
data={'scope':'nbfc','pages':['You can withdraw consent.','You cannot withdraw consent.']}
assert client.post('/v1/audits',json=data).json()['rows'][3]['conflict']
assert client.post('/v1/audits',json={'pages':[' '],'scope':'notice'}).status_code==422
assert client.post('/v1/audits',json=data,headers={'origin':'https://example.org'}).status_code==403
with patch.dict(os.environ,REGLENS_LOCAL_MODEL=''):
    assert client.post('/v1/review',json=data).status_code==503
with patch.dict(os.environ,REGLENS_LOCAL_MODEL='test'),patch('server.review',return_value={'suggestions':[]}) as mock:
    assert client.post('/v1/review',json=data).json()=={'suggestions':[]}
    assert mock.call_args.args[0]['rows'][3]['conflict']
print('Audit API and stubbed review API passed')
