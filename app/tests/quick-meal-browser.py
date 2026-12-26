"""Home: direct meal picker, explicit meal, cancellation and same diary save."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':390,'height':844})
 page.goto('http://127.0.0.1:4175/',wait_until='networkidle')
 page.get_by_role('button',name='Registrar refeição',exact=True).click()
 assert page.get_by_role('heading',name='Registrar refeição').is_visible()
 assert page.get_by_role('tab',name='Alimentos').get_attribute('aria-selected')=='true'
 page.get_by_role('searchbox').fill('banana prata')
 page.locator('[data-action=choose][data-value=a182]').click()
 page.get_by_role('button',name='Adicionar 1 item(ns) à refeição').click()
 assert page.locator('[name=meal]').input_value()==''
 assert page.get_by_role('switch',name='Consumido').is_checked()
 assert page.locator('[name=date]').is_enabled()
 page.get_by_role('button',name='Salvar na Dieta').click()
 assert page.get_by_role('heading',name='Adicionar à refeição').is_visible()
 page.locator('[name=meal]').select_option('2')
 page.locator('[name=qty-a182]').fill('100')
 page.get_by_role('button',name='Salvar na Dieta').click()
 assert page.get_by_role('heading',name='Almoço').is_visible()
 assert 'Banana' in page.locator('main').inner_text()
 state=page.evaluate("JSON.parse(localStorage.getItem('myfitpenpal:v1'))")
 assert len(state['consumed'])==1 and state['consumed'][0]['meal']==2 and not state['planned']
 page.locator('nav [data-value=home]').click()
 page.get_by_role('button',name='Registrar refeição',exact=True).click()
 page.locator('main').get_by_role('button',name='Home',exact=True).click()
 assert page.get_by_role('heading',name='Minha rotina').is_visible()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 browser.close()
