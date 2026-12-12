# Handoff — BaboRace, 12 de dezembro de 2026

## Objetivo e entrega atual

O jogo está publicado em https://host.simserv.com.br/baborace/. A administração
fica em https://host.simserv.com.br/baborace/html/admin.php. Somente
`vpmammana@gmail.com` está autorizado neste servidor.

O usuário pediu zoom local e, depois, dois comportamentos de câmera e prioridade
entre mostrar o máximo do mapa e manter o carrinho no centro. Pediu também que os
flags fossem administráveis, com acesso exclusivo de administradores, login por
link de e-mail semelhante ao orch3 e DDL que permita instalar do zero. Em 12/12,
pediu aplicação imediata das configurações pelo WebSocket e um terceiro
enquadramento que centralize cada eixo somente quando o labirinto couber inteiro.
Depois pediu sincronização da setinha com os cliques, correção da tecla Espaço e
encaminhamento dos atalhos ao editor quando o labirinto está com foco.
Em seguida apontou sobreposição dos comandos com a borda superior, causada pela
troca da borda de foco de 5 px por borda estável de 1 px com outline interno.

A entrega adiciona:

- Recuo dos comandos em relação ao contorno de foco e seta inteira acima da
  rolagem horizontal. A faixa continua com 64 px e os rótulos com fonte de 20 px.
- Clique seleciona e insere o mesmo comando apontado pela setinha; S repete essa
  escolha. Espaço alterna de verdade o foco entre Comandos e Programação.
- A/D/S e setas são tratados pelo editor mesmo com foco no labirinto, sem rolar
  o mapa. Campos numéricos preservam edição e botões mantêm ativação nativa.
- O mouse só altera o foco ao clicar, não ao passar por cima. O contorno de
  seleção não redimensiona os painéis. Crescer o programa não move a câmera.
- Movimento `acompanhar` ou `margem`, com percentuais horizontal e vertical.
- Prioridade `labirinto` (preso às bordas), `carrinho` (sempre no centro, prevalece
  sobre o modo por margem) ou `adaptativo` (centraliza o mapa por eixo quando cabe).
  O modo labirinto continua alinhando mapas menores à esquerda e ao topo.
- Configurações transmitidas às telas conectadas por WebSocket após salvar no
  painel, preservando zoom, posições e programa de cada jogador.
- Painel administrativo, autenticação por e-mail e autorização conferida no
  servidor a cada solicitação. Selecionar um carrinho não concede privilégios.
- Migrações automáticas, versionadas e aditivas; instalação e atualização usam o
  mesmo DDL. Nenhum dado existente é apagado.
- Teste completo com banco vazio e SMTP de captura, sem enviar e-mails reais.

O padrão é `acompanhar` + `labirinto`, com margens armazenadas em 10%/10%.
As margens são percentuais da área visível do jogo, descontando os painéis.
Salvar no painel grava no banco e aplica a mudança automaticamente nos jogos
conectados. Páginas da versão anterior precisam de uma recarga inicial para receber
o código novo; as mudanças seguintes pelo painel não exigem recarga.
Zoom e posição da câmera continuam locais, seguindo somente o carrinho daquela
tela. Escala visual de 25% a 200%, sem alterar física ou colisões.

## Git e retorno

Repositório: `/srv/baborace`, origem `https://github.com/vpmammana/baborace.git`.
O `main` permanece em `bddbb50fbc6297abc0c88fac7d1cc7a43a44ac2b`, sem merge.

| Entrega | Branch / referência |
| --- | --- |
| Ambiente e enquadramento inicial | `codex/ambiente-teste-e-enquadramento`, commit `9fa4d447aae0628604e51e617b01676282d771c7` |
| Zoom local | `codex/zoom-local-do-labirinto`, commit `e28374802e1a9375cf9be684cfe234f6a1cc3572`, tag `entrega/zoom-local-20261211` |
| Câmera e administração | `codex/modos-camera-configuracao`, tag `entrega/camera-administracao-20261211` |
| Câmera em tempo real e por eixo | `codex/camera-tempo-real-e-eixos`, tag `entrega/camera-tempo-real-eixos-20261212` |
| Seleção e teclado | `codex/teclado-e-selecao-de-blocos`, tag `entrega/teclado-selecao-20261212` |
| Espaçamento da faixa de comandos | `codex/espacamento-faixa-comandos`, tag `entrega/faixa-comandos-20261212` |
| Retorno anterior à entrega atual | `rollback/antes-espacamento-comandos-20261212` → `bf3067a` |
| Retorno anterior ao teclado | `rollback/antes-teclado-selecao-20261212` → `2820149` |
| Retorno anterior à câmera em tempo real | `rollback/antes-camera-tempo-real-20261212` → `912deec` |
| Retorno anterior à administração | `rollback/antes-modos-camera-20261211` → `e283748` |
| Retorno anterior ao zoom | `rollback/antes-zoom-20261211` → `9fa4d44` |

Para desfazer somente a entrega atual:

```bash
cd /srv/baborace
git revert entrega/faixa-comandos-20261212
```

Recarregue o jogo. Esta entrega muda apenas a interface, testes e documentação;
não altera banco, DDL, ambiente ou servidor WebSocket, nem exige reconstrução.

Para voltar ainda mais, depois do revert acima use
`git revert entrega/teclado-selecao-20261212`. Para voltar também à versão anterior
à câmera em tempo real, use então `bash deploy/revert-camera-admin.sh`.
O script guarda temporariamente os ajustes locais de Compose/seed, faz o revert,
reaplica os ajustes e reconstrói os serviços. Recusa outros trabalhos pendentes.
`--sem-reiniciar` executa somente a parte Git, para conferência em clone isolado.
As tabelas adicionais e migrações permanecem preservadas no banco. Se a prioridade
for `adaptativo`, o script a converte para `labirinto`, conservando movimento e
margens. A interface anterior volta a oferecer dois enquadramentos, com aplicação
mediante recarga. Outros valores salvos e os dados de administração são mantidos.
A reconstrução é necessária para restaurar também as imagens Docker. Recarregue
os jogos; reiniciar o WebSocket encerra as conexões e libera os carrinhos.
O botão 100% restaura apenas a escala. O botão Restaurar padrão no painel só
preenche o formulário e precisa ser seguido de Salvar configurações.

Havia alterações locais anteriores: `container_name: baborace-publico-web` em
`compose.yaml`, nomes abreviados de Victor/Victoria em `deploy/seed.sql` e o arquivo
`compose.yaml.bak-20261028-171453`. Elas continuam preservadas e fora do commit.
As cópias anteriores, o diff preexistente e o backup do banco estão em
`runtime/antes-camera-tempo-real-20261212/`; os backups anteriores continuam em
`runtime/antes-modos-camera-20261211/`. Arquivos com segredos têm permissão 600.
Os arquivos e ajustes anteriores ao teclado estão em
`runtime/antes-teclado-selecao-20261212/`. Não foi necessário migrar nem reiniciar o
banco para esta entrega.
As cópias anteriores ao ajuste da faixa estão em
`runtime/antes-espacamento-comandos-20261212/`, incluindo o diff da infraestrutura
local preexistente.
Não versionar `.env`, configuração SMTP, backups ou tokens.

## Seleção e foco do editor

Os cliques já existiam no código original. Agora há um único handler na barra que
atualiza `posicao_seta_selecao`, move a seta e usa a mesma inserção da tecla S.
O marcador continua podendo estar no meio de um programa ou dentro de repetição.

O bug de Espaço vinha de `habilita_programa` e `habilita_comandos` gravarem ambos
o estado `comandos/programa`. Agora os estados são `programa` e `comandos`, com
foco DOM, destaque por outline e anúncio falado coerentes. Segurar Espaço não
provoca alternâncias repetidas. `focusin` acompanha clique e Tab, sem roubar o
foco de um campo; os antigos handlers de mouseover foram removidos.

O teclado é tratado uma única vez no documento. A/D/S encaminham o foco para
Comandos; setas, Enter e exclusão de blocos para Programação. `preventDefault`
impede que esses atalhos rolem o labirinto quando ele é o alvo original. Campos
preservam digitação, seleção, esquerda/direita e Backspace/Delete nativos.
Direita no fim do contador ou Baixo entram na repetição adjacente ao marcador.
Ctrl/Alt/Meta, composição de texto, Tab e ativação de botões não são interceptados.

O ResizeObserver ainda ajusta a disposição dos blocos, mas só reenquadra a câmera
quando as dimensões da área do jogo mudam. A barra de rolagem da Programação não
deve recentralizar o labirinto. A suíte `editor.cjs` cobre esse caso em tela estreita.

Na correção seguinte, os comandos receberam `top: 4px` e a mesma folga lateral
durante a seleção por teclado. Um espaço final permite afastar também o último
comando do contorno ao rolar até o fim. A linha dos rótulos tem altura explícita,
e a seta mantém sua proporção usando `clientHeight`, que desconta a barra de
rolagem horizontal. O contorno de foco continua sem redimensionar os painéis.

## Infraestrutura

Projeto Compose: `baborace-test`. Volume persistente: `baborace-test_database`.

| Serviço | Implementação | Acesso |
| --- | --- | --- |
| web | PHP 8.4 / Apache / mysqli / msmtp | `127.0.0.1:18096` |
| db | MariaDB 11, banco baboracex | Somente rede interna |
| websocket | Node 22, ws 8.23.2 e mysql2 | Porta interna 9980 |

`ws` foi atualizado para corrigir a vulnerabilidade de esgotamento de memória no
tratamento de mensagens pong; o audit da árvore final não apontou vulnerabilidades.

O Apache do host encaminha `/baborace/`, inclusive `/baborace/ws`, ao container.
Configuração ativa: `/etc/apache2/conf-enabled/baborace.conf`; modelo versionado:
`deploy/apache-host.conf`. Não houve alteração no Apache do host nesta entrega.
O agente tem acesso ao Docker, mas não a sudo sem senha.

HTML, PHP e imagens são montados do checkout, somente para leitura. Alterações
nesses arquivos entram em vigor ao recarregar. Dockerfiles, DDL e WebSocket são
copiados para as imagens e exigem reconstrução. A inicialização do web executa
as migrações antes de iniciar o Apache; falha de DDL impede a inicialização.

O SMTP usa o `/etc/msmtprc` já existente neste host, montado somente para leitura.
O orch3 em `/var/www/html/orch3` foi consultado para entender o fluxo de login;
não foi alterado. Credenciais e outros administradores do orch3 não foram
copiados para o repositório nem adicionados ao BaboRace.

`BABORACE_CONFIG_NOTIFY_TOKEN` é gerado pelo prepare e compartilhado somente pelos
serviços web e websocket. Após confirmar a transação, o PHP envia um POST interno
a `http://websocket:9980/internal/camera` com essa chave. A rota valida a chave e
lê o estado do banco; não aceita configuração enviada por jogadores. Ela não está
publicada no proxy. Em falta do aviso, o Node confere a revisão a cada cinco
segundos enquanto houver jogadores conectados e transmite alterações pelo socket.
Novas conexões recebem a revisão atual. Não há polling por navegador.

O cliente aplica somente revisões maiores que a última recebida. Isso evita que
a resposta HTTP inicial atrasada, uma repetição ou mensagem antiga desfaça uma
mudança. O receptor trata a configuração mesmo enquanto as fantasias carregam.
Mudar a configuração não muda o zoom nem a simulação. As novas margens visuais de
`adaptativo` são simétricas somente no eixo em que o mapa escalado cabe; onde não
cabe, a câmera continua limitada às bordas e obedece ao movimento selecionado.

```bash
docker compose ps
docker compose logs --tail 50 web websocket
docker compose exec -T web php /var/www/baborace/php/migrar.php
```

Não use `docker compose down -v` neste projeto: isso remove o banco persistente.
A instalação do zero, variáveis de ambiente e configuração SMTP estão no README.

## Autenticação, configuração e DDL

Não existe cadastro público. `BABORACE_ADMIN_EMAILS` cria somente contas ausentes;
não reativa contas revogadas nem modifica perfis existentes. Para manutenção pelo
operador do servidor, `php/admin_cli.php autorizar|revogar EMAIL` altera o acesso
e invalida sessões e links anteriores. Exemplo de comando está no README.

Links têm 32 bytes aleatórios, hash SHA-256 no banco e prazo de 30 minutos. GET e
HEAD não os consomem; o usuário confirma por POST com CSRF. O token usa fragmento
na URL e é retirado da barra de endereços pelo JavaScript. Confirmação é atômica e
rejeita uso repetido. Falhas de entrega invalidam o token e geram auditoria.

A sessão administrativa é separada da sessão do jogo, com HttpOnly, SameSite=Lax
e Secure no HTTPS. Perfis, atividade e versão da sessão são conferidos no banco.
Expiração por inatividade: uma hora; prazo absoluto: oito horas. Pedidos de link
são limitados por e-mail e IP, com resposta genérica para e-mails desconhecidos.
As gravações usam CSRF e revisão para evitar sobrescrever uma edição concorrente.

DDL base: `deploy/seed.sql`, aplicado pelo MariaDB somente no volume vazio.
DDL adicional: `sql/migrations/001_admin_camera.sql` e
`002_camera_adaptativa.sql`, aplicados por `php/migrar.php`.
O migrador usa lock e registra versão/checksum em `schema_migrations`. A migração
cria `admin_usuarios`, `admin_magic_tokens`, `admin_limites`, `admin_eventos` e
`configuracoes_camera`. Reaplicar não sobrescreve os valores existentes.
A 002 amplia o enum de prioridade sem modificar a configuração existente.
Para próximas mudanças, crie uma nova migração; não edite arquivos já instalados.

## Arquivos para continuidade

| Arquivo | Responsabilidade |
| --- | --- |
| `html/game.php`, `html/objetos.js`, `html/configuracao_camera.js` | Câmera, zoom, carregamento da configuração e layout |
| `html/game.php`, `html/mod_bloco.js` | Foco, atalhos, seleção por clique e campos dos blocos |
| `html/admin*.php`, `html/admin.js`, `html/admin.css` | Login, confirmação e painel |
| `php/admin.php`, `php/admin_cli.php` | Sessão, autorização, tokens, envio e administração pelo operador |
| `html/configuracoes.php`, `php/configuracao.php` | Leitura pública dos flags e validação no servidor |
| `php/migrar.php`, `sql/migrations/` | Instalação e atualização do esquema |
| `compose.yaml`, `deploy/` | Containers, SMTP e preparação |
| `server/websocket.cjs`, `html/websocketa.js` | Sincronização de jogadores e revisão da configuração; avisos internos autenticados |

O backoffice legado em `php/autophp/` não tem autenticação adequada, não está
publicado e não deve ser exposto. O novo painel cobre as configurações da câmera.

## Verificação e testes

Em 11/12/2026, as seis suítes passaram no ambiente isolado criado do zero.
`smoke.cjs` e `camera.cjs` passaram também pela URL pública após a publicação.
No HTTPS, foram verificados o cookie administrativo Secure/HttpOnly/SameSite,
o bloqueio de gravações anônimas e a ausência de acesso HTTP aos arquivos privados.
Os três serviços ficaram saudáveis, a migração foi reaplicada sem alterações e
o banco público contém somente o administrador autorizado e os seis carrinhos.
Sintaxe PHP/JavaScript/shell, `git diff --check` e `npm audit` passaram.

Em 12/12/2026, as suítes completas passaram novamente, incluindo instalação do
zero com duas migrações e atualização do esquema anterior preservando os valores.
O teste de atualização ao vivo abriu três jogos, com zooms e programas distintos,
e confirmou atualização sem recarga, sem mudança das posições ou do zoom.
Também verificou HTTP inicial atrasado, rejeição de revisão antiga, mensagens
forjadas por jogador, chave interna inválida e recuperação de aviso perdido.
O teste geométrico cobriu seis combinações, dimensões cabendo separadamente e
transições de um pixel ao redor do limite de cada eixo.
Após a publicação, `smoke.cjs` e `camera.cjs` passaram também pelo endereço público,
incluindo a mensagem inicial de configuração no WebSocket e o bloqueio da rota
interna. O aviso PHP → Node foi validado com a chave real, sem alterar valores;
a configuração pública permaneceu idêntica ao snapshot anterior à atualização.

Na entrega de seleção/teclado, `editor.cjs` passou em 1366×768 e 390×844 tanto no
ambiente isolado quanto no endereço público. Verificou clique/setinha/S, Espaço
sem repetição involuntária, caret e seleção em campos, ausência de mudança de foco
por hover, atalhos originados no labirinto, crescimento do programa sem mover a
câmera, repetições, execução e ativação nativa de botões. As seis suítes anteriores
também passaram no ambiente isolado. Não houve reinício dos serviços públicos.

Na correção da faixa, `faixa_comandos.cjs` reproduziu primeiro a sobreposição e
passou depois em seis tamanhos de tela, percorrendo todos os comandos e voltando
à janela larga. `editor.cjs`, `zoom.cjs`, `enquadramento.cjs` e `camera.cjs`
passaram no ambiente isolado. A inspeção visual foi repetida no endereço público
em 1366×768 e 390×844, com WebSocket conectado e um carrinho livre (`babolina4`),
sem usar a sessão de Victor. Capturas e logs estão em `runtime/faixa-comandos-*`.
O projeto de teste foi removido; os serviços públicos não foram reiniciados.

Com Playwright instalado em `runtime/browser`, execute:

```bash
npm install --prefix runtime/browser --no-audit --no-fund playwright@1.56.1
bash testes/administracao.sh
```

O script cria um projeto `baborace-admin-test-*`, banco vazio e SMTP de captura
nas portas locais 18106/18107. Não usa dados nem SMTP de produção. Testa instalação,
login, perfil comum, CSRF, links expirados/usados, logout, revogação, falha de envio,
limites, persistência e idempotência do DDL. Depois executa todas as suítes do jogo.
O trap remove somente os containers, volume e arquivos temporários desse projeto.

| Suíte | Cobertura |
| --- | --- |
| `administracao.cjs` | Banco vazio, autorização, fluxo de e-mail e configurações |
| `camera_ao_vivo.cjs` | Executado pela administração: três jogos, revisões, aviso imediato e recuperação |
| `faixa_comandos.cjs` | Recuo de todos os comandos, seta inteira, foco estável e rolagem em seis tamanhos de tela |
| `editor.cjs` | Clique/setinha, Espaço, campos, foco no mapa, crescimento do editor, repetição e botões em duas telas |
| `camera.cjs` | Seis combinações, oito telas, quatro escalas, margens, bordas e transições por eixo |
| `zoom.cjs` | Controles, centro absoluto, física idêntica e independência entre abas |
| `smoke.cjs` | Dois jogadores, comandos, sincronização, saída e arquivos privados |
| `enquadramento.cjs` | Oito telas, editor, colisões, teclado e comandos |
| `carregamento.cjs` | Imagens lentas/fora de ordem, falhas e recuperação |

As suítes do jogo aceitam `BABORACE_TEST_URL`; selecione carrinhos livres com
`BABORACE_TEST_PLAYER` ou `BABORACE_TEST_PLAYERS`. Elas recusam carrinhos ocupados.
`NODE_PATH` e `CHROME_PATH` permitem ajustar Playwright e Chrome. O teste isolado
usa o endereço local 18106 e o administrador fictício `admin@example.test`.

Capturas e logs de execução ficam em `runtime/`, fora do Git. E-mails reais não
foram disparados pelo agente; o teste de fluxo usa somente SMTP de captura.
A entrega na caixa postal real precisa ser observada no pedido de acesso do usuário.
A conexão SMTP/TLS foi conferida pelo usuário `www-data` do container usando
`msmtp --serverinfo`, sem envio de mensagem.

## Limitações conhecidas

O comando condicional `se` continua indisponível, como na entrega anterior.
As configurações globais chegam às telas conectadas; uma tela offline não recebe
mensagens até voltar a conectar. Se o mapa for menor que a área visível, fica
alinhado ao topo/esquerda no modo `labirinto` e centralizado no eixo correspondente
em `adaptativo`. No modo de centro absoluto, espaço externo ao mapa é intencional.
O zoom não altera o tamanho dos painéis de programação.
