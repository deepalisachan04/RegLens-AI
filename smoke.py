import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,executable_path=os.getenv('CHROME_BIN'))
    page=b.new_page()
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(Path('RegLens-v0.5.html').resolve().as_uri())
    assert page.locator('details').count()==12,errors
    print(page.locator('#stats').inner_text())
    page.locator('details').first.locator('summary').click()
    assert 'explicit consent' in page.locator('blockquote').first.inner_text()
    for scheme in ('light','dark'):
        page.emulate_media(color_scheme=scheme)
        for selector in ('#doc','#scope','.disposition','blockquote'):
            colors=page.locator(selector).first.evaluate('e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor,getComputedStyle(e).webkitTextFillColor]')
            assert colors[0]==colors[2]=='rgb(16, 24, 40)',colors
            if selector!='blockquote': assert colors[1]=='rgb(255, 255, 255)',colors
    page.select_option('#verify-C01','Evidence relevant')
    assert '1 of 12' in page.inner_text('#progress')
    with page.expect_download() as info:
        page.click('#save')
    exported=json.loads(info.value.path().read_text())['rows']
    assert len(exported)==12 and exported[0]['humanDecision']=='Evidence relevant'
    page.get_by_text('Locate in source ↗').first.click()
    assert 'explicit consent' in page.eval_on_selector('#doc','d=>d.value.substring(d.selectionStart,d.selectionEnd)')
    page.select_option('#scope','notice')
    assert page.locator('details').count()==5
    assert '0 of 5' in page.inner_text('#progress')
    page.locator('#stats button').first.click()
    assert page.locator('details').count()==int(page.locator('#stats b').first.inner_text())
    page.set_viewport_size({'width':375,'height':812})
    assert page.evaluate("document.documentElement.scrollWidth<=375")
    page.select_option('#scope','nbfc')
    page.fill('#doc','You can withdraw consent. You cannot withdraw consent.')
    page.click('#run')
    assert page.locator('details.conflict[open] blockquote').count()==2
    assert page.evaluate("document.documentElement.scrollWidth<=375")
    page.set_viewport_size({'width':1280,'height':900})
    page.fill('#doc','<img src=x onerror=alert(1)> You cannot withdraw consent.')
    assert page.is_disabled('#save')
    page.click('#run')
    assert page.locator('img').count()==0
    page.select_option('#scope','other')
    page.click('#run')
    assert 'Out of scope' in page.inner_text('#note')
    page.set_content('<p>We store data only in India.</p><p style="break-before:page">You can withdraw consent.</p>')
    data=page.pdf()
    page.goto('http://127.0.0.1:8133/')
    page.set_input_files('#file',dict(name='test.pdf',mimeType='application/pdf',buffer=data))
    page.wait_for_function("document.querySelector('#name').textContent==='test.pdf'",timeout=4000)
    assert page.evaluate('report.rows[3].evidence[0].page')==2
    page.click('#review')
    page.wait_for_function("document.querySelector('#status').textContent.includes('REGLENS_LOCAL_MODEL')")
    page.click('#sample')
    page.evaluate("window.print=()=>{}")
    page.click('#print')
    from pypdf import PdfReader
    from io import BytesIO
    printed=' '.join(p.extract_text() for p in PdfReader(BytesIO(page.pdf(format='A4'))).pages)
    assert 'Server location' in printed and 'Consent before collection' in printed
    assert not errors,errors
    print('Browser workflow passed')
    b.close()
