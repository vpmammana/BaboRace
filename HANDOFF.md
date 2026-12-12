# Handoff — física compartilhada do BaboRace, 12/12/2026

## Entrega e isolamento

O branch `codex/fisica-compartilhada` está no worktree `/srv/baborace-fisica`.
Partiu de `ac0bb748436c2ad6215b3573a72fe3dc9e250dd9`, marcado por
`rollback/antes-fisica-compartilhada-20261212`. A entrega usa a tag
`entrega/fisica-compartilhada-20261212` (commit `4c37576`). A atualização do bloco
loop usa `entrega/loop-20261212`; o ponto de retorno desta atualização é
`rollback/antes-loop-20261212`, também em `4c37576`.

## Atualização: loop sem contador

**loop (sempre)** aparece junto de repete na faixa superior e aceita comandos
internos, sem campo numérico. Com o marcador antes do loop, seta à direita entra
diretamente; seta à esquerda sai para o nível anterior. Clique e A/D/S inserem o
bloco como os demais. Enter inicia ou interrompe; segurar Enter não provoca
reinícios. A ajuda do jogo e o README descrevem o uso.

No servidor, o compilador gera uma volta relativa para o início do corpo, em vez
de expandir repetições ilimitadas. Mantém 256 blocos, 8 níveis e 10000 instruções
compiladas como limites de tamanho, mas não limita quantas voltas um loop executa.
A volta não acrescenta uma pausa aos ciclos de 300 ms. Loop vazio ou contendo
somente repetições de zero vezes recebe uma espera, permitindo interrupção e
avanço da física e dos outros jogadores. Saltos internos não são comandos aceitos
pela API. O status do programa sinaliza execução contínua, sem total finito.

O modo original do ambiente experimental também executa loops, com memória
constante. Programas com loop guardam os valores ao iniciar; editar/apagar os
blocos não altera a execução atual. Enter cancela sem reiniciar automaticamente.
Um loop alcançado não deixa executar comandos seguintes. Sair, desconectar no
modo compartilhado ou mudar a configuração física interrompe o programa.

Não há mudança de DDL. A atualização exige reconstruir somente o serviço
WebSocket experimental e recarregar as páginas. A reversão da tag
`entrega/loop-20261212`, seguida da mesma reconstrução, remove apenas esse comando.
O checkout antigo em `/srv/baborace` continua sem o loop.

O checkout original `/srv/baborace` continua no branch
`codex/espacamento-faixa-comandos`, no mesmo commit `ac0bb74`. O projeto Compose
original `baborace-test`, a porta 18096 e o volume `baborace-test_database` não
foram alterados. Permanecem seus ajustes locais anteriores: `container_name` em
`compose.yaml`, nomes abreviados em `deploy/seed.sql` e o backup
`compose.yaml.bak-20261028-171453`. Não sobrescrever nem incluir esses ajustes em
outro commit. A história das entregas anteriores está nas tags e no HANDOFF
anterior, por exemplo `git show entrega/faixa-comandos-20261212:HANDOFF.md`.

`main` permanece em `bddbb50fbc6297abc0c88fac7d1cc7a43a44ac2b`. Foram ativadas
proteções no GitHub: mudanças por pull request, aplicáveis também a administradores,
bloqueio de force push e exclusão, e exigência de resolver conversas. Não há
aprovação independente obrigatória (zero aprovações), permitindo ao proprietário
integrar seu próprio PR. Não há verificações de CI obrigatórias configuradas.
Um merge deliberado de PR continua sendo possível; o branch não se integra sozinho.

## Ambiente experimental preparado

| Recurso | Valor |
| --- | --- |
| Checkout | `/srv/baborace-fisica` |
| Projeto Compose | `baborace-fisica` |
| Volume persistente | `baborace-fisica_database` |
| Acesso local no servidor | `http://127.0.0.1:18116/baborace/` |
| Rota pública preparada | `https://host.simserv.com.br/baborace-fisica/` |
| Administração | `/baborace-fisica/html/admin.php`, após publicar |
| Administrador autorizado | somente `vpmammana@gmail.com` |
| Modo no ambiente experimental | `servidor` |
| Modo padrão de instalação/atualização | `local` |

O ambiente está iniciado com banco próprio, senhas novas em `.env` (600) e SMTP
montado de `/etc/msmtprc` somente para leitura. Não foram enviados e-mails reais
nos testes. O SMTP e os administradores do orch3 não foram alterados.

**A rota pública já está habilitada**, verificada nesta atualização pela resposta
200 no Apache do host. Para reinstalar a publicação, o script deve ser executado
pelo operador (o agente não tem sudo sem senha):

```bash
sudo bash /srv/baborace-fisica/deploy/publish-apache.sh
```

Ele instala somente `/etc/apache2/conf-available/baborace-fisica.conf`, valida a
configuração, habilita a rota nova e recarrega o Apache. Mantém `baborace.conf` e
`/baborace/`. O proxy reescreve os cookies para `/baborace-fisica/` e o redirect
inicial, e encaminha o WebSocket ao serviço experimental. A variável
`BABORACE_PUBLIC_URL` local já contém a URL pública nova para os links de login.
A configuração de proxy foi testada em outro Apache temporário, na porta 18118,
sem alterar o Apache do host.

Comandos de manutenção, sempre dentro deste worktree:

```bash
cd /srv/baborace-fisica
docker compose -p baborace-fisica ps
docker compose -p baborace-fisica logs --tail 50 websocket web
docker compose -p baborace-fisica up -d --build --wait --wait-timeout 180
```

HTML/PHP/imagens são bind mounts. O motor Node, o mapa e o DDL são copiados para
as imagens: mudanças neles exigem reconstrução. Reiniciar o Node reinicia posições,
interrompe programas e libera jogadores; configurações e perfis persistem no banco.
Não publicar credenciais, `.env`, tokens, configuração SMTP ou arquivos de runtime.

## Funcionamento

- `server/physics.cjs`: Planck 1.4.2, mundo de 100 × 100 unidades, passo fixo de
  1/60 s, paredes do JSON existente e limites externos. Corpos dinâmicos com CCD,
  massa explícita, resistência, atrito, elasticidade e rotação opcional.
- Todos os objetos registrados participam do mundo. Um jogador desconectado deixa
  seu objeto parado, ainda sujeito a impactos dos outros. Ao desconectar, seu
  programa e sua velocidade são interrompidos.
- `server/physics-service.cjs`: configuração versionada e leitura consistente do
  banco. Envia estados a até 20 Hz em movimento, extras no início dos contatos e
  uma atualização por segundo em repouso. Uma identificação de mundo e sequências
  distinguem estados antigos, reinicializações e mudanças de perfil.
- O navegador envia uma árvore de comandos validada. O servidor executa Fx, Fy,
  posicionamento X/Y, freio, espera e repetições, a cada 300 ms. Valores ficam
  congelados ao iniciar; editar o programa afeta a próxima execução. O condicional
  `se` continua sem implementação. Há limites de 256 blocos, 8 níveis, 100
  repetições por bloco, 1000 ciclos de espera e 10000 instruções compiladas.
  O bloco `loop` repete indefinidamente até interromper o programa.
- Fx/Fy são impulsos calibrados aproximadamente para o comportamento anterior a
  60 FPS. Velocidade limitada a 30 unidades/s. Freio acrescenta amortecimento por
  um ciclo. Interromper programa cancela instruções futuras e mantém a inércia.
- Posicionar procura o ponto livre mais próximo numa vizinhança de até 12 unidades;
  não sobrepõe paredes nem outros objetos. Se não houver espaço, interrompe o
  programa e informa o destino ocupado.
- O cliente não resolve colisões. `html/fisica_compartilhada.js` interpola estados
  com atraso visual de aproximadamente 100 ms, sem extrapolação. Usa sequência,
  época e marca de salto para não desenhar trajetórias através das paredes durante
  teleportes. Câmera e zoom continuam independentes em cada tela.
- Reconexão automática reautentica o jogador, recupera o estado atual e não repete
  o programa interrompido. Mensagens de posição do cliente são ignoradas no modo
  compartilhado. Há limites de 32 KiB por mensagem, 64 mensagens pendentes por
  conexão, 80 mensagens/s recebidas e 64 KiB no buffer de envio.
- `html/admin_fisica.php` usa o login administrativo existente, CSRF e revisão
  otimista. Permite mudar modo, criar/editar perfis e associá-los aos objetos.
  `php/fisica.php` notifica a rota interna autenticada; o Node recupera notificações
  perdidas consultando a revisão a cada cinco segundos enquanto há jogadores.
- Mudar modo ou perfil interrompe os programas e zera velocidades. Preserva posições
  quando há espaço; reposiciona corpos que não cabem. Se o servidor não puder
  aplicar uma configuração, mantém o mundo anterior e o painel informa a pendência.
  Conferir os logs e corrigir dimensões/perfis ou selecionar Original.
- Os corpos são retângulos, círculos ou polígonos convexos anti-horários de 3 a 8
  vértices. Imagens não definem massa nem colisão. Fantasias se ajustam ao perfil
  mantendo a proporção. Não há extração automática de contorno nem upload novo de
  imagens; usam-se as fantasias já cadastradas.

## DDL e retorno

`deploy/seed.sql` continua criando os dados originais. As migrações 001 e 002 não
foram modificadas. A nova `003_fisica_compartilhada.sql` cria:

- `configuracoes_fisica`, inicialmente no modo `local`;
- `perfis_fisicos`, com Carrinho, Bola e Caminhão;
- `moveis.perfil_fisico_id`, com chave estrangeira e perfil Carrinho para os objetos
  existentes.

O entrypoint executa `php/migrar.php`, que registra o checksum e a versão. Instalação
vazia, atualização a partir do esquema anterior e reexecução foram testadas.
Não alterar migração já aplicada; acrescentar outra numerada.

Para voltar ao comportamento anterior, usar **Administração → Física e objetos →
Original → Salvar modo**. A mudança chega às telas abertas pelo WebSocket. Esse
retorno preserva o banco, os perfis e a infraestrutura isolada. O jogo original
público também permanece disponível para comparação.

Para voltar ao código anterior, usar a tag de rollback em outro checkout ou um
commit de reversão revisado. Ao restaurar o Compose antigo, manter explicitamente
`-p baborace-fisica`, a porta 18116 e o volume experimental: não iniciar o Compose
antigo com os padrões de produção. As tabelas adicionais podem permanecer no
banco; não apagar o volume. O script histórico `revert-camera-admin.sh` não é o
procedimento para reverter esta entrega.

Para retirar apenas a rota experimental: `sudo a2disconf baborace-fisica`, validar
com `sudo apache2ctl configtest` e executar `sudo systemctl reload apache2`.

## Verificação realizada

`NODE_PATH=/srv/baborace/runtime/browser/node_modules bash testes/administracao.sh`
passou, usando projeto e banco descartáveis `baborace-admin-test-*`, com captura
SMTP. Removeu somente os containers e o volume de testes ao terminar.

- Nove testes do motor: colisão entre massas iguais, corpos rápidos, paredes,
  teleportes, círculo/polígono, validação, relógio fixo, repetição contínua em
  memória constante, loops vazios/aninhados e limites do compilador.
- Administração: instalação vazia, atualização de DDL, reexecução, CSRF, conflitos
  de revisão, e-mail capturado, tokens expirados/usados, revogação, limites,
  falha de SMTP, câmera ao vivo e recuperação de notificações.
- Regressões: faixa superior, editor, câmera, zoom, smoke, enquadramento e carga
  lenta/falha de imagens, em desktop e celular.
- Física integrada: duas telas recebem estados iguais após colisão e transferência
  de movimento; interpolação produz posições intermediárias; posições forjadas e
  programas inválidos são rejeitados; perfil poligonal muda ao vivo e é independente
  da imagem; reconexão não repete comandos; modo Original e retorno ao compartilhado
  funcionam sem recarga; zoom móvel preservado.
- `testes/loop.cjs`, usado pelas suítes de editor e física: bloco sem contador,
  repete dentro do loop, navegação/seleção/inserção por teclado e mouse, edição
  durante execução, loop vazio e interrupção por Enter nos dois modos. Inclui
  segurar Enter, desconectar/reconectar e trocar o modo com loop ativo.
- Proxy experimental: redirect, cookies do jogo e da administração, login de jogador,
  WebSocket e bloqueio da rota interna, com `testes/proxy_fisica.cjs` num Apache
  temporário que carrega a configuração versionada. Não enviou e-mail real.

Evidências locais: `runtime/suite-fisica-completa.log`, `runtime/proxy-fisica.log`,
`runtime/fisica-compartilhada-desktop.png` e `runtime/fisica-compartilhada-mobile.png`.
Para a atualização do loop: `runtime/suite-loop.log` e a verificação final
direcionada em `runtime/loop-integracao-final.log`.

## Limites desta experiência

Há um único mundo e até 128 objetos. Posições e programas não persistem depois de
reiniciar o serviço. Latência alta pode produzir pausas; não há previsão física no
cliente. A resistência e a sensação de força precisam ser avaliadas durante o jogo
para ajustar os perfis. O contorno físico pode incluir espaço transparente da
imagem ou sobrar em volta dela. O código conserva o modelo atual de escolha pública
dos carrinhos; o acesso administrativo continua separado e restrito por e-mail.
