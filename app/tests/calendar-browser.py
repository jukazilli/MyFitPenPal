"""RD09: shared calendar UX, history, in-app notice center, form retention."""
from playwright.sync_api import sync_playwright
from datetime import datetime
import os
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,timezone_id='America/Sao_Paulo',reduced_motion='reduce')
 page=context.new_page();page.clock.install(time=datetime.fromisoformat('2026-12-26T12:00:00-03:00'))
 page.on('dialog',lambda d:d.accept());errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:4175/',wait_until='networkidle')
 state=lambda:page.evaluate("JSON.parse(localStorage.getItem('myfitpenpal:v1'))")
 home=lambda:page.locator('nav [data-value=home]').click()
 bell=lambda:page.locator('header [data-value=notifications]').click()
 assert page.locator('.hero-dose button').count()==1
 page.screenshot(path='mfp-rd09-home.png')
 page.locator('.hero-dose button').click()
 assert page.get_by_role('heading',name='Aplicações').is_visible()
 page.get_by_role('button',name='Nova aplicação').click()
 assert page.get_by_role('heading',name='Registrar aplicação').is_visible()
 page.get_by_role('button',name='Aplicações',exact=True).click()
 page.get_by_role('button',name='Programar',exact=True).click()
 page.locator('[name=name]').fill('Medicamento de teste')
 page.locator('[name=date]').fill('2027-01-16')
 page.locator('[name=time]').fill('08:00')
 page.locator('[name=frequency]').select_option('monthly')
 assert 'Todo dia 16' in page.locator('#routine-repeat-summary').inner_text()
 assert page.locator('[name=interval]').is_disabled()
 page.locator('[name=frequency]').select_option('custom')
 page.locator('[name=interval]').fill('2')
 page.locator('[name=unit]').select_option('months')
 assert 'A cada 2 meses' in page.locator('#routine-repeat-summary').inner_text()
 bell()
 assert page.get_by_role('heading',name='Notificações').is_visible()
 page.get_by_role('button',name='Voltar',exact=True).click()
 assert page.locator('[name=name]').input_value()=='Medicamento de teste'
 assert page.locator('[name=frequency]').input_value()=='custom'
 assert page.locator('[name=interval]').input_value()=='2'
 page.locator('[name=frequency]').select_option('monthly')
 page.screenshot(path='mfp-rd09-calendar.png')
 page.get_by_role('button',name='Salvar programação').click()
 assert state()['applicationSchedules'][0]['recurrence']=={'frequency':'monthly'}
 assert page.get_by_role('button',name='Registrar realização').count()==0
 home();page.locator('.bento-tile[data-value=reminders]').click()
 page.get_by_role('button',name='Novo lembrete').click()
 page.locator('[name=name]').fill('Levar exames')
 page.locator('[name=date]').fill('2027-01-16')
 page.locator('[name=time]').fill('10:00')
 page.locator('[name=frequency]').select_option('monthly')
 page.get_by_role('button',name='Salvar lembrete').click()
 page.get_by_role('button',name='Concluir',exact=True).click()
 assert state()['reminders'][0]['completions'][0]['date']=='2027-01-16'
 assert '16 de fev.' in page.locator('.routine-schedule').inner_text()
 page.get_by_role('button',name='Reabrir',exact=True).click()
 assert len(state()['reminders'][0]['completions'])==0
 page.get_by_role('button',name='Concluir',exact=True).click()
 page.get_by_role('button',name='Encerrar lembrete').click()
 page.get_by_role('button',name='Cancelar',exact=True).click()
 assert page.locator('.routine-schedule').count()==1
 page.get_by_role('button',name='Encerrar lembrete').click()
 page.get_by_role('button',name='Encerrar',exact=True).click()
 assert state()['reminders'][0]['ended']
 assert len(state()['reminders'][0]['completions'])==1
 # Seed only fictitious data for overdue occurrences (real application dates cannot be future).
 page.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('myfitpenpal:v1'));s.applicationSchedules.push({id:'due-app',name:'Aplicação fictícia',date:'2026-12-25',time:'09:00',recurrence:{frequency:'daily'}});s.reminders.push({id:'due-rem',name:'Lembrete fictício',date:'2026-12-25',time:'10:00',recurrence:{frequency:'daily'},completions:[],status:'pending'});localStorage.setItem('myfitpenpal:v1',JSON.stringify(s))}""")
 page.reload(wait_until='networkidle')
 assert page.locator('.notice-count').inner_text()=='2'
 bell()
 assert 'Aplicação fictícia' in page.locator('main').inner_text()
 assert 'Lembrete fictício' in page.locator('main').inner_text()
 page.screenshot(path='mfp-rd09-notifications.png')
 page.locator('.routine-notice').filter(has_text='Aplicação fictícia').click()
 overdue=page.locator('.routine-schedule').filter(has_text='Aplicação fictícia')
 overdue.get_by_role('button',name='Não realizada',exact=True).click()
 assert state()['dose'][-1]['status']=='skipped'
 assert state()['dose'][-1]['scheduleRef']['date']=='2026-12-25'
 assert '26 de dez.' in overdue.inner_text()
 page.get_by_role('button',name='Voltar',exact=True).click()
 assert page.get_by_role('heading',name='Notificações').is_visible()
 page.locator('nav [data-value=settings]').click()
 page.get_by_role('switch',name='Registro de aplicações').click()
 assert page.locator('.notice-count').inner_text()=='1'
 bell()
 assert 'Aplicação fictícia' not in page.locator('main').inner_text()
 assert len(state()['dose'])==1
 assert not errors,errors
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 print('single application entry, recurrence parity, monthly rollover, form preservation, notifications, skip and module isolation ok')
 browser.close()
