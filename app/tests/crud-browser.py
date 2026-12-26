"""Targeted end-to-end CRUD audit with a legacy fixture and explicit errors."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,reduced_motion='reduce')
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.goto('http://127.0.0.1:4175/',wait_until='networkidle')
 today=page.evaluate("new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)")
 previous=page.evaluate("(()=>{let d=new Date();d.setDate(d.getDate()-1);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)})()")
 future=page.evaluate("(()=>{let d=new Date();d.setDate(d.getDate()+1);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)})()")
 page.evaluate("""({today,previous})=>{const n={energy_kcal:128,protein_g:2.5,carbs_g:28.1,fat_g:.2};localStorage.setItem('myfitpenpal:v1',JSON.stringify({custom:[{id:'r-test',name:'Ficha fictícia',ingredients:[{id:'a3',grams:100}],yield:1,method:'Teste',kind:'Receita pessoal',icon:'cooking-pot',nutrition:n}],consumed:[{id:'actual-test',sourceId:'r-test',name:'Ficha fictícia',meal:0,qty:1,unit:'porção',nutrition:n,date:today}],measurements:[{part:'Peso',unit:'kg',value:'80',date:previous}],bodyMeasurements:[{id:'body-legacy',part:'waist',side:'center',value_mm:900,measured_at:previous+'T12:00:00Z',note:''}],appointments:[{name:'Consulta antiga',date:previous,time:'10:00'}],symptoms:[],notes:[],workouts:[]}))}""",{"today":today,"previous":previous})
 page.reload(wait_until='networkidle')
 state=lambda:page.evaluate("JSON.parse(localStorage.getItem('myfitpenpal:v1'))")
 nav=lambda tab:page.locator(f'nav [data-value={tab}]').click()
 home_panel=lambda key:page.locator(f'.bento-tile[data-value={key}]').click()
 nav('recipes')
 page.get_by_role('tab',name='Receitas').click()
 page.get_by_role('searchbox').fill('ficha fictícia')
 assert page.locator('[data-action=recipe-detail][data-value=r-test]').count()==1
 page.locator('[data-action=recipe-detail][data-value=r-test]').click()
 page.get_by_role('button',name='Editar receita').click()
 page.locator('[name=name]').fill('Ficha revisada')
 page.locator('[name=yield]').fill('2')
 page.get_by_role('button',name='Adicionar',exact=True).click()
 page.get_by_role('searchbox',name='Buscar ingrediente').fill('banana prata')
 page.locator('[data-action=recipe-ingredient-toggle][data-value=a182]').click()
 page.get_by_role('button',name='Adicionar selecionados').click()
 assert page.locator('[name=name]').input_value()=='Ficha revisada'
 assert page.locator('[name=yield]').input_value()=='2'
 page.locator('header [data-value=notifications], .mfp-top [data-value=notifications]').click()
 page.get_by_role('button',name='Voltar',exact=True).click()
 assert page.locator('[name=name]').input_value()=='Ficha revisada'
 page.locator('[name=grams-a182]').fill('80')
 page.wait_for_timeout(350)
 page.screenshot(path='mfp-crud-recipe-edit.png',full_page=True)
 page.get_by_role('button',name='Salvar alterações').click()
 assert state()['custom'][0]['id']=='r-test'
 assert len(state()['custom'][0]['ingredients'])==2
 assert state()['consumed'][0]['nutrition']['energy_kcal']==128
 assert state()['consumed'][0]['name']=='Ficha fictícia'
 page.get_by_role('button',name='Editar receita').click()
 page.locator('[data-action=recipe-ingredient-remove][data-value=a3]').click()
 assert page.locator('[name=grams-a3]').count()==0
 page.get_by_role('button',name='Receita',exact=True).click()
 assert len(state()['custom'][0]['ingredients'])==2
 page.get_by_role('button',name='Excluir receita').click()
 page.get_by_role('button',name='Cancelar').click()
 assert state()['custom']
 page.get_by_role('button',name='Excluir receita').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert not state()['custom'] and len(state()['consumed'])==1
 print('recipe CRUD, ingredient editing and cancellation, historical snapshot preserved')
 nav('diet');page.locator('[data-action=meal][data-value="0"]').click()
 page.get_by_role('button',name='Editar quantidade').click()
 page.get_by_role('button',name='Voltar para planejado').click()
 assert len(state()['planned'])==1 and not state()['consumed']
 page.get_by_role('button',name='Editar quantidade').click()
 page.get_by_role('button',name='Corrigir data ou refeição').click()
 page.locator('[name=date]').fill(previous)
 page.locator('[name=meal]').select_option('3')
 page.get_by_role('button',name='Salvar correção').click()
 assert state()['planned'][0]['meal']==3 and state()['planned'][0]['date']==previous
 assert 'Café da tarde' in page.locator('h1').inner_text()
 print('undo consumption and move manual entry with historical snapshot')
 nav('home');home_panel('measurements')
 page.get_by_role('button',name='Peso',exact=False).click()
 page.get_by_role('button',name='Editar',exact=True).click()
 page.locator('[name=value]').fill('81')
 page.get_by_role('button',name='Salvar alterações').click()
 assert page.locator('h1').inner_text()=='Peso'
 assert state()['measurements'][0]['value']=='81'
 page.get_by_role('button',name='Registrar peso').click()
 page.locator('[name=value]').fill('84')
 page.locator('[name=date]').fill(previous)
 page.get_by_role('button',name='Registrar',exact=True).click()
 assert 'Já existe' in page.locator('.mfp-toast').inner_text()
 assert len(state()['measurements'])==1
 page.get_by_role('button',name='Peso',exact=True).click()
 page.locator('[data-action=delete]').click()
 page.get_by_role('button',name='Cancelar').click()
 assert len(state()['measurements'])==1
 page.locator('[data-action=delete]').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert not state()['measurements']
 page.get_by_role('button',name='Medidas',exact=True).click()
 page.locator('[data-action=body-part][data-value=waist]').click()
 page.get_by_role('button',name='Editar',exact=True).click()
 page.locator('[name=waist-center]').fill('95')
 page.get_by_role('button',name='Salvar alteração',exact=True).click()
 assert state()['bodyMeasurements'][0]['value_mm']==950
 page.locator('[data-action=body-delete]').click()
 page.get_by_role('button',name='Cancelar').click()
 assert len(state()['bodyMeasurements'])==1
 page.locator('[data-action=body-delete]').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert not state()['bodyMeasurements']
 print('weight and body measurements edit/delete/cancel and duplicate blocked')
 nav('home');home_panel('appointments')
 assert 'Anteriores' in page.locator('main').inner_text()
 page.locator('[data-action=delete]').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert not state()['appointments']
 nav('home');home_panel('symptoms')
 page.get_by_role('button',name='Novo registro').click()
 page.locator('[name=date]').fill(future)
 page.get_by_role('button',name='Registrar',exact=True).click()
 assert 'já ocorrida' in page.locator('.mfp-toast').inner_text()
 page.locator('[name=date]').fill(today)
 page.locator('[name=note]').fill('Sintoma fictício')
 page.get_by_role('button',name='Registrar',exact=True).click()
 page.get_by_role('button',name='Editar',exact=True).click()
 page.locator('[name=level]').select_option('2')
 page.get_by_role('button',name='Salvar alterações').click()
 assert state()['symptoms'][0]['level']=='Intensa'
 page.locator('[data-action=delete]').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert not state()['symptoms']
 nav('home');home_panel('care')
 page.locator('[name=note]').fill('Nota fictícia')
 page.get_by_role('button',name='Salvar anotação').click()
 page.get_by_role('button',name='Editar',exact=True).click()
 page.locator('[name=note]').fill('   ')
 page.get_by_role('button',name='Salvar alterações').click()
 assert 'Escreva uma anotação' in page.locator('.mfp-toast').inner_text()
 page.locator('[name=note]').fill('Nota revisada')
 page.get_by_role('button',name='Salvar alterações').click()
 assert state()['notes'][0]['note']=='Nota revisada'
 page.locator('[data-action=delete]').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert not state()['notes']
 print('appointment, symptoms, notes CRUD, validation and history')
 nav('exercise');page.locator('[data-action=workout-group][data-value=home]').click()
 page.locator('[data-action=workout-training]').first.click()
 page.get_by_role('button',name='Iniciar treino').click()
 page.get_by_role('button',name='Ações',exact=True).click()
 page.get_by_role('button',name='Finalizar treino').click()
 assert 'Conclua pelo menos' in page.locator('.workout-error').inner_text()
 page.locator('.workout-dialog [data-action=workout-close]').click()
 page.get_by_role('textbox',name='Repetições da série 1').first.fill('5')
 page.locator('[data-action=workout-check]').first.click()
 page.get_by_role('button',name='Adicionar série').first.click()
 assert page.get_by_role('textbox',name='Repetições da série 3').count()==1
 page.screenshot(path='mfp-crud-workout.png',full_page=True)
 nav('home');nav('exercise');page.locator('[data-action=workout-group][data-value=gym]').click()
 page.locator('[data-action=workout-training]').first.click()
 assert page.get_by_role('button',name='Iniciar treino').count()==0
 page.get_by_role('button',name='Retomar treino',exact=False).click()
 assert 'Sentar e levantar' in page.locator('main').inner_text()
 page.reload(wait_until='networkidle');nav('exercise')
 page.get_by_role('button',name='Retomar treino',exact=False).click()
 assert page.get_by_role('textbox',name='Repetições da série 1').first.input_value()=='5'
 page.get_by_role('button',name='Ações',exact=True).click()
 page.get_by_role('button',name='Finalizar treino').click()
 page.get_by_role('button',name='Salvar sessão').click()
 assert state()['workouts'][0]['name']=='Treino A'
 assert state()['workouts'][0]['series'][0]['reps']=='5'
 assert state()['workoutDraft'] is None
 page.get_by_role('button',name='Editar sessão').click()
 page.locator('[name^=reps-]').first.fill('7')
 page.get_by_role('button',name='Adicionar série',exact=True).click()
 page.locator('[name^=exercise-]').last.fill('Exercício fictício')
 page.locator('[name^=reps-]').last.fill('3')
 page.get_by_role('button',name='Salvar alterações').click()
 assert len(state()['workouts'][0]['series'])==2 and state()['workouts'][0]['series'][0]['reps']=='7'
 page.get_by_role('button',name='Excluir sessão').click()
 page.get_by_role('button',name='Cancelar').click()
 assert state()['workouts']
 page.get_by_role('button',name='Excluir sessão').click()
 page.get_by_role('button',name='Excluir',exact=True).click()
 assert not state()['workouts']
 nav('exercise');page.locator('[data-action=workout-group][data-value=gym]').click()
 page.locator('[data-action=workout-training]').first.click()
 page.get_by_role('button',name='Iniciar treino').click()
 page.get_by_role('button',name='Ações',exact=True).click()
 page.get_by_role('button',name='Cancelar treino').click()
 page.get_by_role('button',name='Descartar sessão').click()
 assert state()['workoutDraft'] is None
 print('workout draft persistence, no cross-plan mixing, history editing and intentional discard')
 # Concurrent localStorage change must block write and preserve editor, not silently overwrite.
 nav('home');home_panel('care')
 page.locator('[name=note]').fill('Não salvar')
 page.evaluate("""()=>{let s=JSON.parse(localStorage.getItem('myfitpenpal:v1'));s.notes.push({id:'other-tab',name:'Anotação',date:'2026-12-25',note:'Outra aba'});localStorage.setItem('myfitpenpal:v1',JSON.stringify(s))}""")
 page.get_by_role('button',name='Salvar anotação').click()
 assert 'Não foi possível salvar' in page.locator('.mfp-toast').inner_text()
 assert page.locator('[name=note]').input_value()=='Não salvar'
 assert [x['id'] for x in state()['notes']]==['other-tab']
 assert not errors,errors
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 print('failed persistence safely rolls back, no error and no overflow')
 browser.close()
