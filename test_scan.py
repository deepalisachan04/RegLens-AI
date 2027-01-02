"""Create a PDF with one digital page and one image-only page."""
from io import BytesIO
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import ImageReader
from fastapi.testclient import TestClient
from server import app
import subprocess
from unittest.mock import patch

def make_scan():
    original=BytesIO()
    c=Canvas(original,pagesize=(570,160))
    c.setFont("Helvetica",21)
    c.drawString(25,90,"You can withdraw consent in Settings.")
    c.save()
    image=subprocess.run(['pdftoppm','-png','-singlefile','-'],input=original.getvalue(),
                         capture_output=True,check=True).stdout
    buf=BytesIO()
    c=Canvas(buf,pagesize=(570,160))
    c.drawString(30,80,"We store data only in India.")
    c.showPage()
    c.drawImage(ImageReader(BytesIO(image)),0,0,width=570,height=160)
    c.save()
    return buf.getvalue()

if __name__=='__main__':
    sample=make_scan()
    with TestClient(app,base_url='http://localhost') as client:
        def post():
            return client.post('/extract',headers={'Origin':'http://localhost','Content-Type':'application/pdf'},content=sample)
        data=post().json()
        print(data)
        assert data['ocrPages']==[2] and 'withdraw consent' in data['pages'][1]
        assert 'India' in data['pages'][0]
        with patch('server.read_scan',side_effect=FileNotFoundError):
            assert post().status_code==503
