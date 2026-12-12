# BaboRace - Desenvolvido por Victor Pellegrini Mammana - 2021_10_16
Durante quase 8 anos realizei oficinas de programação de jogos de computador usando o Scratch.

Não há dúvidas de que o Scratch é uma ferramenta fenomenal para estudantes do ensino fundamental. A ferramenta é simples o bastante
para iniciantes e complexa o suficiente para especialistas, permitindo realizar projetos bem sofisticados.

Ao mesmo tempo, pude observar as principais barreiras para os estudantes, principalmente no que se refere às atividades remotas. Essas barreiras ficam praticamente intransponíveis no caso de pessoas com deficiência visual, pela própria concepção de interação do Scratch. 

Para as atividades educacionais do Cemaden Educação, a falta de uma alternativa inclusiva prejudica a integração das pessoas com deficiência visual nas oficinas. 

Na nossa concepção as oficinas devem ser totalmente inclusivas.

O fato do Scratch não ser colaborativo (todos programando na mesma página), criou a necessidade de fazer "time sharing" no compartilhamento das telas durante as lives, prejudicando o atendimento.

O BaboRace é um jogo tipo Arcade, interativo, multi-player, completamente baseado em programação procedural, sem o uso do mouse.

O Baborace está sempre em tempo de execução e é projetado para que a criança não precise usar o mouse para poder programar seu personagem.

## Ambiente de teste neste servidor

O [handoff da sessão](HANDOFF.md) registra as correções, a infraestrutura em uso,
os resultados dos testes e as limitações conhecidas para continuar o trabalho.

O ambiente usa Docker Compose, PHP/Apache, MariaDB e um serviço WebSocket.
O banco fica em um volume exclusivo, inicializado com os seis carrinhos do projeto.
As credenciais locais ficam em `.env`, fora do Git. Antes da primeira execução,
configure o envio de e-mail e o administrador conforme a seção de instalação.

```bash
cd /srv/baborace
bash deploy/prepare.sh
```

O aplicativo fica em `http://127.0.0.1:18096/baborace/`. Para publicar no Apache
existente em `https://host.simserv.com.br/baborace/`:

```bash
sudo bash /srv/baborace/deploy/publish-apache.sh
```

O script instala apenas a rota `/baborace/`, valida a configuração e recarrega o
Apache. A conexão WebSocket usa o mesmo domínio e HTTPS. O banco não expõe uma
porta no servidor; os arquivos administrativos antigos não são publicados.

Para testar, escolha um carrinho, clique em um comando no topo, edite seu valor
na área de programação e pressione Enter. Para testar com duas pessoas, escolha
carrinhos diferentes. Clicar num comando seleciona esse comando na setinha da
barra e o insere em **Inserir aqui**; pressionar S em seguida repete a mesma escolha.

| Tecla | Ação |
| --- | --- |
| Espaço | Alterna o foco entre a seleção de comandos e a Programação. O painel ativo fica com contorno amarelo. |
| A / D | Seleciona o comando anterior / seguinte na barra superior. |
| S | Insere o comando selecionado no marcador atual. |
| ↑ / ↓ | Move o marcador de inserção na Programação. |
| → | Edita o valor do próximo bloco; no fim do contador de uma repetição, entra nela. |
| ← | Sai da repetição para o bloco que a contém, quando o foco está no painel. |
| Enter | Executa o programa. |
| Delete / Backspace | Apaga o bloco depois do marcador, quando o foco está fora de um campo. |

Esses atalhos também são encaminhados ao editor quando o labirinto está com foco,
sem provocar rolagem nativa do mapa. A/D/S atuam na seleção de comandos e as setas
na Programação. A rodinha e as barras de rolagem continuam disponíveis para
explorar o mapa. O crescimento do programa, inclusive a aparição de sua barra de
rolagem, não reenquadra o labirinto.

Dentro dos campos, digitação, esquerda/direita, seleção e exclusão de caracteres
continuam normais; A/D/S não inserem comandos enquanto se edita um valor. Espaço
sai do campo para a seleção de comandos, sem adicionar espaços ao número.
Ctrl/Alt/Meta e Tab mantêm o comportamento nativo. Em botões como zoom, Ajuda e
Sair, Espaço e Enter continuam ativando o botão. Passar o mouse sobre um painel
não muda o foco: use clique, Tab, Espaço ou os atalhos do editor.

O tabuleiro possui uma área própria de rolagem, separada do editor. Em janelas
estreitas, o editor aparece abaixo do jogo. As barras de rolagem permitem acessar
todas as bordas do mapa; o acompanhamento automático respeita os limites dessa
área. O comando condicional `se` ainda não está implementado nesta versão.

Os controles **−**, **+** e **100%**, no canto superior direito da área do jogo,
ajustam apenas o labirinto entre 25% e 200%, em passos de 25%. O carrinho do
usuário daquela tela permanece visível ao mover-se, mudar o zoom ou redimensionar
a janela. Os painéis de programação mantêm o tamanho, e cada tela tem seu próprio
zoom. O botão **100%** restaura a escala original. Uma nova página começa em 100%.

O padrão acompanha o carrinho até atingir uma borda do mapa, mostrando o máximo
do labirinto. Se o mapa couber inteiro em um eixo, fica alinhado ao início desse
eixo (esquerda ou topo). O espaço restante à direita ou embaixo é inevitável.
A rolagem manual continua disponível; o acompanhamento retorna quando o carrinho
se move, o zoom muda ou a janela é redimensionada.

## Administração e modos da câmera

Abra [a administração](https://host.simserv.com.br/baborace/html/admin.php), também
disponível na página de escolha dos carrinhos. Neste servidor, somente
`vpmammana@gmail.com` está autorizado. Solicite o link por e-mail, abra-o e confirme
a entrada. Ele vale por 30 minutos e permite uma única entrada. Não há senha nem
cadastro público de administradores; escolher um carrinho não concede acesso.

O painel permite combinar duas opções:

| Opção | Valores e comportamento |
| --- | --- |
| Movimento da câmera | **Acompanhar o carrinho** ou **Rolar ao chegar à margem**. No segundo modo, o carrinho se move dentro da tela e o mapa começa a rolar ao alcançar a faixa configurada. |
| Prioridade do enquadramento | **Prender o labirinto às bordas**, **Manter o carrinho sempre no centro** ou **Centralizar por eixo quando couber**. A prioridade do carrinho permite espaço externo ao mapa e prevalece sobre o movimento por margem. |
| Margens horizontal e vertical | De 0% a 40% da largura e altura visíveis da área do jogo. Padrão: 10% em cada eixo. O carrinho só entra na faixa ao atingir o limite do mapa; em telas muito pequenas a faixa diminui para caber o carrinho inteiro. |

**Centralizar por eixo quando couber** avalia a largura e a altura separadamente,
considerando o zoom e o espaço efetivo do jogo, sem os painéis. Se a largura do mapa
couber inteira, ela fica centralizada horizontalmente; se a altura ultrapassar o
espaço, a câmera rola verticalmente respeitando os limites do mapa. O inverso também
vale. Se couber nos dois eixos, o mapa inteiro fica centralizado. Onde houver
rolagem, continuam valendo o movimento e as margens escolhidas.

**Salvar configurações** grava os valores no banco e atualiza automaticamente os
jogos conectados pelo WebSocket, sem recarregar, reiniciar o programa ou alterar o
zoom. **Restaurar padrão** preenche o formulário; é preciso salvar para efetivar.
As opções são globais, mas cada tela acompanha apenas o próprio carrinho.
Após instalar esta versão, recarregue uma vez as páginas que ainda usam o código
anterior. Nas próximas mudanças pelo painel, a aplicação é automática.

Depois do commit no banco, o PHP avisa o serviço WebSocket por uma rota interna
autenticada. O serviço lê a configuração salva e transmite sua revisão. Clientes
ignoram revisões antigas ou repetidas, inclusive uma resposta HTTP de inicialização
que chegue atrasada. Novas conexões recebem a configuração vigente. Se o aviso
interno falhar, o serviço recupera a mudança em até cerca de cinco segundos com o
banco disponível; não há consultas periódicas de configuração por navegador.

## Instalar do zero e atualizar o DDL

Requisitos: Docker com Compose, Python 3 e um servidor SMTP. Os testes usam
`!override` no Compose, validado aqui na versão 2.29.7. O jogo usa o caminho
`/baborace/`.

1. Clone o repositório e entre no diretório. Execute `bash deploy/prepare.sh` uma
   primeira vez para gerar senhas aleatórias em `.env`; o script para com uma
   orientação se o SMTP ainda não estiver configurado.
2. Use [deploy/msmtprc.example](deploy/msmtprc.example) como modelo para
   `runtime/msmtprc`, preenchendo o servidor, remetente e credencial SMTP. O arquivo
   deve ser legível pelo usuário `www-data` do container (UID/GID 33), sem acesso
   público: proprietário `root`, grupo 33, permissão 640 são uma opção.
3. Edite `.env`: configure `BABORACE_PUBLIC_URL`, `BABORACE_MAIL_FROM`,
   `BABORACE_ADMIN_EMAILS` e `BABORACE_MSMTP_CONFIG`. O caminho SMTP pode ser
   absoluto ou relativo ao repositório. [.env.example](.env.example) documenta as
   variáveis. Mantenha `.env` com permissão 600 e as credenciais fora do Git.
   `deploy/prepare.sh` gera também `BABORACE_CONFIG_NOTIFY_TOKEN`, a chave privada
   compartilhada entre PHP e WebSocket; ela não é enviada aos navegadores.
4. Execute `bash deploy/prepare.sh` novamente. Para uso apenas local, defina
   `BABORACE_PUBLIC_URL=http://127.0.0.1:18096/baborace`; para publicação, use a URL
   HTTPS e configure o proxy Apache.

O DDL de instalação é composto por [deploy/seed.sql](deploy/seed.sql), que cria as
seis tabelas e os carrinhos originais em um volume vazio, e pelas migrações em
[sql/migrations](sql/migrations). O serviço web executa `php/migrar.php` antes de
iniciar o Apache, tanto na instalação quanto nas atualizações. A migração 001 cria
usuários administrativos, links, limites de solicitações, auditoria e configurações.
A migração 002 acrescenta a prioridade `adaptativo`, preservando os valores salvos.
`schema_migrations` registra a versão e o SHA-256 de cada arquivo aplicado. Não
altere migrações já aplicadas: acrescente um novo arquivo numerado. O DDL é
reexecutável e não apaga configurações nem dados dos jogadores.

Os e-mails em `BABORACE_ADMIN_EMAILS` só criam contas ausentes no primeiro acesso
do migrador. Reiniciar não reativa contas revogadas nem promove contas existentes.
Para manutenção explícita pelo operador do servidor:

```bash
docker compose exec -T web php /var/www/baborace/php/migrar.php
docker compose exec -T web php /var/www/baborace/php/admin_cli.php autorizar email@example.com
docker compose exec -T web php /var/www/baborace/php/admin_cli.php revogar email@example.com
```

Autorizar ou revogar invalida sessões e links anteriores daquela conta. A sessão
administrativa expira após uma hora de inatividade ou oito horas desde a entrada.
Toda gravação exige sessão administrativa ativa e proteção CSRF. GET/HEAD não
consomem links; o token vai no fragmento da URL, fora dos logs HTTP, e somente seu
hash fica no banco. O envio aceita até três pedidos por e-mail em dez minutos.

Neste servidor, o container lê `/etc/msmtprc` somente para leitura, usando o SMTP
já configurado para o orch3. O orch3 e sua lista de administradores não são alterados.
Falhas de envio ficam em `admin_eventos` com `evento = 'link_solicitado'` e
`sucesso = 0`, além dos logs do serviço. A tela de solicitação apresenta a mesma
resposta para e-mails autorizados e desconhecidos.

```bash
docker compose ps
docker compose logs --tail 50 web websocket
docker compose stop
docker compose start
```

O teste `testes/smoke.cjs` requer Playwright e Chrome; usa o endereço local por
padrão, ou `BABORACE_TEST_URL` para outro endereço. `CHROME_PATH` permite escolher
outro executável. Não execute esse teste durante uma sessão de jogo: ele utiliza
os carrinhos `victor` e `victoria`.
`BABORACE_TEST_PLAYERS=apelido1,apelido2` permite escolher outros carrinhos livres.
O teste recusa iniciar quando algum desses carrinhos está ocupado.

`testes/enquadramento.cjs` verifica oito tamanhos de janela, as bordas do mapa,
rolagem, colisão, comandos e edição por teclado. `testes/carregamento.cjs` verifica
imagens lentas, falhas de download e recuperação. Ambos aceitam
`BABORACE_TEST_PLAYER` (padrão: `babolina4`) e `BABORACE_TEST_URL`.

`testes/zoom.cjs` verifica a escala visual, a centralização nas bordas, os painéis
fixos, colisões e a independência de duas abas com jogadores diferentes. Aceita
`BABORACE_TEST_PLAYERS` (padrão: `babolina2,babolina3`) e `BABORACE_TEST_URL`.
Para preparar e executar no servidor atual:

```bash
npm install --prefix runtime/browser --no-audit --no-fund playwright@1.56.1
NODE_PATH=/srv/baborace/runtime/browser/node_modules node testes/zoom.cjs
```

`testes/camera.cjs` verifica as seis combinações dos modos, margens em cada
direção, oito janelas, quatro escalas, bordas e mapas menores que a área visível.
Inclui largura e altura cabendo separadamente e transições a um pixel do limite.
Aceita `BABORACE_TEST_PLAYER` e `BABORACE_TEST_URL`.

`testes/editor.cjs` verifica clique e setinha, inserção por S, alternância por
Espaço, edição numérica, atalhos com o labirinto em foco, programa crescendo sem
mover a câmera, repetições e botões. Cobre 1366×768 e 390×844, aceita as mesmas
variáveis de jogador/endereço e não utiliza carrinhos ocupados.

`testes/faixa_comandos.cjs` verifica todos os comandos com A/D, alternância por
Espaço e redimensionamento em seis tamanhos de janela, com barras de rolagem
visíveis. Confere que os blocos ficam afastados do contorno de foco e que a seta
inteira cabe acima da rolagem, preservando fonte de 20 px e faixa de 64 px.

Para validar **instalação do zero, administração e todas as regressões do jogo**:

```bash
bash testes/administracao.sh
```

O script requer Playwright no `NODE_PATH` e Chrome no `CHROME_PATH` (padrão
`/opt/google/chrome/chrome`). Usa as portas locais 18106 e 18107, um projeto Compose
exclusivo, banco vazio e SMTP de captura que não envia mensagens reais. Valida
perfis, CSRF, login, expiração, uso único, logout, revogação, falha de envio,
limites de pedidos, persistência, atualização do esquema anterior e reaplicação do
DDL. `camera_ao_vivo.cjs`, chamado pela suíte administrativa, verifica três jogos
abertos, zoom independente, mensagens forjadas, revisões fora de ordem e recuperação
de aviso perdido. Depois o script executa as sete
suítes do jogo. Ao terminar, remove somente seu ambiente e volume de teste.

## Reverter o espaçamento da faixa de comandos

A correção fica no branch `codex/espacamento-faixa-comandos`, tag
`entrega/faixa-comandos-20261212`. O ponto anterior é
`rollback/antes-espacamento-comandos-20261212` (seleção e teclado).

```bash
git revert entrega/faixa-comandos-20261212
```

Recarregue o jogo. Não é necessário reiniciar os serviços. O recuo de 4 px mantém
os blocos fora do contorno amarelo, inclusive ao selecionar o último comando.
A seta usa a altura disponível acima da barra de rolagem horizontal.

## Reverter a seleção e o teclado

Depois de reverter o espaçamento acima, pode-se desfazer a entrega de teclado.

A entrega fica no branch `codex/teclado-e-selecao-de-blocos`, tag
`entrega/teclado-selecao-20261212`. O ponto anterior é
`rollback/antes-teclado-selecao-20261212` (câmera em tempo real e por eixo).

```bash
git revert entrega/teclado-selecao-20261212
```

Recarregue o jogo depois. Esta mudança afeta somente a interface, testes e
documentação; não exige migração, reconstrução Docker nem reinício dos serviços.
Os ajustes locais de Compose/seed e os dados do banco são preservados.

## Reverter a atualização em tempo real e o terceiro enquadramento

Depois de reverter os ajustes de teclado, pode-se também desfazer a entrega anterior.

A entrega fica no branch `codex/camera-tempo-real-e-eixos`, na tag
`entrega/camera-tempo-real-eixos-20261212`. A versão anterior, com dois modos de
prioridade e administração, está marcada por
`rollback/antes-camera-tempo-real-20261212`. Para voltar:

```bash
bash deploy/revert-camera-admin.sh
```

O script cria um commit de reversão e reconstrói os serviços. Preserva os ajustes
locais de `compose.yaml` e `deploy/seed.sql` usando um stash temporário; interrompe
se houver outros trabalhos pendentes. A opção `--sem-reiniciar` permite reverter
somente o código. Em um checkout limpo, o equivalente é
`git revert entrega/camera-tempo-real-eixos-20261212`, seguido da reconstrução Docker.

Recarregue o jogo depois. As tabelas novas permanecem no banco para preservar os
dados. Se a prioridade salva for `adaptativo`, o script a troca por `labirinto`,
compatível com a versão anterior, preservando movimento e margens. Os demais
valores salvos são mantidos. Não remova o volume.
O serviço WebSocket reinicia e jogadores conectados precisam entrar novamente.

A entrega anterior continua no branch `codex/modos-camera-configuracao`, tag
`entrega/camera-administracao-20261211`. Depois de reverter a entrega atual,
o script restaurado passa a reverter aquela entrega anterior, até
`rollback/antes-modos-camera-20261211`.

## Histórico: reverter a mudança original de zoom

A versão anterior está marcada por `rollback/antes-zoom-20261211`. A entrega do
zoom fica em um único commit, marcado por `entrega/zoom-local-20261211`, no branch
`codex/zoom-local-do-labirinto`. Depois de desfazer a entrega de administração e
modos da câmera, também é possível desfazer o zoom:

```bash
git revert entrega/zoom-local-20261211
```

Depois, recarregue as páginas do jogo. O banco e os ajustes locais de infraestrutura
não fazem parte desse commit. **100%** restaura apenas a escala visual; o comando
Git acima restaura também o comportamento de câmera anterior.

## Retirar a publicação

Para retirar apenas a publicação: `sudo a2disconf baborace`, depois
`sudo apache2ctl configtest && sudo systemctl reload apache2`. Os dados persistem
no volume Docker; não use `docker compose down -v` se quiser preservá-los.

