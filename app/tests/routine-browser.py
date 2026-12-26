"""Browser tests of migration, linked schedule, skip/restore and separate histories."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,reduced_motion='reduce')
 page=ctx.new_page();errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('dialog',lambda d:d.accept())
 page.goto('http://127.0.0.1:4175/',wait_until='networkidle')
 page.evaluate("""()=>{const d=new Date();const date=x=>new Date(x.getTime()-x.getTimezoneOffset()*60000).toISOString().slice(0,10);d.setDate(d.getDate()-1);const yesterday=date(d);d.setDate(d.getDate()+2);const tomorrow=date(d);localStorage.setItem('myfitpenpal:v1',JSON.stringify({dose:[],reminders:[{type:'Aplicação',date:yesterday,time:'08:00'},{type:'Consulta',date:tomorrow,time:'14:00'}],applicationSchedules:[{id:'schedule-test',name:'Medicamento fictício',date:yesterday,time:'10:00',intervalDays:7},{id:'future-test',name:'Programação futura',date:tomorrow,time:'10:00',intervalDays:0}]}))}""")
 page.reload(wait_until='networkidle')
 assert 'Aplicação pendente' in page.locator('.hero-dose').inner_text()
 page.get_by_role('button',name='Aplicações',exact=True).click()
 legacy=page.locator('.routine-schedule').filter(has_text='nome não informado')
 legacy.get_by_role('button',name='Não realizada',exact=True).click()
 assert 'Programação concluída' in legacy.inner_text()
 assert 'Não realizada' in page.locator('.routine-row').filter(has_text='nome não informado').inner_text()
 page.locator('.routine-row').filter(has_text='nome não informado').get_by_role('button',name='Excluir registro').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert 'Pendente' in legacy.inner_text()
 known=page.locator('.routine-schedule').filter(has_text='Medicamento fictício')
 future=page.locator('.routine-schedule').filter(has_text='Programação futura')
 assert future.get_by_role('button',name='Registrar realização').count()==0
 known.get_by_role('button',name='Registrar realização').click()
 assert page.locator('[name=name]').get_attribute('readonly') is not None
 page.locator('[name=site]').fill('Local informado')
 page.locator('[name=note]').fill('Registro de teste')
 page.wait_for_timeout(450)
 page.screenshot(path='mfp-applications-form.png')
 page.get_by_role('button',name='Registrar aplicação',exact=True).click()
 assert 'Aplicada' in page.locator('.routine-row').filter(has_text='Medicamento fictício').inner_text()
 assert 'Programada' in known.inner_text()
 state=page.evaluate("JSON.parse(localStorage.getItem('myfitpenpal:v1'))")
 assert state['dose'][0]['scheduleRef']['scheduleId']=='schedule-test'
 assert len(state['reminders'])==1 and state['reminders'][0]['name']=='Consulta'
 page.get_by_role('button',name='Editar aplicação').click()
 assert page.locator('[name=name]').get_attribute('readonly') is not None
 page.get_by_role('button',name='Aplicações',exact=True).click()
 page.get_by_role('button',name='Excluir registro').click()
 page.get_by_role('button',name='Cancelar',exact=True).click()
 assert page.locator('.routine-row').count()==1
 page.get_by_role('button',name='Excluir registro').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert 'Pendente' in known.inner_text()
 page.locator('nav [data-value=home]').click()
 page.locator('.bento-tile[data-value=reminders]').click()
 assert 'Consulta' in page.locator('main').inner_text()
 assert 'Medicamento fictício' not in page.locator('main').inner_text()
 assert not errors,errors
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 print('migration, scheduled skip/reopen, linked realization, future protection, delete cancellation and isolation ok')
 browser.close()
