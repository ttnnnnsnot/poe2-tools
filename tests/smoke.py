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
   p.locator('#stats input').first.fill('20')
   for x in p.locator('nav button').all():
    x.click()
    body=p.inner_text('#view')
    assert body.strip()
    title=x.get_attribute('data-tab')
    expected={'shadow':{'養成目標':'副手匕首','職業特性':'月之匕首','練等':'第二章過渡','技能':'集中範圍','精魂':'未滿 30 精魂','實戰':'虛空匕首','昇華':'點亮「第一滴血」','天賦':'19 點升級點','章節大點':'下一個大點','裝備':'武器｜月之匕首','終局':'先用共用天賦','武器組':'先用共用天賦','排查':'20 級 · 優先檢查','篩選器':'暗影 V5','底材查詢':'458'},'mage':{'養成目標':'長杖','職業特性':'迸裂','技能':'14～21','實戰':'餘燼齊射','裝備':'高法傷','天賦':'原始力量','昇華':'拆射灌注'}}
    assert expected[role][title] in body,(role,title,body[:240])
    assert 'undefined' not in p.inner_text('#view')
    if p.locator('#all').count():
     p.click('#all')
     assert 'undefined' not in p.inner_text('#view')
     p.click('#now')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(role,x.inner_text())
  go('養成目標')
  assert p.input_value('#variant')=='1' and '%2C1' in p.get_attribute('#author','href')
  assert p.inner_text('#skillCount')=='0 / 4'
  p.locator('#info input').first.check()
  p.locator('#info input').nth(5).check()
  assert p.inner_text('#gearCount')=='1 / 10'
  p.fill('#pob','bad');p.click('#keep');assert '完整' in p.inner_text('#msg')
  import base64,zlib
  code=base64.urlsafe_b64encode(zlib.compress(b'<PathOfBuilding2><Build level="20"/></PathOfBuilding2>')).decode()
  p.fill('#pob',code);p.click('#keep')
  p.wait_for_selector('#msg:text-is("已儲存")')
  p.select_option('#variant','2');assert p.input_value('#pob')==''
  p.reload();go('養成目標');assert p.input_value('#pob')==code
  assert p.inner_text('#skillCount')=='1 / 4'
  p.select_option('#role','mage');go('養成目標')
  assert p.inner_text('#gearCount')=='0 / 9' and not p.input_value('#pob')
  p.select_option('#role','shadow')
  go('天賦')
  for j in range(5):p.locator('input[type=checkbox]').nth(j).check()
  assert '21–25 點 · 致盲打擊' in p.inner_text('#view')
  go('章節大點');assert '下一個大點是 致盲打擊' in p.inner_text('#view')
  go('天賦')
  for j in range(5):p.locator('input[type=checkbox]').nth(j).uncheck()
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
  go('養成目標');assert p.input_value('#pob')==code and p.inner_text('#gearCount')=='1 / 10'
  go('常用工具')
  assert p.locator('#view a').count()==5
  assert '台服市集' in p.inner_text('#view')
  assert p.locator('#stats').is_hidden()
  p.select_option('#role','mage')
  assert 'PoB 2' in p.inner_text('#view') and p.inner_text('h1')=='常用工具'
  p.select_option('#role','shadow')
  p.fill('#find','台服市集')
  assert p.locator('.hit').count()==1
  p.locator('.hit').click()
  assert p.inner_text('h1')=='常用工具'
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
