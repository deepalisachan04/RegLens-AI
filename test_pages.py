import os
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
server=ThreadingHTTPServer(('127.0.0.1',8144),partial(SimpleHTTPRequestHandler,directory='docs'))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
    page=b.new_page()
    requests=[]
    page.on('request',lambda req:requests.append((req.method,req.url)))
    page.set_content('<p>We collect data.</p><p style="break-before:page">You can withdraw consent.</p>')
    sample=page.pdf()
    page.goto('http://127.0.0.1:8144/')
    print('Native model',page.evaluate("async()=>globalThis.LanguageModel?await LanguageModel.availability():'not installed'"))
    page.set_input_files('#file',dict(name='sample.pdf',mimeType='application/pdf',buffer=sample))
    page.wait_for_function("document.querySelector('#name').textContent==='sample.pdf'||document.querySelector('#status').textContent.includes('Error')",timeout=8000)
    assert page.evaluate('report.rows[3].evidence[0].page')==2
    assert all(m=='GET' and u.startswith('http://127.0.0.1:8144/') for m,u in requests),requests
    page.click('#sample')
    page.locator('details').first.locator('summary').click()
    if os.getenv('PREVIEW'):page.screenshot(path='/tmp/reglens5.png',full_page=True)
    page.evaluate("""()=>{window.LanguageModel={create:async()=>({prompt:async()=>JSON.stringify({index:0,decision:'support',reason:'Mock response'}),destroy(){}})}}""")
    assert page.evaluate("async()=> (await deviceReview(report,()=>true,LanguageModel)).suggestions[0].decision")=='support'
    b.close()
server.shutdown()
print('Static PDF and simulated device review passed')
