from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for width in [1280,375]:
  p=b.new_page(viewport={'width':width,'height':820})
  p.set_default_timeout(2500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{server.server_port}/')
  p.wait_for_selector('nav button')
  def go(tab):p.locator(f'aside [data-tab="{tab}"]').click()
  for role in ('mage','shadow'):
   p.select_option('#role',role)
   for x in p.locator('nav button').all():
    x.click()
    assert p.locator('#view').inner_text().strip()
    assert 'undefined' not in p.inner_text('#view')
    if p.locator('#all').count():
     p.click('#all')
     assert 'undefined' not in p.inner_text('#view')
     p.click('#now')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(role,x.inner_text())
  go('練等')
  level=p.locator('#stats input').first
  level.fill('20')
  body=p.inner_text('#view')
  for term in ['20 級 · 第二章過渡','月之匕首','26 級','27 級','潛影突襲','未滿 30 精魂','第一滴血']: assert term in body,term
  assert '1 級海灘' not in body
  p.click('#all');assert '1 級海灘' in p.inner_text('#view')
  level.fill('26')
  p.locator('#stats input').nth(1).fill('60')
  assert '幽冥血契（60）' in p.inner_text('#view')
  go('裝備');level.fill('27');assert '武器｜紋刻小刀' in p.inner_text('#view')
  level.fill('15');p.keyboard.press('Tab')
  go('天賦');assert p.locator('progress').get_attribute('max')=='27'
  p.locator('input[type=checkbox]').first.check()
  go('輿圖');assert p.locator('input[type=checkbox]').count()==75
  assert p.locator('#role option').count()==2
  p.locator('input[type=checkbox]').first.check()
  p.select_option('#role','mage')
  assert p.locator('input[type=checkbox]').first.is_checked()
  p.select_option('#role','shadow')
  p.reload();go('天賦');assert p.locator('input[type=checkbox]').first.is_checked()
  assert p.locator('#stats input').first.input_value()=='15'
  go('職業特性');assert '弱點' in p.inner_text('#view')
  p.click('summary')
  with p.expect_download() as download:
   p.click('#save')
  backup=download.value.path()
  go('天賦');p.locator('input[type=checkbox]').first.uncheck()
  p.once('dialog',lambda dialog: dialog.accept())
  p.set_input_files('#upload',str(backup))
  p.wait_for_selector('.hero')
  go('天賦');assert p.locator('input[type=checkbox]').first.is_checked()
  go('武器比較');p.click('#example')
  assert '47.29' in p.inner_text('#result') and '27.12' in p.inner_text('#result')
  assert '優先換主手' in p.inner_text('#result')
  p.click('#swap');assert '優先換副手' in p.inner_text('#result')
  go('輿圖');go('武器比較');assert '優先換副手' in p.inner_text('#result')
  p.click('#clearNew');assert '替換差額' not in p.inner_text('#result')
  p.fill('#find','幻影曲刃');p.locator('.hit').first.click();p.fill('#il','82')
  assert '金框' in p.inner_text('#rows') and '紫底' in p.inner_text('#rows')
  p.fill('#find','冰牆');p.locator('.hit[data-who=mage]').first.click();assert p.input_value('#role')=='mage'
  p.fill('#find','億萬年的汙染')
  p.locator('.hit[data-tab=輿圖]').first.click()
  assert p.locator('tr.focus').count()
  assert not errors,errors
  print('OK',width)
 b.close()
server.shutdown()
