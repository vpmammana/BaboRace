# Handoff do BaboRace

Estado em 11 de dezembro de 2026. O aplicativo está disponível para testes em
https://host.simserv.com.br/baborace/. Esta entrega reúne o ambiente de execução,
as correções no carregamento das fantasias, o ajuste do enquadramento do tabuleiro
e o zoom local centrado no carrinho de cada jogador.

## Repositório e branch

- Diretório neste servidor: `/srv/baborace`.
- Origem: `https://github.com/vpmammana/baborace.git`.
- Base desta mudança: `9fa4d447aae0628604e51e617b01676282d771c7`, no branch
  `codex/ambiente-teste-e-enquadramento`.
- Branch do zoom: `codex/zoom-local-do-labirinto`.
- Ponto de retorno anterior ao zoom: `rollback/antes-zoom-20261211`.
- Commit da entrega do zoom: tag `entrega/zoom-local-20261211`.

O usuário pediu zoom independente dos painéis e do outro jogador, centrado no
carrinho local, com possibilidade de voltar à versão anterior. A mudança de zoom
fica em um único commit. O `main` permanece em `bddbb50`; esta entrega não inclui
merge. Consulte `git log -1` e `git status --short --branch` na próxima sessão.

Já existiam ajustes locais em `compose.yaml` (nome do container web) e
`deploy/seed.sql` (nomes dos jogadores), além de
`compose.yaml.bak-20261028-171453`. Eles foram preservados e não fazem parte do
commit de zoom. Há uma cópia local dos arquivos anteriores e do diff preexistente
em `runtime/antes-zoom-20261211/`.

Para desfazer somente o zoom, execute `git revert entrega/zoom-local-20261211` e
recarregue as páginas do jogo. Esse procedimento restaura a câmera anterior,
mantendo os dados do banco e os ajustes locais de infraestrutura. O botão 100%
da interface restaura apenas a escala visual.

## Ambiente em funcionamento

O projeto Docker Compose se chama `baborace-test`. Na última conferência, os três
serviços estavam em execução e saudáveis:

| Serviço | Implementação | Acesso |
| --- | --- | --- |
| `web` | PHP 8.4 e Apache com mysqli | `127.0.0.1:18096` |
| `db` | MariaDB 11, banco `baboracex` | Rede interna do Compose |
| `websocket` | Node.js 22, ws e mysql2 | Porta interna 9980 |

O Apache do host encaminha `/baborace/` para o serviço web. A configuração está
ativada em `/etc/apache2/conf-enabled/baborace.conf`, com origem versionada em
`deploy/apache-host.conf`. O WebSocket usa `/baborace/ws` no mesmo domínio,
inclusive por HTTPS. O endereço local é `http://127.0.0.1:18096/baborace/`.

As credenciais estão somente no `.env` local, ignorado pelo Git, com permissão
600. O banco usa o volume persistente `baborace-test_database`. O seed é aplicado
somente na criação de um volume vazio e contém os seis carrinhos do projeto.
`runtime/` também é ignorado pelo Git e contém capturas dos testes.

O HTML, o PHP e as imagens são montados diretamente do checkout; mudanças nesses
arquivos entram em vigor ao recarregar a página. Alterações no servidor WebSocket
ou nas imagens Docker exigem reconstruir o serviço correspondente. A inicialização
do WebSocket libera os carrinhos no banco e interrompe sessões anteriores.

Comandos de operação a partir de `/srv/baborace`:

```bash
docker compose ps
docker compose logs --tail 50 web websocket
```

Para preparar outro ambiente, use `bash deploy/prepare.sh`. Para instalar a rota
no Apache deste host, use `sudo bash deploy/publish-apache.sh`; ela já está
instalada. Nesta sessão o agente teve acesso ao Docker, mas não a sudo sem senha.
O comando `docker compose down -v` remove os dados persistentes e não deve ser
usado para uma reinicialização comum.

## Correções entregues

- **Execução e publicação:** Compose, imagens Docker, seed isolado e proxy Apache.
  As rotas publicadas cobrem o jogo, suas imagens e os endpoints necessários;
  arquivos administrativos antigos, SQL e credenciais não são publicados.
- **Integração:** conexão PHP configurada por ambiente, redirecionamentos relativos,
  cookies de sessão e WebSocket no mesmo domínio. O servidor valida a sessão antes
  de retransmitir posições e libera o carrinho ao encerrar a conexão.
- **Fantasias:** o início da animação aguarda o carregamento e a decodificação das
  imagens. A ordem das fantasias não depende da ordem dos downloads, e posições
  recebidas durante o carregamento são preservadas. Falhas exibem uma mensagem com
  nova tentativa e liberam o carrinho.
- **Tabuleiro:** `#area_jogo` controla a rolagem, considerando o espaço ocupado
  pelo editor. A câmera respeita os limites do mapa; o redimensionamento não
  reposiciona o tabuleiro arbitrariamente. Em janelas estreitas o editor fica
  abaixo do jogo. O mapa continua com 3000 por 3000 pixels e pode ser percorrido
  pelas barras de rolagem.
- **Zoom local:** botões −, + e 100%, com escala de 25% a 200% em passos de 25%.
  Somente `#principal` recebe a transformação visual. `#superficie_jogo` representa
  o tamanho escalado e inclui meia tela de margem externa, permitindo centralizar
  o carrinho até nos cantos. A câmera acompanha `controle.central`, definido pelo
  usuário daquela página. Zoom e câmera não são enviados pelo WebSocket nem
  compartilhados entre abas. Coordenadas, dimensões da simulação e colisões
  permanecem nas unidades originais. O zoom reinicia em 100% em uma nova página.
- **Programação:** blocos dimensionados pela área efetiva do editor, inserção e
  edição por teclado corrigidas, campos numéricos validados e proteção contra
  execução duplicada por Enter rápido. Ajuda e saída funcionam pelo teclado.

Arquivos principais para continuar o trabalho:

| Arquivo | Responsabilidade |
| --- | --- |
| `html/game.php` | Layout, controles de zoom, inicialização, teclado e redimensionamento |
| `html/objetos.js` | Fantasias, posições, limites dos objetos, escala visual e câmera |
| `html/mod_bloco.js` | Editor, blocos e execução dos comandos |
| `html/usuarios.js` e `html/websocketa.js` | Sessão e comunicação do navegador |
| `php/conexao.php` e endpoints em `php/` | Banco, login e dados do jogo |
| `server/websocket.cjs` | Comunicação entre jogadores e encerramento das sessões |
| `compose.yaml` e `deploy/` | Ambiente de execução e publicação |

## Validação realizada

As quatro suítes passaram em 11 de dezembro de 2026, usando Chrome e Playwright.
`smoke.cjs` e `zoom.cjs` passaram pelo endereço público; `enquadramento.cjs` e
`carregamento.cjs` passaram pelo endereço local.

- `testes/smoke.cjs`: entrada de dois jogadores, imagens, execução de comandos,
  sincronização das posições, recarga, saída e liberação dos carrinhos. Também
  verifica bloqueio de arquivos privados e entrada inválida na busca de usuário.
- `testes/carregamento.cjs`: imagens com atrasos de 3,5 a 5,5 segundos, downloads
  fora de ordem, preservação da posição e recuperação após falha de imagem.
- `testes/enquadramento.cjs`: quatro cantos e centro do mapa, rolagem manual,
  redimensionamento, separação do editor, colisão com a parede esquerda, comandos
  básicos, repetição, edição por teclado, entrada inválida, ajuda e saída.
- `testes/zoom.cjs`: escala de paredes e carrinhos, painéis fixos, centralização
  nos quatro cantos e no centro em oito tamanhos de janela, retorno a 100%,
  controles pelo teclado, colisões em escalas diferentes e independência entre
  zoom e câmera de dois jogadores em abas do mesmo navegador. A execução pública
  incluiu barras de rolagem visíveis. As colisões tiveram resultados idênticos em
  25%, 100% e 200%.

O teste de enquadramento da entrega anterior passou também pelo endereço público,
nas resoluções
1366×768, 1920×1080, 1024×768, 800×600, 390×844, 320×568, 844×390 e 3840×2160.
As capturas estão em `runtime/enquadramento-*.png` neste servidor.
As capturas do zoom estão em `runtime/zoom-jogador-1.png`,
`runtime/zoom-jogador-2.png` e `runtime/zoom-celular.png`.

As verificações de sintaxe dos arquivos PHP/JavaScript alterados e
`git diff --check` passaram.

Para reproduzir no ambiente atual:

```bash
cd /srv/baborace
npm install --prefix runtime/browser --no-audit --no-fund playwright@1.56.1
NODE_PATH=/srv/baborace/runtime/browser/node_modules BABORACE_TEST_PLAYERS=babolina2,babolina3 node testes/smoke.cjs
NODE_PATH=/srv/baborace/runtime/browser/node_modules BABORACE_TEST_PLAYER=babolina node testes/carregamento.cjs
NODE_PATH=/srv/baborace/runtime/browser/node_modules BABORACE_TEST_PLAYER=babolina4 node testes/enquadramento.cjs
NODE_PATH=/srv/baborace/runtime/browser/node_modules node testes/zoom.cjs
```

Esses comandos usam Playwright em `runtime/browser/` e o Chrome
em `/opt/google/chrome/chrome`. Em outro ambiente, instale Playwright e ajuste
`NODE_PATH` e `CHROME_PATH`. Os testes recusam iniciar se os carrinhos escolhidos
estiverem ocupados. Escolha carrinhos livres e execute as suítes em sequência.

## Limitações e continuidade

O comando condicional `se` já não tinha implementação no código original. A
inserção agora informa que o comando está indisponível, tanto pelo mouse quanto
pelo teclado. Implementá-lo permanece um trabalho separado.

A rolagem manual permite inspecionar o mapa; o próximo movimento do carrinho,
ajuste de zoom ou redimensionamento volta a centralizar a câmera no carrinho local.

O usuário relatou primeiro um erro no carregamento das fantasias e depois parte
do tabuleiro escondida à esquerda. Ambos foram corrigidos e cobertos pelos testes
descritos acima. Ainda cabe confirmar a experiência no navegador do usuário; se
houver novo relato, reproduzir o tamanho da janela, o carrinho e a sequência de
comandos antes de alterar a câmera novamente.
