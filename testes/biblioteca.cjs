const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {chromium}=require('playwright');
const project=process.env.BABORACE_TEST_PROJECT,envFile=process.env.BABORACE_TEST_ENV_FILE;
assert.ok(/^baborace-admin-test-[a-z0-9-]+$/.test(project||'')&&envFile,'Use an isolated test project.');
const base=process.env.BABORACE_TEST_URL||'http://127.0.0.1:18106/baborace';
const compose=['compose','--env-file',envFile,'-p',project,'-f','compose.yaml','-f','testes/compose-admin.yaml'];
function php(code){return execFileSync('docker',[...compose,'exec','-T','web','php'],{input:'<?php require "/var/www/baborace/php/admin.php"; $db=baborace_db(); '+code,encoding:'utf8'});}
function sql(statement){const b=Buffer.from(statement).toString('base64');const result=JSON.parse(php(`try{$r=$db->query(base64_decode('${b}'));echo json_encode($r instanceof mysqli_result?$r->fetch_all(MYSQLI_ASSOC):['ok'=>true]);}catch(Throwable $e){echo json_encode(['erro'=>$e->getMessage()]);}`));if(result.erro)throw Error(result.erro);return result;}
const rpc=(page,area,acao,data={})=>page.evaluate(({area,acao,data})=>window.baborace.rpc.pedir(area,acao,data),{area,acao,data});
const settled=page=>page.waitForFunction(()=>window.baborace.repo.doc?.id&&!window.baborace.repo.doc.dirty&&!window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
async function open(context){const p=await context.newPage();await p.goto(base+'/html/laboratorio.html');await p.waitForFunction(()=>window.baborace?.rpc.aberto);await p.locator('[data-labirinto="3"]').waitFor();return p;}
async function main(){
  assert.equal(Number(sql('SELECT COUNT(*) n FROM schema_migrations')[0].n),22);
  assert.equal(Number(sql('SELECT COUNT(*) n FROM labirintos WHERE publicado=1')[0].n),5);
  const before=sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao');
  execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
  assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
  console.log('PASS: fresh normalized DDL, immutable map snapshots and repeatable migration.');
  const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const a=await browser.newContext({viewport:{width:1440,height:900}}),b=await browser.newContext({viewport:{width:1280,height:900}});
    const pa=await open(a),pb=await open(b),errors=[];
    for(const p of [pa,pb])p.on('pageerror',e=>errors.push(e.message));
    await pa.waitForFunction(()=>document.querySelectorAll('.miniatura_labirinto > svg').length===5);
    const thumbnails=await pa.locator('.miniatura_labirinto > svg').evaluateAll(xs=>xs.map(s=>({name:s.getAttribute('aria-label'),walls:s.querySelectorAll('.miniatura_parede').length,drawing:s.innerHTML})));
    assert.ok(thumbnails.every(t=>t.name.startsWith('Miniatura de ')&&t.walls>0));assert.equal(new Set(thumbnails.map(t=>t.drawing)).size,5);
    await pa.screenshot({path:'runtime/miniaturas-desktop.png',fullPage:true});
    console.log('PASS: each published maze has a distinct accessible thumbnail built from its walls and objects.');
    // Reconstruct catalog 004 in the disposable database, with a real saved program, then upgrade.
    let legacy=await rpc(pb,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
    legacy=await rpc(pb,'biblioteca','salvar',{...legacy,operacao:randomUUID(),variaveis:[{chave:'n',nome:'n'}],blocos:[{id:1,tipo:'definir',destino:'n',valor:7}]});
    sql("DELETE FROM parametros_comando WHERE tipo_codigo='multiplicar'");
    sql("DELETE FROM tipos_comando WHERE codigo='multiplicar'");
    sql("DELETE FROM schema_migrations WHERE versao='005_comando_multiplicar.sql'");
    execFileSync('docker',[...compose,'exec','-T','web','php','/var/www/baborace/php/migrar.php']);
    assert.deepEqual(await rpc(pb,'biblioteca','ler',{id:legacy.id}),legacy);
    assert.deepEqual(sql("SELECT nome FROM parametros_comando WHERE tipo_codigo='multiplicar' ORDER BY nome"),[{nome:'destino'},{nome:'valor'}]);
    assert.deepEqual(sql('SELECT versao,checksum FROM schema_migrations ORDER BY versao'),before);
    console.log('PASS: multiplication catalog upgrades schema 004 without changing saved programs or earlier migration checksums.');
    await pa.locator('[data-labirinto="3"]').click();await pa.locator('#treinar').click();await pa.locator('#dialogo_acoes').getByRole('button',{name:'carrinho_vermelho',exact:true}).click();
    await pa.waitForFunction(()=>window.baborace.modo==='treino'&&!!window.baborace.visual.world);
    await pa.locator('#mostrar_variaveis').click();await pa.locator('#criar_variavel').click();await pa.getByLabel('Nome da variável',{exact:true}).fill('contador');await pa.getByRole('button',{name:'Criar',exact:true}).click();await pa.locator('#fechar_variaveis').click();
    for(const type of ['definir','incrementar','multiplicar','Fx'])await pa.locator(`#comandos [data-tipo="${type}"]`).click();
    await pa.locator('#valor_1').fill('4');await pa.locator('#sinal_2').selectOption('-');await pa.locator('#valor_2').fill('1');await pa.getByLabel('Multiplicador',{exact:true}).fill('-0.5');
    await pa.locator('#valor_1').press('ArrowDown');assert.equal(await pa.locator('#valor_1').inputValue(),'4');
    assert.deepEqual(await pa.evaluate(()=>window.baborace.editor.cursor),{pai:0,indice:1});
    assert.equal(await pa.evaluate(()=>document.activeElement.id),'programa');
    assert.equal(await pa.locator('#comando_1 + li .inserir.atual').count(),1);
    const variable=await pa.evaluate(()=>window.baborace.repo.doc.variaveis[0].chave);
    await pa.locator('#comando_4 .abrir_variaveis').click();await pa.getByRole('listbox',{name:'Variáveis disponíveis'}).getByRole('option',{name:'contador',exact:true}).click();await settled(pa);
    const saved=await pa.evaluate(()=>structuredClone(window.baborace.repo.doc));
    assert.equal(saved.blocos.length,4);assert.equal(saved.blocos[3].valor.variavel,variable);
    assert.equal(saved.blocos[2].tipo,'multiplicar');assert.equal(saved.blocos[2].destino,variable);assert.equal(saved.blocos[2].valor,-.5);
    assert.deepEqual((await rpc(pa,'biblioteca','ler',{id:saved.id})).blocos,saved.blocos);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM comandos_programa WHERE versao_id=${saved.id}`)[0].n),5);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${saved.id}`)[0].n),7);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM variaveis_programa WHERE versao_id=${saved.id}`)[0].n),1);
    await assert.rejects(()=>rpc(pb,'biblioteca','ler',{id:saved.id}),/não encontrado/);
    await assert.rejects(()=>rpc(pb,'biblioteca','salvar',{id:saved.id,revisao:saved.revisao,operacao:randomUUID(),titulo:'forjado',blocos:[],variaveis:[]}),/não pode ser editada/);
    await pa.locator('#executar').click();await pa.waitForFunction(()=>!window.baborace.visual.world.actors.get(window.baborace.carro).program);
    assert.equal(await pa.locator('#chips output[data-chave]').innerText(),'-1,50');assert.equal(await pa.locator('#chips input').count(),0);
    await pa.screenshot({path:'runtime/biblioteca-variaveis-desktop.png'});
    console.log('PASS: variable chips, dropdown references, negative increments, multiplication in training, normalized autosave and private drafts.');

    // Simulate a lost save acknowledgement after the real SQL commit, then retry the same operation.
    await pa.evaluate(()=>{const repo=window.baborace.repo,client=window.baborace.rpc,original=client.pedir.bind(client);let once=true;
      client.pedir=async(...args)=>{const r=await original(...args);if(once&&args[0]==='biblioteca'&&args[1]==='salvar'){once=false;throw Object.assign(Error('ack perdido'),{codigo:'offline'});}return r;};
      repo.doc.titulo='Teste biblioteca';repo.mudou();});
    await pa.waitForFunction(()=>window.baborace.repo.doc.pending&&!window.baborace.repo.busy);
    const committed=Number(sql(`SELECT revisao FROM versoes_programa WHERE id=${saved.id}`)[0].revisao);
    await pa.evaluate(()=>window.baborace.repo.salvar());await settled(pa);
    assert.equal(Number(sql(`SELECT revisao FROM versoes_programa WHERE id=${saved.id}`)[0].revisao),committed);
    await pa.locator('#publicar').click();await pa.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await pa.waitForFunction(()=>window.baborace.repo.doc.estado==='publicado');
    const published=await rpc(pa,'biblioteca','ler',{id:saved.id});assert.equal(published.numero,1);
    const publicB=await rpc(pb,'biblioteca','ler',{id:saved.id});assert.equal(publicB.minha,false);
    assert.deepEqual(publicB.blocos,saved.blocos);
    await assert.rejects(()=>rpc(pa,'biblioteca','salvar',{id:saved.id,revisao:published.revisao,operacao:randomUUID(),titulo:'mudou',blocos:[],variaveis:[]}),/não pode ser editada/);
    await Promise.all([rpc(pb,'biblioteca','opinar',{id:saved.id,opiniao:1}),rpc(pb,'biblioteca','opinar',{id:saved.id,opiniao:1})]);
    await rpc(pb,'biblioteca','opinar',{id:saved.id,opiniao:3});
    const votes=sql(`SELECT tipo_id,COUNT(*) n FROM opinioes_programa WHERE versao_id=${saved.id} GROUP BY tipo_id`);
    assert.deepEqual(votes,[{tipo_id:'3',n:'1'}]);
    const copy=await rpc(pb,'biblioteca','criar',{labirinto_id:3,origem_id:saved.id,operacao:randomUUID()});
    assert.equal(copy.origem_id,saved.id);assert.equal(copy.programa_id,published.programa_id);
    const altered=await rpc(pb,'biblioteca','salvar',{...copy,operacao:randomUUID(),titulo:'Versão derivada',blocos:copy.blocos.map(n=>n.id===1?{...n,valor:9}:n)});
    const second=await rpc(pb,'biblioteca','publicar',{id:copy.id,revisao:altered.revisao,operacao:randomUUID()});assert.equal(second.numero,2);
    assert.equal((await rpc(pa,'biblioteca','ler',{id:saved.id})).blocos[0].valor,4);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM opinioes_programa WHERE versao_id=${second.id}`)[0].n),0);
    console.log('PASS: lost acknowledgement retry, immutable publication, derived versions and one replaceable opinion per identity/version.');

    await pa.evaluate(()=>{window.baborace.repo.doc.titulo='Meu próximo rascunho';window.baborace.repo.mudou();});await settled(pa);
    const competing=await pa.evaluate(()=>structuredClone(window.baborace.repo.doc));
    await rpc(pa,'biblioteca','salvar',{...competing,titulo:'Alteração da outra aba',operacao:randomUUID()});
    await pa.evaluate(()=>{window.baborace.repo.doc.titulo='Minha edição preservada';window.baborace.repo.mudou();});
    await pa.waitForFunction(()=>window.baborace.repo.doc.conflict);await pa.locator('#resolver_conflito').click();await settled(pa);
    const rescued=await pa.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(rescued.id,competing.id);
    assert.equal(rescued.titulo,'Minha edição preservada');assert.equal((await rpc(pa,'biblioteca','ler',{id:competing.id})).titulo,'Alteração da outra aba');
    await pa.evaluate(()=>{const c=window.baborace.rpc,original=c.pedir.bind(c);let once=true;c.pedir=async(...args)=>{const r=await original(...args);if(once&&args[0]==='biblioteca'&&args[1]==='publicar'){once=false;throw Object.assign(Error('confirmação perdida'),{codigo:'offline'});}return r;};});
    await pa.locator('#publicar').click();await pa.getByRole('dialog',{name:'Publicar programa',exact:true}).getByRole('button',{name:'Publicar',exact:true}).click();await pa.waitForFunction(()=>window.baborace.repo.doc.pubOperacao&&!document.getElementById('painel_programa').inert);
    assert.equal(sql(`SELECT estado FROM versoes_programa WHERE id=${rescued.id}`)[0].estado,'publicado');
    await pa.evaluate(()=>{window.baborace.repo.doc.titulo='Edição depois da confirmação perdida';window.baborace.repo.mudou();});await settled(pa);
    const afterLostPublish=await pa.evaluate(()=>structuredClone(window.baborace.repo.doc));assert.notEqual(afterLostPublish.id,rescued.id);assert.equal(afterLostPublish.origem_id,rescued.id);
    assert.equal((await rpc(pa,'biblioteca','ler',{id:rescued.id})).titulo,'Minha edição preservada');
    console.log('PASS: tab conflicts preserve both drafts; lost publication acknowledgement never edits the published version or loses later changes.');

    // Nested deletion must cascade to children/arguments, while a referenced variable cannot be removed alone.
    let draft=await rpc(pa,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
    draft=await rpc(pa,'biblioteca','salvar',{...draft,operacao:randomUUID(),variaveis:[{chave:'n',nome:'n'}],blocos:[{id:1,tipo:'repeticao',valor:2,blocos:[{id:2,tipo:'Fx',valor:{variavel:'n'}}]}]});
    assert.throws(()=>sql(`DELETE FROM variaveis_programa WHERE versao_id=${draft.id}`));
    sql(`DELETE FROM comandos_programa WHERE versao_id=${draft.id} AND chave=1`);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${draft.id}`)[0].n),0);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM comandos_programa WHERE versao_id=${draft.id}`)[0].n),1);
    sql(`DELETE FROM versoes_programa WHERE id=${draft.id}`);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM variaveis_programa WHERE versao_id=${draft.id}`)[0].n),0);
    let cascade=await rpc(pa,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
    cascade=await rpc(pa,'biblioteca','salvar',{...cascade,operacao:randomUUID(),variaveis:[{chave:'n',nome:'n'}],blocos:[{id:1,tipo:'Fx',valor:{variavel:'n'}}]});
    sql(`DELETE FROM versoes_programa WHERE id=${cascade.id}`);
    assert.equal(Number(sql(`SELECT COUNT(*) n FROM argumentos_comando WHERE versao_id=${cascade.id}`)[0].n),0);
    console.log('PASS: normalized nested cascades and protection of referenced variables.');

    const reader=await open(a);
    let concurrent=await rpc(pa,'biblioteca','criar',{labirinto_id:3,operacao:randomUUID()});
    concurrent=await rpc(pa,'biblioteca','salvar',{...concurrent,titulo:'Snapshot 0',variaveis:[],blocos:[{id:1,tipo:'Fx',valor:0}],operacao:randomUUID()});
    await Promise.all([
      (async()=>{for(let i=1;i<=16;i++)concurrent=await rpc(pa,'biblioteca','salvar',{...concurrent,titulo:'Snapshot '+i,blocos:[{id:1,tipo:'Fx',valor:i}],operacao:randomUUID()});})(),
      (async()=>{for(let i=0;i<16;i++){const read=await rpc(reader,'biblioteca','ler',{id:concurrent.id});assert.equal(read.titulo,'Snapshot '+read.blocos[0].valor);}})()
    ]);
    await reader.close();console.log('PASS: concurrent readers receive one consistent relational program revision.');

    for(let round=0;round<5;round++) {
      const siblings=await Promise.all([pa,pb].map(p=>rpc(p,'biblioteca','criar',{labirinto_id:3,origem_id:saved.id,operacao:randomUUID()})));
      const lastNumber=Number(sql(`SELECT MAX(numero) n FROM versoes_programa WHERE programa_id=${published.programa_id}`)[0].n);
      const simultaneous=await Promise.all([pa,pb].map((p,i)=>rpc(p,'biblioteca','publicar',{id:siblings[i].id,revisao:siblings[i].revisao,operacao:randomUUID()})));
      assert.deepEqual(simultaneous.map(v=>v.numero).sort((a,b)=>a-b),[lastNumber+1,lastNumber+2]);
    }
    console.log('PASS: concurrent publications from different visitors receive distinct consecutive version numbers.');

    await pa.locator('#sair').click();await pa.getByRole('button',{name:'Sair da partida',exact:true}).click();
    await pa.waitForFunction(()=>window.baborace.modo==='lobby');await pa.locator('[data-labirinto="3"]').click();
    const room=await rpc(pa,'sala','criar',{labirinto_id:3});
    await assert.rejects(()=>rpc(pb,'sala','criar',{labirinto_id:3}),/Ainda há vagas/);
    await pa.waitForFunction(id=>!!document.querySelector(`[data-instancia="${id}"][data-carrinho="1"]`),room.id);
    await pa.locator(`[data-instancia="${room.id}"][data-carrinho="1"]`).click();
    await pb.locator('[data-labirinto="3"]').click();await pb.locator(`[data-instancia="${room.id}"][data-carrinho="2"]`).click();
    await Promise.all([pa.waitForFunction(()=>window.baborace.modo==='grupo'),pb.waitForFunction(()=>window.baborace.modo==='grupo')]);
    await rpc(pa,'sala','executar',{variaveis:saved.variaveis,blocos:saved.blocos});
    await pa.waitForFunction(key=>window.baborace.editor.valores[key]===-1.5&&document.getElementById('executar').textContent==='Executar · Enter',variable);
    console.log('PASS: server execution of the saved multiplication program agrees with browser training and updates debug chips.');
    const actor=await pa.evaluate(()=>window.baborace.carro);
    await rpc(pa,'sala','executar',{variaveis:[],blocos:[{id:1,tipo:'va_para_x',valor:50},{id:2,tipo:'va_para_y',valor:80}]});
    await pa.waitForFunction(()=>window.baborace.visual.lastStates.get(-3)?.ativo===false);
    await pb.waitForFunction(()=>window.baborace.visual.lastStates.get(-4)?.ativo===false);
    assert.equal(await pa.evaluate(()=>window.baborace.visual.lastStates.get(-4).ativo),false);
    await pa.waitForFunction(()=>!window.baborace.repo.busy);
    const planBefore=await pa.evaluate(()=>JSON.stringify(window.baborace.repo.doc.blocos));
    await a.setOffline(true);await pa.waitForFunction(()=>window.baborace.modo==='espera');
    await pa.waitForTimeout(1000);
    const seats=await rpc(pb,'sala','listar',{labirinto_id:3});const ours=seats.find(x=>x.id===room.id).carrinhos.find(c=>c.id===actor);
    assert.notEqual(ours.estado,'livre','Dropped seat was not reserved.');
    await a.setOffline(false);await pa.waitForFunction(()=>window.baborace.modo==='grupo');
    assert.equal(await pa.locator('#dialogo[open]').count(),0);
    assert.equal(await pa.evaluate(()=>JSON.stringify(window.baborace.repo.doc.blocos)),planBefore);
    console.log('PASS: authoritative collection/door events reach both screens; short outage resumes the reserved car and preserves code.');

    await a.setOffline(true);await pa.waitForFunction(()=>window.baborace.modo==='espera');const drop=Date.now();
    await pa.waitForTimeout(8500);assert.equal(await pa.locator('#dialogo[open]').count(),0);
    await pa.getByRole('button',{name:'Jogar sozinho',exact:true}).waitFor({timeout:7000});assert.ok(Date.now()-drop>=9900);
    await pa.getByRole('button',{name:'Jogar sozinho',exact:true}).click();await pa.waitForFunction(()=>window.baborace.modo==='solo');
    const remote=await pa.evaluate(()=>window.baborace.visual.lastStates.get(2));
    await rpc(pb,'sala','executar',{variaveis:[],blocos:[{id:1,tipo:'Fx',valor:300}]});await pa.waitForTimeout(500);
    assert.equal(await pa.evaluate(()=>window.baborace.visual.lastStates.get(2).x),remote.x);
    await a.setOffline(false);await pa.getByRole('heading',{name:'Retornar para o jogo em grupo?',exact:true}).waitFor();
    const awaiting=await rpc(pb,'sala','listar',{labirinto_id:3});assert.notEqual(awaiting.find(x=>x.id===room.id).carrinhos.find(c=>c.id===actor).estado,'ocupado');
    await pa.getByRole('button',{name:'Continuar sozinho',exact:true}).click();assert.equal(await pa.evaluate(()=>window.baborace.modo),'solo');
    await pa.locator('#voltar_grupo').click();await pa.locator('#dialogo_acoes').getByRole('button',{name:'Voltar ao grupo',exact:true}).click();
    await pa.waitForFunction(()=>window.baborace.modo==='grupo');assert.equal(await pa.evaluate(()=>JSON.stringify(window.baborace.repo.doc.blocos)),planBefore);
    console.log('PASS: ten-second countdown, solo choice, frozen remotes, explicit consent before rejoining and no offline path replay.');

    await pa.locator('#sair').click();await pa.getByRole('button',{name:'Sair da partida',exact:true}).click();
    await pa.waitForFunction(()=>window.baborace.modo==='lobby');
    const afterExit=await rpc(pb,'sala','listar',{labirinto_id:3});assert.equal(afterExit.find(r=>r.id===room.id).carrinhos.find(c=>c.id===actor).estado,'livre');
    await pa.locator('[data-labirinto="1"]').click();await pa.locator('#treinar').click();await pa.locator('#dialogo_acoes').getByRole('button',{name:'carrinho_amarelo',exact:true}).click();
    await pa.waitForFunction(()=>window.baborace.modo==='treino');assert.equal(await pa.evaluate(()=>window.baborace.repo.doc.blocos.length),0);
    await settled(pa);await pa.evaluate(()=>navigator.serviceWorker.ready);await pa.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await a.setOffline(true);await pa.reload();await pa.waitForFunction(()=>window.baborace?.modo==='treino'&&!!window.baborace.visual.world,{timeout:15000});
    assert.equal(await pa.evaluate(()=>window.baborace.repo.doc.labirinto_id),1);
    await pa.locator('#comandos [data-tipo="Fx"]').click();await pa.waitForTimeout(800);
    await pa.reload();await pa.waitForFunction(()=>window.baborace?.modo==='treino'&&window.baborace.repo.doc.blocos.length===1,{timeout:15000});
    await pa.waitForFunction(()=>document.querySelectorAll('.miniatura_labirinto > svg').length===5);
    await a.setOffline(false);await settled(pa);
    await pa.screenshot({path:'runtime/biblioteca-offline-desktop.png'});
    console.log('PASS: voluntary exit releases immediately; different maze starts empty; PWA reloads offline and resumes local draft saving.');
    const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const pm=await open(mobile);
    await pm.waitForFunction(()=>document.querySelectorAll('.miniatura_labirinto > svg').length===5);await pm.screenshot({path:'runtime/miniaturas-mobile.png',fullPage:true});
    await pm.locator('[data-labirinto="3"]').click();await pm.locator('#treinar').click();await pm.locator('#dialogo_acoes').getByRole('button',{name:'carrinho_amarelo',exact:true}).click();
    await pm.waitForFunction(()=>window.baborace.modo==='treino'&&!!window.baborace.visual.world);
    await pm.locator('#comandos [data-tipo="multiplicar"]').click();
    assert.equal(await pm.locator('#programa [data-tipo="multiplicar"]').count(),0,'Multiplication requires a declared variable.');
    await pm.locator('#mostrar_variaveis').click();await pm.locator('#criar_variavel').click();await pm.getByLabel('Nome da variável',{exact:true}).fill('pontos');await pm.getByRole('button',{name:'Criar',exact:true}).click();await pm.locator('#fechar_variaveis').click();
    for(const type of ['definir','multiplicar'])await pm.locator(`#comandos [data-tipo="${type}"]`).click();
    await pm.locator('#valor_1').fill('7');await pm.getByLabel('Multiplicador',{exact:true}).fill('3');await settled(pm);
    await pm.locator('#executar').click();await pm.waitForFunction(()=>!window.baborace.visual.world.actors.get(window.baborace.carro).program);
    assert.equal(await pm.locator('#chips output[data-chave]').innerText(),'21,00');
    await pm.locator('#comandos [data-tipo="repeticao"]').tap();await pm.locator('#valor_3').fill('3');await pm.locator('#valor_3').press('ArrowDown');
    assert.equal(await pm.locator('#valor_3').inputValue(),'3');assert.deepEqual(await pm.evaluate(()=>window.baborace.editor.cursor),{pai:0,indice:3});
    await pm.locator('.inserir[data-pai="3"][data-indice="0"]').tap();await pm.locator('#comandos [data-tipo="delay"]').tap();
    await pm.locator('#valor_4').fill('9');await pm.locator('#valor_4').press('ArrowDown');
    assert.equal(await pm.locator('#valor_4').inputValue(),'9');assert.deepEqual(await pm.evaluate(()=>window.baborace.editor.cursor),{pai:3,indice:1});
    assert.equal(await pm.evaluate(()=>document.activeElement.id),'programa');assert.equal(await pm.locator('#comando_4 + li .inserir.atual').count(),1);
    await pm.locator('#comandos [data-tipo="freio"]').tap();await settled(pm);
    assert.deepEqual(await pm.evaluate(()=>window.baborace.repo.doc.blocos[2].blocos.map(b=>b.tipo)),['delay','freio']);
    console.log('PASS: ArrowDown preserves numeric values, moves insertion after the current block at its own level, and the next command is inserted there; cached thumbnails survive offline reload.');
    await pm.screenshot({path:'runtime/biblioteca-mobile.png'});
    const bounds=await pm.evaluate(()=>{const a=document.getElementById('comandos').getBoundingClientRect(),b=document.getElementById('acoes_jogo').getBoundingClientRect(),c=document.querySelector('#comandos button').getBoundingClientRect();return {a:a.toJSON(),b:b.toJSON(),c:c.toJSON(),overflow:document.documentElement.scrollWidth>innerWidth};});
    assert.ok(bounds.c.top>=bounds.a.top&&bounds.c.bottom<=bounds.a.bottom);assert.ok(bounds.a.right<=bounds.b.left);assert.equal(bounds.overflow,false);
    assert.equal(await pm.locator('#mostrar_variaveis').isVisible(),true);assert.equal(await pm.locator('#variaveis').isVisible(),false);
    const cdp=await pm.context().newCDPSession(pm);const install=await cdp.send('Page.getInstallabilityErrors');assert.deepEqual(install.installabilityErrors.filter(e=>e.errorId!=='in-incognito'),[]);
    const visible=await pm.evaluate(()=>{const car=document.querySelector('.corpo.local').getBoundingClientRect(),view=document.getElementById('area_jogo').getBoundingClientRect(),controls=document.getElementById('rodape_jogo').getBoundingClientRect();return car.top>=view.top&&car.bottom<=view.bottom&&car.left>=view.left&&car.right<=view.right&&car.bottom<=controls.top;});assert.equal(visible,true,'The local car was obscured by fixed controls.');
    assert.deepEqual(errors,[]);console.log('PASS: responsive command palette and Variables button, mobile board and no runtime JavaScript errors.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
