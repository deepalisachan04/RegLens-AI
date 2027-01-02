from playwright.sync_api import sync_playwright
import os
from test_scan import make_scan
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page(viewport={'width':1440,'height':1020})
 page.set_default_timeout(5500)
 errors=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:8133/')
 def snap(i):
  page.mouse.move(5,5)
  if os.getenv('CAPTURE'): page.screenshot(path='shot%02d.png'%i)
 snap(0)
 page.click('#pin')
 page.fill('#doc',page.locator('#doc').input_value().replace('five years','two years')+'\nYou cannot withdraw consent.')
 page.click('#run')
 print(page.evaluate('report.comparison.changes.map(r=>r.title)'));assert page.evaluate('report.comparison.changes.length')>=2
 assert page.evaluate("report.rows[3].conflict")
 snap(1)
 page.locator('#diff summary').filter(has_text='Retention period').click()
 snap(2)
 page.locator('#diff summary').filter(has_text='Retention period').click()
 page.locator('#diff summary').first.click()
 snap(3)
 page.click('#drop')
 page.locator('#stats button').nth(2).click()
 page.locator('details.conflict button').first.click()
 assert page.evaluate("document.querySelector('#doc').value.substring(document.querySelector('#doc').selectionStart,document.querySelector('#doc').selectionEnd)")=='You cannot withdraw consent.'
 snap(4)
 page.select_option('#verify-C04','Needs follow-up')
 snap(5)
 page.click('#pin')
 page.fill('#doc','We store all data only on servers in India.')
 page.click('#run')
 with page.expect_download() as ev: page.click('#save')
 assert len(json.loads(ev.value.path().read_text())['comparison']['changes'])>=2
 page.select_option('#scope','notice')
 page.click('#run')
 assert 'same review type' in page.inner_text('#diff')
 page.click('#drop')
 page.select_option('#scope','nbfc')
 page.set_input_files('#file',dict(name='Scanned notice.pdf',mimeType='application/pdf',buffer=make_scan()))
 page.wait_for_function("document.querySelector('#status').textContent.includes('OCR on pages')",timeout=15000)
 assert page.evaluate('report.rows[3].evidence[0].page')==2
 page.locator('#results summary').nth(3).click()
 snap(6)
 page.select_option('#scope','notice')
 page.click('#sample')
 page.locator('#results summary').first.click()
 snap(7)
 page.set_viewport_size({'width':375,'height':812})
 page.click('#pin')
 page.fill('#doc','You supply your name.')
 page.click('#run')
 page.locator('#diff summary').first.click()
 assert page.evaluate('document.documentElement.scrollWidth<=375')
 assert not errors,errors
 print('Comparison, JSON, scope, highlight, OCR and mobile passed')
 b.close()
