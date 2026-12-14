# Handoff — biblioteca, labirintos e objetos do BaboRace, 14/12/2026

## Incremente com sinal e Distância da parede — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/incremento-distancia`, base `ffe25af`.
Retorno: `rollback/antes-incremento-distancia-20261214`. DDL **022**, PWA **30**,
linguagem **7**. Original `/srv/baborace` e sua produção continuam preservados.

Pedido confirmado: Incremente com dropdown +/− antes do número/variável, padrão +,
ignorando sinais digitados no início do campo. Medir parede com direção e destino
em dropdowns. O usuário confirmou direções fixas do mapa e leitura a partir da
borda física do carrinho. A pergunta sobre Repita até foi somente respondida:
continua executando ao menos uma vez e testando no fim; não houve mudança semântica.

**Implementação:** sinal `-` opcional na AST; ausência/+ mantém soma histórica.
Números negativos de documentos anteriores são preservados, inclusive publicações:
a apresentação usa seletor − e magnitude positiva, sem escrever no documento ao
renderizar. Campo Incremente filtra sinal inicial por teclado, beforeinput e input
(colagem/mobile), mas mantém sinal de expoente e aceita vírgula/ponto. Outros
comandos preservam números com sinal. Variáveis mantêm valor algébrico: menos uma
variável negativa soma. Prévia da biblioteca usa a mesma apresentação.

`distancia_parede` tem `direcao` (direita, esquerda, acima, abaixo) e `destino`
(variável local declarada). Executa uma amostra no tick do comando, sem guardar
leituras no programa. O núcleo físico compartilhado mede a translação livre do
contorno físico na direção fixa: retângulos/polígonos rotacionados são recortados
pela faixa da parede, círculos usam o arco correspondente. Considera a largura do
corpo e paredes fora do eixo central; ignora objetos/carrinhos. Inclui quatro
bordas externas. Unidades do mapa 0–100, independentes de zoom/velocidade/imagem.
Tolerância 0,01 para tangência/pequenas penetrações laterais ou traseiras do motor;
não ignora paredes finas no meio da trajetória. Não modifica estado da física.

DDL 022 é aditiva: catálogo/parâmetro de destino, `sinais_incremento_comando` e
`distancias_parede_comando`, com CHECKs e FKs compostas tipadas, deleção em cascata.
001–021 intactas. Só sinal negativo precisa de linha, sem reescrever literais
anteriores. Proteção de cliente antigo considera blocos aninhados, leitura,
cópia, publicação e tentativa de salvar árvore vazia. Documentação e ajuda atualizadas.

**Verificação:** 47 testes unitários passaram em
`runtime/incremento-distancia-unit.log` (sensor, aritmética, física, biblioteca,
Inteiro e Repita até). Integração em `runtime/incremento-distancia-integracao.log`:
instalação limpa, atualização repetível, administração, editor real, digitação e
colagem, biblioteca imutável, SQL normalizado/cascata, treino/servidor, celular
320/390 px e PWA offline. Screenshots `runtime/incremento-distancia-{desktop,mobile}.png`.
Asserções de DDL/cache das demais suítes atualizadas para 022/30. Teste de Inteiro
agora identifica explicitamente o dropdown de destino; Incremente tem dois seletores.

Imagens `baborace-fisica-web:incremento-distancia` e
`baborace-fisica-websocket:incremento-distancia` preparadas. Scripts ignorados no
live em `runtime/incremento-distancia-{preparar.py,partidas.cjs,imagens.yaml,publicacao.py,publico.cjs}`.
A verificação pública usa só RPC de catálogo e documento em memória no navegador,
sem gravar programas nem criar/ocupar corridas. Confirmar jogadores/reservas antes
do reinício; autorização de uma publicação anterior não se aplica a uma corrida nova.

**Publicação concluída em 14/12/2026, 17:44 (Bahia).** Implementação `7370684`
enviada ao GitHub no branch `codex/incremento-distancia`; tag de retorno também
enviada. Todas as suítes selecionadas passaram: administracao, incremento_distancia,
biblioteca, inteiro e repita_ate. DDL 022 aplicada antes de reiniciar. Zero jogadores
e zero reservas confirmados imediatamente antes do deploy, sem corrida encerrada.
Live `/srv/baborace-biblioteca` em checkout destacado com esta entrega;
https://host.simserv.com.br/baborace-fisica/ serve linguagem 7/PWA 30.

Imagens web `bdd129f8b7ad`, WebSocket `2cdde7252ffd` (tags `incremento-distancia`
e `latest`). Os seis containers ficaram saudáveis; somente web/WS experimentais
reiniciaram. Banco experimental, containers originais e arquivos sujos do original
permanecem preservados. Backup imediatamente anterior ao reinício:
`/srv/backups/baborace-fisica/publicacao-incremento-distancia-20261214-174313.sql`;
backup anterior à migração:
`/srv/backups/baborace-fisica/antes-incremento-distancia-20261214-174238.sql`.
Ambos protegidos com permissão 600. Imagens anteriores retidas com tag
`antes-incremento-distancia-20261214`.

Auditoria confirmou 15 assets públicos idênticos ao commit, módulos do servidor
com hashes corretos e checksum da migração 022. Teste pela URL pública confirmou
os quatro sensores, subtração de variável negativa, PWA 30 e layout em
1440/390/320 px sem erro JavaScript. Apenas documento em memória: nenhum programa
salvo nem corrida real criada/ocupada. As 12 tabelas de programas, versões,
variáveis, argumentos, sinais/direções e opiniões ficaram idênticas ao backup.
Evidências no live: `runtime/incremento-distancia-{publicacao.log,publico.log,
programas-preservados.json,publicacao-estado.json,partidas-reinicio.log,deploy.log,
migracao.log}` e screenshots `incremento-distancia-publico-{1440,390,320}.png`.

Retorno não envolve restaurar banco nem remover tabelas. Depois que programas
com sensor/sinal explícito forem criados, motores anteriores não os interpretam
corretamente (podem ignorar o sinal de subtração). Preferir manter linguagem 7
com correção progressiva, sem expor esses programas ao motor anterior.

## Repita até — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/repita-ate`, base `1b27da9`;
retorno `rollback/antes-repita-ate-20261214`. DDL **021**, PWA **29**, linguagem **6**.
Original `/srv/baborace` preservado. Produção atualizada às 17h18, conforme abaixo.

Pedido: Repita até com condição variável <, > ou = número/variável. Foi anunciada
explicitamente a semântica de testar **depois** do corpo, executando ao menos uma
vez. Novo tipo `repita_ate`, dois operandos `esquerda`/`direita`, `operador` e
`blocos`. Usa as mesmas comparações numéricas exatas de Se, inclusive fontes do
carrinho, com valores lidos novamente ao completar cada volta. Condição verdadeira
sai do laço; falsa reinicia. Pode aninhar todos os blocos existentes; Saia do laço
sai do ancestral de laço mais próximo, Pare encerra a execução. Cor amarela,
sombra/borda de 2 px e gradação comuns a Repete/Loop; + interno e prévia da biblioteca.

VM mantém uma frame por nível, sem expandir voltas. Corpo vazio com condição falsa
cede um ciclo; corpos sem instruções temporizadas mantêm orçamento limitado por
chamada. Permite espera pelo cronômetro e interrupção, sem bloquear outros carros.
Marcador de execução contínua inclui o novo laço. Não herda limite de 100 repetições;
continuam limites de árvore/profundidade e valores finitos. Se preserva a semântica
anterior. Biblioteca recusa programas novos em clientes de linguagem anterior a 6,
inclusive tentativa de apagar a árvore ao salvar. DDL 021 apenas adiciona catálogo
e amplia o CHECK de comparacoes_comando para Se/Repita até, com FK composta intacta.
Migrações 001–020 preservadas; instalação do zero e upgrade usam a mesma sequência.

Durante o trabalho, o usuário perguntou se Incremente aceita sinal de menos antes
do nome da variável. Respondido: **não**; aceita literal negativo ou referência cujo
valor já é negativo. Alternativa: Defina auxiliar com a variável, Multiplique por
−1 e use auxiliar em Incremente. Não houve pedido para implementar negação de
referência; essa sintaxe permanece inalterada.

47 testes unitários passaram (log `runtime/repita-ate-unit.log`), incluindo pós-teste,
referências mutáveis, negativos/decimais, todas as combinações de laços com break,
corpos vazios, timer, interrupção, limites e compatibilidade. Administração,
controle_fluxo e batidas_comparacoes passaram em `runtime/repita-ate-integracao.log`.
Nesse primeiro teste, a escolha de variável no mobile após executar encontrou o
scroll automático ainda pendente; o popup fecha intencionalmente ao rolar. O teste
agora aguarda os frames de rolagem antes de abrir a lista. Toda a suíte nova passou
em `runtime/repita-ate-regressao.log`, inclusive 320/390 px, retomada após execução,
operandos literais/variáveis, offline, biblioteca imutável e cascata. Fixtures que
recriam comparacoes_comando reaplicam também a 021. Migrações 001–020 conferidas
byte a byte contra a base.

Imagens prontas `baborace-fisica-web:repita-ate` (`35f9d9c76a5c`) e
`baborace-fisica-websocket:repita-ate` (`4f878fccb66c`). Backup protegido
`/srv/backups/baborace-fisica/antes-repita-ate-20261214-171421.sql` e imagens
anteriores com tag `antes-repita-ate-20261214`. Manifesto no live:
`runtime/repita-ate-antes.json`. Deploy preparado em
`runtime/repita-ate-imagens.yaml`; auditorias preparadas em
`runtime/repita-ate-publicacao.py` e `runtime/repita-ate-publico.cjs`.
Implementação **077f51b**, branch e tag enviados ao GitHub. A consulta inicial
encontrou nova corrida ativa no Biaxial; o usuário autorizou explicitamente
**“Publicar agora; pode encerrar a corrida”**. A consulta imediatamente anterior
ao reinício já encontrou zero jogadores e reservas. Publicado em **14/12/2026
às 17h18 (America/Bahia)**, checkout `/srv/baborace-biblioteca`.

DDL 021 aplicada antes do servidor; 21 checksums conferidos. WebSocket/web
recriados com as imagens acima, também marcadas `:latest`. Os três serviços do
BaboRace original e o banco experimental mantêm containers e início; os seis
serviços estão saudáveis. Auditoria conferiu arquivos públicos, motor ativo e
migração contra o commit. Verificação pública confirmou linguagem 6/PWA 29,
semântica de pós-teste, saída após condição verdadeira e telas 1440/390/320 px sem
erros JavaScript. Usou somente catálogo e fixture em memória no navegador, sem
criar programas nem ocupar corridas. Usar **Atualizar aplicativo** para renovar
uma instalação PWA ainda no cache anterior.

Backup adicional imediatamente antes do reinício:
`/srv/backups/baborace-fisica/publicacao-repita-ate-20261214-171733.sql`.
As dez tabelas de programas, versões, variáveis, comandos/argumentos, alvos,
comparações, textos, rascunhos atuais e opiniões foram comparadas após o reinício;
dados idênticos ao backup. Evidências no live: `runtime/repita-ate-autorizacao.json`,
`repita-ate-partidas-reinicio.log`, `repita-ate-deploy.log`,
`repita-ate-migracao.log`, `repita-ate-programas-preservados.json`,
`repita-ate-publicacao.log`, `repita-ate-publico.log` e screenshots
`repita-ate-publico-{1440,390,320}.png`.

Retorno: tag anterior e imagens anteriores, mantendo DDL e dados. Depois de haver
programas com Repita até, clientes/motores antigos não os entendem; preferir manter
VM compatível ou correção progressiva. Não restaurar todo o banco sobre programas
novos para reverter somente a interface.


## Inteiro e validação de Repete — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/comando-inteiro`, base `29b4502`;
retorno `rollback/antes-comando-inteiro-20261214`. DDL **020**, PWA **28**,
linguagem **5**. Original `/srv/baborace` preservado.

Pedido: explicar a exigência de inteiro em Repete e criar atribuição da parte
inteira de número/variável. Implementação anunciada ao usuário: truncar em direção
a zero, sem arredondar (`2,8 → 2`, `−2,8 → −2`, frações entre −1 e 1 viram 0).

Novo tipo `inteiro`, título **Inteiro**, cor roxa, visual `Inteiro [destino] de
[origem]`. Origem aceita literal (ponto/vírgula no editor), variável declarada ou
do carrinho. Destino somente variável declarada, seguindo Incremente/Multiplique;
a mesma variável pode ser origem e destino. Valor lido no momento da execução;
normaliza −0 para 0. Sem mudanças no relógio, física, colisões ou setup do programa.
Repete continua exigindo inteiro de 0 a 100: mensagem explícita nos dois motores,
descrição de bloco/template e ajuda. Não converte nem arredonda automaticamente.

DDL 020 insere tipo e parâmetros `destino`/`valor`, usando a estrutura relacional
existente. Migrações 001–019 intactas. Editor, prévia da biblioteca e VM comum
suportam Inteiro. Linguagem 5 impede leitura/cópia/publicação/edição de programas
com o novo tipo por clientes antigos, inclusive apagar silenciosamente o comando
com uma árvore vazia. Clientes antigos continuam usando seus programas anteriores.
PWA 28 distribui a mesma implementação para treino offline.

Testes novos: `testes/inteiro-unit.cjs` (truncamento, limites, referências vivas,
autoatribuição, Repete, dois carrinhos e compatibilidade) e `testes/inteiro.cjs`
(DDL limpa/upgrade/idempotência, editor real, MySQL, cache antigo, execução
navegador/servidor, biblioteca imutável, 320/390 px, offline e cascata).
37 testes de unidade passaram. Administração/instalação limpa/upgrade passaram
em `runtime/inteiro-integracao.log`. O primeiro teste novo precisou restringir
o seletor do dropdown de Repete à linha do próprio bloco, sem incluir os filhos.
Após essa correção de teste, Inteiro e toda a regressão da biblioteca passaram
em `runtime/inteiro-regressao.log`: servidor/treino, persistência, versões
imutáveis, concorrência, mobile, PWA offline e reconexão. Prévia mobile inspecionada.

Implementação **ade298b**, branch e tag de retorno enviados ao GitHub. O usuário
aprovou explicitamente: **“Publicar agora; pode encerrar a corrida”**. Publicada
em **14/12/2026 às 15h59 (America/Bahia)** no checkout `/srv/baborace-biblioteca`.
A consulta imediatamente anterior ao reinício já encontrou zero jogadores/reservas
em todos os mapas. WebSocket e web foram recriados com as imagens testadas:
`baborace-fisica-web:inteiro` (`82bc1c2a6c82`) e
`baborace-fisica-websocket:inteiro` (`91888edb8554`), também marcadas `:latest`.
Os dois bancos e os três serviços do BaboRace original mantêm containers/início;
todos os seis serviços estão saudáveis.

DDL 020 aplicada antes da troca; checksums das 20 migrações conferidos. Arquivos
públicos, motor da imagem ativa e migração conferidos contra o commit. A auditoria
pública validou linguagem 5/PWA 28, conversões positivas/negativas, uso em Repete,
mensagem explícita, blocos em 1440/390/320 px e ausência de erros JavaScript.
Usou apenas consulta ao catálogo e fixture na memória do navegador, sem criar
programas nem ocupar partidas reais. O usuário deve usar **Atualizar aplicativo**
para substituir a versão conservada pelo cache PWA.

Backup inicial protegido:
`/srv/backups/baborace-fisica/antes-inteiro-20261214-151146.sql`.
Novo backup imediatamente antes do reinício autorizado:
`/srv/backups/baborace-fisica/publicacao-inteiro-20261214-155827.sql`.
As dez tabelas de programas, versões, variáveis, comandos/argumentos, alvos,
comparações, textos, rascunhos atuais e opiniões foram comparadas após o reinício:
dados idênticos ao segundo backup. Imagens anteriores preservadas com a tag
`antes-inteiro-20261214` e manifesto `runtime/inteiro-antes.json` no checkout live.

Deploy usou `runtime/inteiro-imagens.yaml`. Evidências no live:
`inteiro-autorizacao.json`, `inteiro-partidas-reinicio.log`, `inteiro-deploy.log`,
`inteiro-migracao.log`, `inteiro-programas-preservados.json`,
`inteiro-publicacao.log`, `inteiro-publico.log` e screenshots
`inteiro-publico-{1440,390,320}.png`. Scripts de auditoria:
`runtime/inteiro-publicacao.py` e `runtime/inteiro-publico.cjs`.

Retorno: usar a tag/imagens anteriores para os arquivos; manter DDL 020 e programas
com Inteiro no banco. Clientes antigos não executam esse comando: se já houver
programas novos, preferir correção progressiva ou manter a VM compatível. Não
restaurar todo o banco sobre programas criados depois da atualização.


## Nomes do catálogo e instalação do zero — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/catalogo-instalacao`, base `4d629ef`;
retorno `rollback/antes-catalogo-instalacao-20261214`. DDL **019**, PWA **27**,
linguagem **4**. Não alterar o original em `/srv/baborace`.

Pedido: Gigante, Aristeu e Oficina recebem `(Em elaboração)`; Simples e Biaxial
Isonômico recebem `(pronto para jogar)`; garantir instalação do zero. Usuário
confirmou expressamente que **Simples é a cópia com chegada**, enquanto o Gigante
original fica Em elaboração. Mapeamento de produção:

| ID | Nome final |
| --- | --- |
| 1 | Labirinto gigante (Em elaboração) |
| 2 | Labirinto Aristeu (Em elaboração) |
| 3 | Oficina: caixas, chave e porta (Em elaboração) |
| 4 | Labirinto simples (pronto para jogar) |
| 6 | Biaxial Isonômico (pronto para jogar) |

O usuário criou/publicou **ID 6, Biaxial isonômico**, após a entrega anterior.
Ele tem os slots/chegada corrigidos e seus snapshots publicados. O **ID 5,
Biaxial**, continua rascunho separado e não deve ser renomeado nem publicado.

`019_catalogo_inicial.sql` é uma migração de dados transacional; preserva as
migrações 001–018. Adota os publicados conhecidos por nome/arquivo e troca só
os títulos, mantendo IDs, vínculos, mapas, carros, perfis, chegadas e programas.
Se Simples/Isonômico estiverem ausentes, cria snapshots completos e os publica:
Simples usa a geometria do Gigante com chegada X7.7/Y9.8, 3.75 × 7.5; Isonômico
usa as 18 paredes do JSON, oito largadas, chegada X57/Y94, 12 × 2 e evento concluir.
Ambos usam os seis carros existentes. Não cria usuários fictícios nem replica
programas/identidades privadas como dados iniciais. Dados fixos do mapa estão
versionados no SQL, sem depender de arquivos modificáveis no momento da migração.

Instalação vazia passa a trazer cinco mapas públicos, inclusive os dois prontos;
seus IDs novos podem diferir dos IDs de produção. Os testes de seleção/biblioteca
acompanham cinco miniaturas. Contagem das migrações atualizada para 19; o teste
de reconstrução da 018 preserva os slots de mapas instalados posteriormente.
README documenta checkout da entrega, credenciais/SMTP, `deploy/prepare.sh`, DDL
e testes. Renomeação não requer alteração de motor, frontend ou cache PWA.

Validações em ambiente descartável: instalação limpa e upgrade anteriores,
administração/login/CSRF/WebSocket passaram. O teste novo confere catálogo,
snapshots, validação física real, nomes no lobby/cards e telas de 320/390 pixels,
treinos e partidas compartilhadas; preserva programa publicado, rascunho separado
e IDs na atualização, e reaplica 019 sem duplicatas. Falha inicial da asserção de
geometria: o JSON antigo também tem coordenadas absolutas; corrigido o teste para
comparar as quatro coordenadas percentuais usadas pelo motor. Logs em
`runtime/catalogo-instalacao-testes.log` (admin passou) e
`runtime/catalogo-integracao.log` (catálogo passou). A regressão antiga aguardava
cinco SVGs mas contava também os dois SVGs internos das chegadas; o seletor de
teste passou a contar somente `.miniatura_labirinto > svg`. Log da execução
corrigida de biblioteca/seleção: `runtime/catalogo-regressao.log`.

Imagem preparada `baborace-fisica-web:catalogo-inicial` (`b26502775858`). Backup
protegido em `/srv/backups/baborace-fisica/antes-catalogo-inicial-20261214-142710.sql`.
Manifesto inicial de produção em `runtime/catalogo-antes.json`, com seis containers
e hashes de mapas/perfis/objetos/slots.

Implementação **`9da752a`**, branch e tag enviados ao GitHub. Aplicada em produção
em **14/12/2026 às 14h30 (America/Bahia)**, checkout `/srv/baborace-biblioteca`.
Migração por container temporário, com guarda conferindo que o catálogo não
mudou desde o backup. Atualizados exatamente os títulos dos IDs 1,2,3,4,6; ID 5
inalterado, seis registros totais. Os hashes das paredes, largadas, carros,
perfis, modelos de objetos, colocações e eventos continuam iguais. SHA-256 da
migração 019 conferido. Nenhum container reiniciado; os seis mantêm IDs, imagens,
início e saúde. A imagem preparada também está marcada `baborace-fisica-web:latest`
para futuras recriações; o web atual segue com a imagem anterior e banco atualizado.

Administração, catálogo, biblioteca e seleção passaram nas execuções descritas
acima. A regressão completa da biblioteca/seleção incluiu programa relacional,
publicação imutável, concorrência, servidor/treino, reconexão, PWA offline e mobile.
Auditoria pública abriu a URL raiz, conferiu os cinco nomes nos cards e pacotes,
miniaturas e tela de 390 px, sem erro JavaScript e sem criar/ocupar partidas.
Logs de produção: `runtime/catalogo-migracao.log`, `catalogo-publicacao.log`,
`catalogo-publico.log`; screenshots `catalogo-publico-{desktop,mobile}.png`.

Retorno: a tag anterior reverte os arquivos, mas não os títulos já gravados no
MySQL. Se solicitado, restaurar somente os cinco títulos por ID, verificando que
ainda correspondem aos valores desta entrega. Manter a migração registrada e
os mapas já existentes; não apagar labirintos/programas nem restaurar o banco
inteiro sobre trabalho posterior. Em instalação nova, os mapas prontos são
dados iniciais versionados, e não cópias de identidades ou programas privados.

## Largadas equilibradas e chegada no bi-axial — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/largadas-bi-axial`, base `74bd0a2`;
retorno `rollback/antes-largadas-bi-axial-20261214`. DDL **018**; PWA continua **27**
e linguagem **4**. Original em `/srv/baborace` preservado, inclusive seus arquivos
locais modificados. Esta revisão substitui o desenho descrito na seção seguinte.

Usuário relatou largadas desiguais, especialmente Fusca voltado para uma quadra
próxima. Pediu largadas/chegada com distâncias e curvas aproximadamente iguais,
sem exigir a mesma linha de largada, e fechar a passagem entre os quadrantes
superiores para obrigar a travessia dos inferiores.

`html/mapa_bi_axial.json` agora tem 18 paredes: duas barreiras alternadas por
quadrante, desenho interno espelhado em X/Y, vias com pelo menos 12 unidades,
portais obrigatórios em (25,50), (50,9.5), (75,50). A simetria das conexões foi
relaxada explicitamente para fechar a ligação superior. Oito largadas vão de
(13.5,83.5) a (27.5,97.5), incrementando ambos os eixos em 2. Todos têm reta
livre para a direita antes da primeira curva. Chegada X57/Y94, 12 × 2, rotação 0.

Percurso de referência: 416.5 unidades/19 curvas iguais para os oito. Busca
ortogonal independente, com carro 4 × 1.5 e grade de 0.5, retorna 354/19 para
todos. Grafo de visibilidade com diagonais e folga 0.05: 266.66–273.65, diferença
de 2.63%. Não prometer probabilidade estatística idêntica de vitória; esses são
critérios geométricos, sujeitos ao programa, à velocidade e às colisões.
Prévia atualizada em `docs/mapa_bi_axial.svg`; detalhes em `docs/MAPA_BI_AXIAL.md`.

Importação aceita campos opcionais `largadas` e `chegada` junto de `pontos`.
DDL 018 cria `largadas_labirinto` com FK/cascata, sem alterar migrações anteriores.
Importação transacional cria também objeto Chegada e evento concluir. Largadas
aplicadas pela ordem de ID dos modelos; limita carros ao número de posições.
Atualmente há seis carros, usados nas seis primeiras das oito posições. Não
cadastrar dois modelos fictícios para completar oito. Cópia preserva metadados;
prévia e publicação compartilham a resolução das posições. Publicar congela
coordenadas em `carrinhos_labirinto`, usado tanto pelo browser quanto pelo servidor.
Sem metadados, vale o comportamento anterior. Nenhuma mudança no motor/WebSocket.

Testes concluídos: cinco testes de geometria/física (`testes/mapa-bi-axial-unit.cjs`),
incluindo oito carros sem realocação/impacto imediato, duas faixas e chegada;
`testes/administracao.sh mapa_bi_axial labirintos-admin`, com DB/SMTP descartáveis,
passou instalação/upgrade 017→018/reexecução, importação/rollback, slots/capacidade,
clone/cascata, mapas legados, prévia mobile, publicação, treino do Fusca e estado
inicial compartilhado. Regressão da administração antiga passou. Logs e imagens
em `runtime/largadas-*`; PHP e diff conferidos. Falhas iniciais foram asserções do
teste: treino cria só o carro escolhido; coordenadas compartilhadas vêm do estado,
não dos descritores. Ambas corrigidas, execução final integral passou.

Implementação **`6864ec5`**, enviada ao GitHub junto de branch/tag. Disponibilizada
em **14/12/2026 às 14h09 (America/Bahia)** no checkout `/srv/baborace-biblioteca`.
DDL 018 aplicada por container temporário, antes de atualizar o PHP/JSON montado.
Imagem web `baborace-fisica-web:largadas-bi-axial` (`1fe8836a40cf`) preparada e
também marcada `:latest` para futuras recriações. O web atual continua com a
imagem anterior `:publicacao-programa`, recebendo PHP/JSON pelos bind mounts;
seu SQL embarcado ainda termina em 017, mas o banco já tem 018. Nenhum reinício
necessário. Instalação nova/build usa todos os arquivos até 018.

Rascunho existente **Biaxial, ID 5**, atualizado em transação: conferidos status,
hash e geometria anteriores e ausência de objetos/eventos/slots/snapshots;
substituídas paredes, importados oito slots e chegada com evento concluir.
Snapshot temporário validou fisicamente os perfis reais via servidor e foi
removido antes do commit. Nome e status **rascunho** preservados; ainda precisa
da ação **Publicar labirinto** no painel para aparecer no lobby. O JSON público
confere byte a byte. Hashes dos mapas publicados 1–4 e dos modelos globais
continuam idênticos. Os seis containers preservam IDs, imagens, início e saúde.

Backup protegido (0600):
`/srv/backups/baborace-fisica/antes-largadas-bi-axial-20261214-140749.sql`.
No checkout de produção, `runtime/largadas-antes.json` registra manifesto/hashes;
`largadas-migracao.log`, `largadas-atualizacao.log` e `largadas-publicacao.log`
registram a conferência. Script usado: `runtime/largadas-atualizar-rascunho.php`,
com guardas contra repetição/edição concorrente, auditado em `admin_eventos` sem
atribuir a operação a uma sessão humana. `largadas-previa-publica.json` é leitura
do rascunho após atualização.

Retorno: código anterior na tag indicada, manter DDL 018 aditiva. Desfazer só
o arquivo JSON não reverte a geometria persistida. Para voltar também o rascunho
5, conferir primeiro se continua não publicado e sem edições posteriores, e
restaurar somente os dados desse rascunho em transação a partir da geometria
anterior/backup. Se já publicado, criar uma cópia; não modificar a versão
publicada nem restaurar o banco inteiro sobre programas/edições posteriores.

## Mapa bi-axial — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/mapa-bi-axial`, base `98a3efc`;
retorno `rollback/antes-mapa-bi-axial-20261214`. PWA 27, DDL 017 e linguagem 4
permanecem iguais. Pedido: arquivo **mapa_bi_axial.json**, no diretório dos mapas,
com ruas repetidas nos quatro quadrantes, simetria em ambos os eixos, conexões
entre quadrantes e corrida do superior esquerdo ao superior direito. O usuário
esclareceu oito participantes com ultrapassagem, não oito carros lado a lado.

Criado `html/mapa_bi_axial.json`: 27 paredes, simetria X/Y = 50, quatro quadras de
6 × 6 em cada quadrante, ruas/passagens com 12 de largura e passos regulares de
18 entre cruzamentos. Portais em (25,50), (50,25), (75,50), (50,75). A geometria
permite vários caminhos; percurso sugerido Q1 → Q3 → Q4 → Q2, incluindo sequências
para Repete 2 vezes e decisões por posição/etapa com Se. Prévia e instruções em
[docs/MAPA_BI_AXIAL.md](docs/MAPA_BI_AXIAL.md), desenho `docs/mapa_bi_axial.svg`.

`lab_mapas()` passou a aceitar arquivos locais `mapa_*.json`, com nome validado,
preservando os três arquivos anteriores e a validação de geometria. Isso permite
selecionar o nome exato pedido, sem exigir o sufixo `_percentual`. O arquivo cria
somente paredes: pelo painel, criar rascunho, colocar Chegada em X93/Y93, tamanho
10 × 3, rotação 0, conferir e publicar. Não criar/publicar labirinto em produção
automaticamente. Há seis carrinhos cadastrados; o mapa comporta oito e o guia
traz grade sugerida, sem alterar o cadastro ou as posições atuais.

Validação geométrica/física passou: simetria exata, ausência de paredes sobrepostas,
ruas conectadas com folga para corpo 4 × 1,5, oito carros na grade sem realocação
e 1802 posições nas duas faixas do percurso. Log local
`runtime/mapa-bi-axial-geometria.log`. Integração com DB/SMTP descartáveis passou:
login administrativo, arquivo exato/lista anterior, rejeição de nomes inválidos,
importação SQL exata, prévia, chegada retangular, publicação validada pelo servidor
e treino no browser, preservando mapas anteriores. Log
`runtime/mapa-bi-axial-integracao.log`; screenshots e scripts com o mesmo prefixo
em runtime. Prévia SVG/PNG inspecionada; PHP e diff conferidos.

Implementação **`d22cfc2`**, disponibilizada em **14/12/2026 às 13h07 (America/Bahia)**
no checkout `/srv/baborace-biblioteca`. Branch e tag enviados ao GitHub. JSON público
conferido byte a byte e seletor administrativo conferido dentro do container: novo
nome e três anteriores presentes. Nenhum labirinto ou carrinho cadastrado/publicado
em produção por esta entrega. Os seis containers conservaram IDs, imagens/início
e saúde; nenhuma partida reiniciada. Log público `runtime/mapa-bi-axial-publicacao.log`
e manifesto `runtime/mapa-bi-axial-antes.json`. Basta reabrir a página administrativa;
PWA permanece 27. Para retornar, usar a tag acima; labirintos que o usuário vier a
criar têm geometria guardada no banco e não devem ser apagados ao reverter arquivos.

## To-do: transferência entre janelas e PWA — 14/12/2026

Usuário pediu registrar, para implementação futura, a possibilidade de puxar a
execução da aba do Chrome para o aplicativo instalado. Escopo e critérios em
[TODO.md](TODO.md): começar pelo compartilhado, preservar execução/rascunhos e
transferir o controle entre sessões da mesma identidade por ação explícita.
Treino/offline será avaliado depois. Nenhuma implementação feita nesta etapa.
O relato de carrinho ocupado foi esclarecido pelo usuário: outra página estava
aberta; ao sair dela, o carro foi liberado. Investigação encerrada a pedido dele;
ambiente temporário de diagnóstico removido, sem alterações no jogo público.

## Rolagem para acompanhar a execução — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/rolagem-execucao`, base `29dfec1`.
Retorno `rollback/antes-rolagem-execucao-20261214`. PWA **27**, linguagem **4**,
DDL **017**. Original em `/srv/baborace` preservado.

Pedido: revelar o comando em execução por rolagem animada, somente quando sair
da área visível. O status que já destaca o comando chama o acompanhamento no
editor, tanto no servidor quanto em treino/solo. Só `painel_programa.scrollTop`
é alterado: aba e linha de campos próprios, deslocamento mínimo com margem de
8 px, sem enquadrar a altura inteira de laços/condições. Animação ease-out de
220 ms para terminar antes do próximo ciclo normal de 300 ms. Se os campos forem
mais altos que o painel, prioriza o início do comando. Movimento reduzido aplica
a posição sem animação. Campo visível permanece no lugar; nenhum foco, cursor de
inserção, AST, estado físico ou mensagem de rede extra é produzido.

Novos comandos substituem a animação anterior. Interação manual no painel
(roda, toque, ponteiro ou teclado), re-renderização e fim/interrupção cancelam
movimento pendente. O comando Pare ainda pode ser revelado no status final.
Troca de documento, remoção do elemento ou saída da tela também interrompem
a animação. O próximo status de comando retoma o acompanhamento normalmente.

Suíte específica `testes/rolagem_execucao.cjs`: execução real local e servidor,
ida/retorno em programa comprido, campos parcialmente cortados, laços maiores
que a tela, foco/cursor/AST/tabuleiro estáveis, cancelamento, Pare, 320/390 px,
viewport baixa, movimento reduzido e execução PWA offline. As primeiras tentativas
ajustaram dois cenários do teste: usar um comando distante para simular corte
inferior sem exigir scroll negativo, e emitir KeyboardEvent com tecla real para
testar cancelamento por teclado. A suíte específica e regressões de cabeçalho,
publicação e PWA passaram: `runtime/rolagem-execucao-integracao-conferida.log`.
Sintaxe dos módulos/teste/shell e diff conferidos; screenshots mobile/desktop
inspecionados. Nenhuma alteração de física, interpretador, API ou banco.

Implementação **`3e67c24`**, publicada em **14/12/2026 às 11h00 (America/Bahia)**
em `/srv/baborace-biblioteca`, URL `https://host.simserv.com.br/baborace-fisica/`.
Branch e tag enviados ao GitHub. Só o frontend foi atualizado: os seis containers
do original/experimental conservaram IDs, imagens e início, todos saudáveis.
Nenhuma partida reiniciada. Usar **Atualizar aplicativo** para carregar PWA 27.

Conferência pública passou: assets exatos do commit, PWA 27, execução real local
com ida/retorno suave em 320/390/1440 px, foco/cursor/tabuleiro estáveis e modal de
título/comentário da entrega anterior disponível. Não gravou programas, partidas,
mapas ou configurações. Logs `runtime/rolagem-execucao-publicacao.log` e
`runtime/rolagem-execucao-publico.log`, além de screenshots com o mesmo prefixo.
Manifesto anterior em `runtime/rolagem-execucao-antes.json` no checkout público;
scripts `rolagem-execucao-publicacao.py` e `rolagem-execucao-publico.cjs` conferem
assets, estabilidade dos seis containers e interação usando fixture só na memória
do navegador, com RPC público restrito a leitura. Para retornar, fixar o checkout
público na tag acima e atualizar o aplicativo; sem restauração de banco/imagens.

## Publicação com título e comentário — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/publicacao-titulo-comentario`, base
`a96664f`. Retorno `rollback/antes-publicacao-titulo-comentario-20261214`.
PWA **26**, linguagem de comandos permanece **4**, DDL **017**.

Pedido autorizado: ao transformar um rascunho em publicação, pedir **título** e
**comentário** em modal. Gravar e publicar agora abre Publicar programa, preenchido
com o título atual e eventual comentário herdado. Título obrigatório, até 100
caracteres; comentário opcional, até 1000, com várias linhas. Enter no título
confirma; Enter no comentário insere linha. Cancelar/Escape não altera os campos.
Título vazio/só espaços mantém o modal aberto com validação. Durante confirmação,
a edição do programa fica bloqueada para capturar os campos e a revisão corretos.
Título e comentário são salvos juntos no rascunho antes da publicação; cancelar
não gera uma gravação desses campos. A biblioteca os apresenta como texto simples,
com quebra de linhas/palavras, sem interpretar HTML; comentário vazio fica oculto.

Os dois campos pertencem à versão. Carregar publicação herda seus valores; mudar
apenas título/comentário também cria rascunho derivado antes de publicar. Nenhuma
edição retroativa de publicações. O comentário é uma descrição do autor; opiniões
dos visitantes continuam nas três opções fixas. IndexedDB conserva os campos,
inclusive após perda de conexão. **Publicar aguarda a gravação local antes de
verificar a conexão**, evitando perda dos campos quando se confirma offline e
recarrega imediatamente. Reenvios após confirmação perdida conservam a operação
idempotente e encaminham alterações posteriores para outro rascunho.

Migração aditiva `017_comentario_programa.sql` acrescenta `comentario VARCHAR(1000)
NOT NULL DEFAULT ''` a `versoes_programa`, junto do título. Registros anteriores
recebem atributo vazio, sem mudança de título, AST, revisão ou numeração. Banco
vazio e upgrade usam a mesma sequência 001–017. API lê/lista/copia/grava o campo;
salvamento de cliente antigo que o omita preserva o valor existente. Vazio explícito
limpa o comentário do rascunho. Validação no servidor limita tipo/tamanho/caracteres
de controle; normaliza CRLF e espaços externos. Motores de física/linguagem intactos.

76 testes unitários passaram (`runtime/publicacao-programa-unit.log`). A suíte
`publicacao_programa` passou em DB/SMTP descartáveis
(`runtime/publicacao-programa-integracao-final.log`): instalação/upgrade/reaplicação,
cancelamento/Escape/foco, título obrigatório, múltiplas linhas, SQL, cards públicos,
conteúdo literal seguro, limites/vazio, cliente antigo, cópias, imutabilidade,
edição apenas dos metadados, confirmação perdida sem duplicar publicação,
320/390 px e viewport baixa, scroll, recuperação offline após recarga imediata,
publicação ao reconectar. A primeira montagem do teste retomava a publicação
legada e precisava iniciar família nova para verificar a numeração; a seguinte
expôs a gravação local ainda pendente na recarga offline, corrigida com await.
Regressões de administração/instalação, biblioteca (incluindo concorrência e
confirmação perdida), exclusão, criação de variáveis, Limpar eventos e atualização
PWA passaram (`runtime/publicacao-programa-regressao.log`). Sintaxe dos módulos
alterados e diff conferidos.

Implementação **`05ac463`**, publicada em **14/12/2026 às 10h48 (America/Bahia)**
em `/srv/baborace-biblioteca`, URL `https://host.simserv.com.br/baborace-fisica/`.
Branch e tag enviados ao GitHub. Web/WS usam as imagens testadas
`baborace-fisica-web:publicacao-programa` e
`baborace-fisica-websocket:publicacao-programa`, também apontadas por `:latest`.
DDL 017 aplicado antes do novo servidor; frontend atualizado depois de o servidor
estar saudável. Nas duas conferências anteriores, os quatro labirintos tinham
zero partidas, jogadores e reservas. Somente web/WS experimentais reiniciados;
banco experimental e três containers do original conservaram IDs/início.

Conferência pública passou: assets/API/motores correspondem ao commit, checksum
017 exato, PWA 26, modal preenchido, título obrigatório, comentário multilinha,
cancelamento e card em 320/390/1440 px. Fixture só em memória, RPC público restrito
a leitura, sem gravar rascunhos/publicações/partidas. As seis publicações anteriores
conservaram título, AST, revisão e número, com comentário inicialmente vazio;
os quatro pacotes de labirinto permaneceram idênticos. Usar Atualizar aplicativo.

Backup protegido:
`/srv/backups/baborace-fisica/antes-publicacao-programa-20261214-104719.sql` (0600).
Imagens anteriores em `:antes-publicacao-programa-20261214`. Na execução,
`runtime/publicacao-programa-*` guarda manifesto, scripts, logs e screenshots,
incluindo `publicacao.log`, `publico.log` e `publicacoes-conferidas.log` com esse
prefixo. Retorno deve preservar a coluna e os comentários já gravados; não apagar
metadados/publicações como parte de um downgrade.

Execução pública em `/srv/baborace-biblioteca`, implementação `05ac463`,
PWA 26/DDL 017/linguagem 4.
Preparar backup e conferir partidas ativas/reservas antes de reiniciar somente
web/WS experimentais. Aplicar DDL e servidor novo **antes** de disponibilizar a
interface nova, pois servidor antigo desconhece o comentário enviado pelo modal.
Preservar `/srv/baborace`, suas alterações locais e todos os programas publicados.

## Limpar eventos e diagnóstico da segunda execução — 14/12/2026

Dev `/srv/baborace-miniaturas`, branch `codex/limpar-eventos`, base `05fd2ee`.
Retorno `rollback/antes-limpar-eventos-20261214`. PWA **25**, linguagem **4**, DDL **016**.

O relato anteriormente registrado como **Labirinto gigante 2** foi detalhado pelo
usuário como **Labirinto gigante — cópia**. Identificados labirinto **4**, programa
**17**, publicação **33**, versão **4** (25 comandos, 5 variáveis). Também reproduzido
nas publicações 30/v2 e 31/v3. Não modificar essas publicações nem seus mapas.

**Causa confirmada:** depois do primeiro percurso, o carro permanece na região
inferior. Na segunda execução, Vá para X=10, mantendo Y aproximadamente 7,15,
recoloca o carro sobre a chegada; Vá para Y=90 o leva ao topo 0,3 s depois.
Se tocar lembra o contato recém-criado e o verifica ao fim do primeiro trecho
horizontal, mostrando Chegou! e executando Pare. Não é fila remanescente da
execução anterior: o novo toque acontece durante a inicialização da segunda.
Esperar 60 s não muda esse mecanismo. Na reprodução local do programa publicado,
primeira execução: 40,8 s; segunda: 6,3 s. Inverter a ordem dos dois Vá para,
somente em uma cópia na memória, eliminou o sintoma e confirmou a causa.

Após discussão, o usuário autorizou **Limpar eventos** (`limpar_eventos`). É um
comando sem operandos, inserido pela paleta, com aba/cor e prévia na biblioteca.
Executa na ordem normal e limpa somente os registros de toques anteriores daquele
carrinho (`touches` e `touchesById`). Mantém contatos ativos, sequência global de
contatos, verificações independentes de Se tocar, outros jogadores, variáveis,
batidas, cronômetro, texto, posição/velocidade e efeitos de objetos já aplicados.
Novos contatos continuam sendo observados por todos os Se tocar correspondentes.
Não limpa a fila de ações do mundo nem desfaz coleta/porta/objetivo.

**Uso para o caso relatado:** inserir depois de Vá para X **e** Vá para Y, antes
de começar o movimento. Não foi acrescentado automaticamente ao programa público.
Na reprodução com cópia da publicação 33 e apenas esse comando extra, as duas
execuções duram 41,1 s e só reconhecem a chegada na região inferior. Confirmado com
um ou seis carros e espera de 0 ou 60 s: oito cenários, incluindo controles sem
limpeza. Artefatos ignorados `runtime/segunda-execucao-*` e
`runtime/limpar-eventos-regressao-publicacao.{cjs,log}` preservam o diagnóstico.

Migração aditiva `016_limpar_eventos.sql` só registra o tipo simples; nenhuma
migração anterior alterada, nenhuma nova tabela/argumento/estado físico gravado.
Linguagem 4 bloqueia clientes 1–3 ao ler, clonar, sobrescrever ou publicar versões
que contenham Limpar eventos, inclusive aninhado. Programas antigos seguem
acessíveis em clientes compatíveis com seus recursos. Browser e servidor usam
os mesmos motores; atualização de cache é necessária para mostrar o template.

76 testes unitários passaram (`runtime/limpar-eventos-unit.log`). A integração
`limpar_eventos` passou em DB/SMTP descartáveis: instalação, upgrade 015→016 e
reaplicação, preservação de checksums/publicações, reprodução antes/depois no
navegador, inserção pela paleta, SQL sem argumentos, publicação/prévia, clientes
antigos, duas execuções no servidor com outro jogador, clone imutável, celular
320/390 px, duas execuções offline e exclusão confirmada. Evidência:
`runtime/limpar-eventos-integracao.log` e screenshots. Regressões de administração,
biblioteca, Se tocar, texto/cronômetro e atualização PWA passaram em banco novo
(`runtime/limpar-eventos-regressao-conferida.log`). A primeira tentativa parou
na suíte de câmera por `UND_ERR_SOCKET` em um GET local; a execução completa
seguinte passou sem alterar o código da câmera.

Implementação **`e5747ff`**, publicada em **14/12/2026 às 10h27 (America/Bahia)**
em `/srv/baborace-biblioteca`, URL `https://host.simserv.com.br/baborace-fisica/`.
Branch e tag de retorno enviados ao GitHub. Imagens testadas web/WS:
`baborace-fisica-web:limpar-eventos` e `baborace-fisica-websocket:limpar-eventos`
(também apontadas por `:latest`). Migração 016 registrada com checksum exato.
Os quatro labirintos tinham zero partidas, jogadores e reservas nas duas
conferências anteriores; somente web e WS experimentais foram recriados.
Banco experimental e três containers do original mantiveram IDs e início;
todos os seis containers saudáveis.

Conferência pública passou: assets e motores embutidos coincidem com o commit,
PWA 25/linguagem 4, paleta e bloco sem operandos, layout 320/390/1440 px e duas
execuções da cópia da publicação 33 no navegador. Sem limpeza reproduz 40,8/6,3 s;
com limpeza completa 41,1/41,1 s. Fixture apenas na memória do navegador, sem
entrar em partida ou gravar programa público. As seis publicações e os quatro
pacotes de labirinto foram comparados antes/depois e permaneceram idênticos.
Usar **Atualizar aplicativo**; depois inserir o novo comando após os dois Vá para
no rascunho do usuário e publicar uma nova versão quando desejado.

Backup protegido:
`/srv/backups/baborace-fisica/antes-limpar-eventos-20261214-102626.sql` (0600).
Imagens antigas preservadas em `:antes-limpar-eventos-20261214`. Manifesto,
auditoria, scripts, logs de deploy/migração/conferência e screenshots estão em
`runtime/limpar-eventos-*` no checkout de execução. Principais logs:
`publicacao.log`, `publico.log` e `publicacoes-conferidas.log` com esse prefixo.

Original `/srv/baborace` preservado, inclusive suas alterações locais anteriores.
Execução pública em `/srv/baborace-biblioteca`, implementação `e5747ff`, PWA 25,
linguagem 4 e DDL 016. Não reiniciar partida ocupada sem autorização específica;
conferir vagas/jogadores/reservas antes.
Não retornar a motor sem suporte a linguagem 4 após salvar programas novos:
preferir correção compatível; backup/retorno devem preservar essas publicações.

## Correção: criar variável com comandos incompletos

Dev `/srv/baborace-miniaturas`, branch `codex/cadastro-variaveis`, base `22e47da`.
Retorno `rollback/antes-cadastro-variaveis-20261213`. PWA **24**, linguagem segue **3**.
Usuário tinha quatro variáveis e recebia “Escolha um número válido ou uma variável
declarada” ao criar `teste` depois de publicar. Reproduzido no navegador público
com fixture somente local, sem gravar programas/partidas: um operando vazio fazia
`criarVariavel()` validar todo o programa e recusar uma declaração válida.

Agora a criação usa a mesma validação de declarações, com árvore vazia, preservando
nomes, duplicatas, chaves e limite de 32. Campos de comandos incompletos ou fora
do intervalo deixam de bloquear a criação; a variável pode preencher esses campos
imediatamente. Não repara/apaga comandos automaticamente. Limpa aviso antigo do
modal após criação bem-sucedida. Gravação/publicação/execução continuam validando
a árvore completa; IndexedDB guarda a edição parcial. A regra de publicação
imutável/rascunho derivado permanece intacta.

Usuário reforçou Mostre texto vazio para apagar a fala. O motor já aceita string
vazia e limpa o balão ao executar; não houve mudança em AST, servidor ou DDL.
Novo teste cobre limpar o campo pela interface, gravar, publicar e executar,
sem transformar vazio em valor numérico ou modificar a publicação anterior.

Suíte `cadastro_variaveis` usa DB/SMTP descartáveis: reprodução depois de publicar,
criação/seleção imediata com operando vazio, recuperação local de edição incompleta,
gravação só após completar o comando, nome inválido/duplicado/limite, 32 locais +
4 automáticas, scroll do modal em 320/390 px, touch e recuperação offline.
Todos os casos de `cadastro_variaveis` passaram
(`runtime/cadastro-variaveis-integracao.log`). O primeiro teste de atualização PWA
teve timeout e mostrou a opção Tentar novamente, sem erros JS; a execução isolada
de `pwa` passou (`runtime/cadastro-variaveis-pwa.log`), incluindo atualização
preservando identidade, programas, preferências e outra aba, retry e offline.
O teste agora registra estado dos workers em falhas para diagnóstico. Nenhuma
alteração no mecanismo de atualização, nos motores, DDL ou backend.
Implementação **`e793b84`**, publicada em **13/12/2026 às 23h16 (America/Bahia)**
em `/srv/baborace-biblioteca`, URL `/baborace-fisica/`. Commit/branch e tag enviados
ao GitHub. Somente assets: os seis containers conservaram IDs, imagens e início,
todos saudáveis, sem reiniciar partidas. Conferência pública PWA 24 em
320/390/1440 px passou: criar com comando incompleto, escolher imediatamente a
nova variável e executar Mostre texto vazio para apagar o balão. Fixture apenas
no navegador, sem gravar programas, partidas, mapas ou configurações públicas.

Scripts e evidências na execução: `runtime/cadastro-variaveis-publicacao.py`,
`cadastro-variaveis-antes.json`, `cadastro-variaveis-publicacao.log`,
`cadastro-variaveis-publico.cjs`, `cadastro-variaveis-publico-conferido.log` e PNGs.
Na conferência automatizada, rolar o comando para a área visível e aguardar esse
scroll antes de abrir o dropdown: o popup fecha intencionalmente ao rolar seu
container. Usar **Atualizar aplicativo** para trocar o cache pelo PWA 24.
Retorno: tag acima + atualização de cache; nenhum downgrade de banco ou imagens.

## Atualização: Mostre texto e cronômetro individual

Dev `/srv/baborace-miniaturas`, branch `codex/texto-cronometro`, base `ecaaa53`.
Retorno `rollback/antes-texto-cronometro-20261213`. PWA **23**, linguagem **3**.
Usuário confirmou campo de texto no bloco da Programação e reset somente no
próprio carrinho, mantendo o mesmo ritmo de simulação para todos.

**Mostre texto** (`mostrar_texto`, literal `texto`) aceita uma linha de até
120 caracteres; vazio apaga. Executa na sequência normal, persiste até outro
comando ou nova ocupação, aparece nos outros clientes. Biblioteca usa a mesma
apresentação e salva texto literal, sem interpretar HTML. Balão destacado em
camada de tela, acima do corpo rotacionado, limitado à área visível. Não encolhe
com zoom nem gira/deforma com a imagem; carrinhos fora da viewport não deixam
balões soltos. Templates continuam sem campos; entrada apenas na Programação.

**cronômetro (s)** (`cronometro`) é permanente/definível, aceita Defina com zero
ou outro número finito não negativo até 10⁹. X/Y continuam de leitura; Incrementar
e Multiplicar continuam locais. Relógio começa ao ocupar um carro/novo treino,
continua entre execuções e após Pare. Guardar tempo de chegada: Defina uma variável
local com o cronômetro como origem. Não há ranking/largada sincronizada.
Cada carro tem base e tick de início; leitura = base + diferença de ticks × 1/60,
sem somar deltas de relógio civil nem acumular arredondamento. Atribuição afeta
só o carro dono do programa. Parada da física local pausa a medição local.

Reserva de reconexão conserva texto/base; nova ocupação limpa texto e zera tempo.
Perda de conexão congela o último estado visível. A opção solo parte desse tempo
e conserva outros carros/textos/tempos congelados. Reconexão usa o estado do
servidor, sem enviar de volta o relógio do treino. Snapshots trazem `texto`,
`cronometro` e `cronometro_revisao`; interpolação usa só tempos confirmados,
não extrapola a falta de rede nem atravessa reset. Cenas sem movimento enviam
snapshots a cada 100 ms para atualizar o relógio; movimento continua com 50 ms,
eventos podem antecipar. Sem mensagem específica por carro/variável.
Chips usam duas casas fixas, 13ch para o tempo, tooltip com precisão completa.

DDL **015_texto_cronometro.sql** registra comando/variável e `textos_comando`:
literal VARCHAR(120), PK por versão/comando, FK composta para comando do tipo
mostrar_texto e cascata. Não altera argumentos numéricos nem persiste valores
em execução. Migrações 001–014 intactas. Linguagem 3 bloqueia cache 1/2 ao ler,
clonar, gravar ou publicar recursos novos, inclusive sobrescrever rascunho
existente com AST que já perdeu os campos. Programas antigos seguem acessíveis.

68 testes unitários passaram (`runtime/texto-cronometro-unit.log`). Instalação,
upgrades e administração em DB/SMTP descartáveis passaram
(`runtime/texto-cronometro-ddl.log`). Integrações `texto_cronometro debug_cabecalho
pwa` passaram (`runtime/texto-cronometro-integracao.log`): upgrade 014→015,
checksums/publicação antiga intactos, FK/tipo/cascata, Unicode e texto sem HTML,
cache antigo, programas publicados/cópias, dois clientes reais, resets individuais,
congelamento/reconexão/solo, mobile 320/390 px, rotação/zoom, PWA offline, chips
fixos, animações e update preservando outras abas. A suíte `batidas_comparacoes`
também passou; `biblioteca` passou em banco descartável separado
(`runtime/texto-cronometro-biblioteca.log`), incluindo versões concorrentes,
conflitos, reconexão de 10 s, consentimento para retornar ao grupo e mobile.
Não executar a reconstrução do catálogo de multiplicação da suíte biblioteca
depois de fixtures que já gravaram Multiplique: a FK impede apagar esse catálogo.
Essa combinação interrompeu o log `texto-cronometro-regressao-final.log` depois
de todos os PASS de batidas/comparações; a execução isolada da biblioteca passou.

Implementação **`298e3bd`**, publicada em **13/12/2026 às 22h31 (America/Bahia)**
em `/srv/baborace-biblioteca`, URL `/baborace-fisica/`. Branch e tag enviados ao
GitHub. Antes de cada reinício, os quatro labirintos tinham zero partidas,
jogadores e reservas. Web/WS experimentais usam as imagens testadas
`baborace-fisica-web:texto-cronometro` e `baborace-fisica-websocket:texto-cronometro`;
checksums dos arquivos embutidos conferidos com o commit. Demais containers
mantiveram IDs/início, todos os seis saudáveis. Migração 015 registrada com o
checksum exato, publicações (inclusive comparações) e mapas publicados intactos.
Conferência pública PWA 23 executou texto, reset/leitura/condição com cronômetro,
chips de duas casas e layout 320/390/1440 px, sem erros JS. Fixture só no navegador,
sem gravar programas, partidas, mapas ou configurações públicas.

Backup protegido: `/srv/backups/baborace-fisica/antes-texto-cronometro-20261213-222852.sql`.
Imagens anteriores preservadas em `:antes-texto-cronometro-20261213`. Scripts,
manifesto, fingerprints e logs de publicação em `runtime/texto-cronometro-*`
na execução, incluindo `publicacao.log`, `publico.log` e screenshots. Usar
**Atualizar aplicativo** para trocar o cache antigo pelo PWA 23.
Não fazer downgrade do motor após salvar programas com recursos novos; retorno
precisa preservar suporte à linguagem 3 e DDL 015 ou uma correção compatível.

## Atualização: casas decimais e largura estável dos chips

Dev `/srv/baborace-miniaturas`, branch `codex/chips-decimais-fixos`, base `bf19c93`.
Retorno `rollback/antes-chips-decimais-20261213`. PWA **22**.

Debug no cabeçalho e modal usa duas casas fixas para posições e variáveis locais,
com vírgula e sem separadores de milhar; batidas na parede continua inteiro.
Dois Intl.NumberFormat reutilizados evitam recriar formatadores a cada frame.
Valor completo permanece no tooltip de todos os chips, inclusive variáveis locais.
Zero negativo arredondado aparece como 0,00. Valores da VM, condições, precisão
física e programas persistidos permanecem intactos.

Área numérica tem largura fixa com dígitos tabulares: 14ch para locais (sinal,
até 10 dígitos inteiros, vírgula e duas casas), 7ch para posições e 10ch para
batidas. Não depende do número atual: alternar sinal, casas significativas ou
quantidade de dígitos não desloca os chips nem recolhe a paleta por esse motivo.
Cabeçalho conserva rolagem, altura fixa e animações; modal conserva nomes completos.

Integrações `debug_cabecalho pwa` aprovadas em banco/SMTP descartáveis
(`runtime/chips-decimais-integracao.log`), medindo larguras reais no modal e
cabeçalho com números inteiros, grandes, negativos e pequenos, precisão original,
comportamento compartilhado, 320/390 px/paisagem, 32 variáveis, offline e atualização
de cache preservando outras abas.

Implementação **`723168d`**, publicada em **13/12/2026 às 22h10 (America/Bahia)**
em `/srv/baborace-biblioteca`, URL `/baborace-fisica/`. Branch e tag enviados ao
GitHub. Somente frontend: todos os seis containers mantiveram IDs, imagens e
início, saudáveis, sem reiniciar partidas ou alterar DDL/motores.
Conferência pública verificou assets, PWA 22 e larguras idênticas no modal e
cabeçalho ao alternar 9, 9,1, 9,99, 10, negativos, zero arredondado e os limites
±10⁹, inclusive 320/390/1920 px. Valores completos cabem sem corte. Fixture de
renderização só no navegador, sem gravar programas, partidas, mapas ou configurações.
Scripts/logs de publicação na execução: `runtime/chips-decimais-publicacao.py`,
`chips-decimais-antes.json`, `chips-decimais-publico.cjs` e arquivos `.log`/`.png`
com o mesmo prefixo. Usar **Atualizar aplicativo** para sair do cache anterior.
Retorno: tag acima e atualização do aplicativo; não reverter banco ou imagens.

## Atualização: Defina nas batidas e comparadores de Se

Dev `/srv/baborace-miniaturas`, branch `codex/batidas-comparacoes`, base `0d30cf7`.
Retorno anterior `rollback/antes-definir-batidas-20261213`. Usuário acrescentou
comparadores durante a implementação e pediu commit/push ao concluir.

`batidas_parede` tem a marcação estrutural `definivel:true`; X/Y têm false.
O dropdown de destino de **Defina** oferece batidas na parede (carrinho), inclusive
quando não há variáveis declaradas. Incremente/Multiplique continuam com destinos
locais. Chips permanecem debug sem edição direta ou exclusão das variáveis do
sistema. Marcação espelhada no catálogo MySQL, não é uma configuração de admin.

**Defina batidas na parede como 0** zera na passagem pela instrução; não muda a
regra de acumular entre execuções. Também aceita outro inteiro de 0 a 10⁹, literal
ou referência local/sistema. Valores inválidos são rejeitados ao validar literais
ou interrompem só o programa ao avaliar referências, conservando o contador.
A escrita atinge o estado físico do próprio carro, não uma cópia nas variáveis
locais. Não limpa contatos existentes: continuar encostado após zerar não conta
outra batida; próximo impacto separado incrementa a partir do valor escolhido.
Reiniciar, reconectar, treino/solo e ocupação seguem as regras anteriores.

**Se** tem dropdown **=**, **>**, **<**, entre os mesmos operandos de número ou
variável. Comparação numérica estrita, reavaliada ao alcançar o bloco, igual nos
dois motores. Comparador ausente é igualdade; a normalização omite `operador`
quando `=`, preservando ASTs e publicações anteriores. Os outros usam `operador:'>'`
ou `'<'`. Prévia da biblioteca mostra o comparador e destino especial corretos.

DDL **013_variaveis_sistema_definiveis.sql** acrescenta `definivel` no catálogo.
Destino especial usa `{sistema:'batidas_parede'}` no AST e `sistema_codigo` em
`argumentos_comando`; destino local continua string. CHECK permite escrita de
sistema só em Defina; FK composta com `exige_definivel` gerado exige flag true
no catálogo. Não duplica declaração nem persiste o valor em execução. Migração
**014_comparacoes_se.sql** normaliza domínio `operadores_comparacao` e escolha
`comparacoes_comando`, com FK para Se, cascata e preenchimento da igualdade antiga.
Nenhum DDL anterior foi alterado; instalação do zero e atualização passam.

PWA **21**. Cliente anuncia `programa_versao:2` nos RPCs existentes. Biblioteca
continua atendendo programas antigos a clientes antigos; bloqueia leitura/cópia/
gravação/publicação dos novos recursos para cache antigo, com mensagem **Use
Atualizar aplicativo**, evitando perder uma comparação desconhecida ao editar.
Esta é compatibilidade de apresentação; permissões/limites são validados no
servidor e pelas constraints, independentemente do marcador informado pelo cliente.

62 testes unitários passaram (`runtime/batidas-comparacoes-unit.log`). Instalação,
upgrade, autenticação/admin e reexecução de migrações passaram em banco/SMTP
descartáveis (`runtime/batidas-comparacoes-ddl.log`). Integrações
`batidas_comparacoes debug_cabecalho pwa` também passaram
(`runtime/batidas-comparacoes-integracao.log`): catálogo, upgrades 012, AST antigo,
guards SQL/API, zeros/valores dinâmicos, isolamento por carro, comparadores,
publicação/cópia/cascata, cache antigo, 320/390 px, offline e cabeçalho animado.
A primeira execução encontrou a mensagem de atualização escondida pelo filtro
de erros do WebSocket; o código foi incluído entre os erros públicos conhecidos
e a suíte passou. Regressão completa da biblioteca também passou em instalação
isolada separada (`runtime/batidas-comparacoes-biblioteca-final.log`), incluindo
concorrência, imutabilidade, reconexão/solo, gravação offline e layout mobile.
A primeira execução foi encerrada com código 143 antes de concluir; apenas seu
projeto descartável foi limpo antes da repetição bem-sucedida.

Implementação **`4bc1bfe`**, publicada em **13/12/2026 às 21h58 (America/Bahia)**
no checkout `/srv/baborace-biblioteca`, URL `/baborace-fisica/`. Branch e tag de
retorno enviados ao GitHub. Imagens `baborace-fisica-{web,websocket}:batidas-comparacoes`
são as do projeto descartável da regressão final, verificadas contra fontes
commitadas (14 SQLs, motores, módulos Node e lockfile).

Backup protegido em
`/srv/backups/baborace-fisica/antes-batidas-comparacoes-20261213-215658.sql` (600),
imagens anteriores `:antes-batidas-comparacoes-20261213`. Duas consultas públicas,
antes de reiniciar web e antes de reiniciar WebSocket, confirmaram zero
partidas/jogadores/reservas nos quatro labirintos. Web aplicou 013/014 antes do
servidor novo e depois houve troca do checkout. Todos os seis serviços saudáveis;
DB experimental e serviços de `/baborace/` original mantiveram IDs e início.
Main e alterações locais do original preservados.

Conferência pública confirmou assets, hashes dos motores/servidor e checksums
013/014. Fingerprints provaram preservação dos quatro mapas publicados e de
todas as publicações preexistentes, comandos, argumentos, variáveis e alvos.
Fixture apenas no navegador confirmou atribuição/zero/reatribuição do contador,
os três comparadores, layout 320/390/1440 px e PWA 21 sem gravar programa/partida
na produção. Usar **Atualizar aplicativo** para sair do cache anterior.
Scripts, manifestos, logs de deploy e verificações na execução usam prefixo
`runtime/batidas-comparacoes-` (`preparar`, `congelados`, `publicacoes`, `partidas`,
`publicacao`, `publico`, `deploy-web` e `deploy-websocket`).

Retorno depois de salvar os novos recursos deve preservar DDL e interpretação
compatível. Servidor anterior ignora `>`/`<` e não entende destino especial;
não rebaixar seu motor/biblioteca após gravar esses programas.

## Atualização: variáveis no cabeçalho durante a execução

Dev `/srv/baborace-miniaturas`, branch `codex/debug-variaveis-cabecalho`, base
`6b4aba9`. Retorno `rollback/antes-debug-cabecalho-20261213`.

Durante a execução, os chips de debug aparecem ao lado dos templates dos
comandos. Mostram as variáveis do programa e posição X, posição Y e batidas na
parede, somente para leitura, usando os mesmos valores do modal Variáveis.
Quando a soma das larguras naturais não cabe, os comandos se recolhem e os chips
ocupam o espaço. Essa decisão permanece até o fim daquela execução, mesmo se os
valores diminuírem ou a tela aumentar. A próxima execução calcula o espaço de
novo. ResizeObserver acompanha largura da tela, templates e chips; as medições
são agrupadas por frame e não dependem da largura animada ou de um breakpoint.

Transições de largura, opacidade e deslocamento de até 360 ms tornam a troca
visível nos dois sentidos. A preferência do dispositivo por movimento reduzido
remove essas animações. Cabeçalho mantém 136 px; muitos chips usam duas linhas
com rolagem horizontal, sem empurrar o tabuleiro. O botão Variáveis permanece à
direita, inclusive no mobile, e conserva criação/exclusão pelo modal. Os chips
do cabeçalho não têm controles de edição.

O estado visual acompanha `programa_status` local/servidor e se encerra também
ao perder conexão compartilhada, trocar/sair de partida ou retomar o grupo.
Conclusão, interrupção e erro devolvem os templates. A resposta RPC não sobrescreve
mais um status de execução que já chegou. Foco não fica em comandos recolhidos;
Espaço continua levando à Programação, A/D/S/W não selecionam ou inserem um
template invisível. As setas horizontais permitem rolar os chips quando focados.

Somente frontend; não altera física, protocolo, DDL ou dados. Cache PWA **20**
inclui `debug_cabecalho.js`. Publicação não necessita reiniciar containers.

Suítes `debug_cabecalho batidas_variaveis pwa` aprovadas em banco/SMTP descartáveis
(`runtime/debug-cabecalho-integracao.log`); biblioteca também passou em instalação
isolada separada (`runtime/debug-cabecalho-biblioteca.log`). Incluem animação real,
1920/390/320 px e paisagem, crescimento do número, execução local/compartilhada,
conclusão/erro/interrupção/reconexão, foco/atalhos, 32 variáveis, movimento reduzido,
modal, offline, atualização de cache preservando outras abas e persistência.
A verificação encontrou uma prioridade CSS que ainda animava com movimento
reduzido; foi corrigida e o cenário passou na suíte completa. As primeiras
fixtures de espera foram corrigidas para usar ciclos inteiros aceitos pelo jogo.

Implementação `d4e297a`, publicada em **13/12/2026 às 21h33 (America/Bahia)**
em `/srv/baborace-biblioteca`, URL `/baborace-fisica/`. Branch e tag enviados
ao GitHub. Publicação apenas por troca do checkout, sem reiniciar serviços.
Conferência dos assets públicos e dos seis containers confirmou os mesmos IDs,
imagens e horários de início, todos saudáveis. `/baborace/` e main preservados.

Fixture pública somente no navegador confirmou valores em execução, comandos
ao lado em 1920 px, recolhimento animado em 320 px, retorno ao parar, modal e
cache PWA 20 com o módulo novo. Não gravou programa, partida, mapa ou configuração
pública. Scripts/manifesto e logs na execução: `runtime/debug-publico.cjs`,
`debug-publicacao.py`, `debug-antes.json`, `debug-publico.log` e
`debug-publicacao.log`. Usar **Atualizar aplicativo** para sair do cache anterior.

Retorno do frontend: usar a tag acima e **Atualizar aplicativo**; não reverter
banco ou imagens. Os programas e as partidas não dependem deste ajuste visual.

## Atualização: alvos individuais em Se tocar

Dev `/srv/baborace-miniaturas`, branch `codex/se-tocar-alvos`, base `153b6a2`.
Retorno `rollback/antes-se-tocar-alvos-20261213`. Implementação `def38e2`,
publicada em 13/12/2026 às 19h50 (America/Bahia). Branch e tag enviados ao GitHub.
Execução `/srv/baborace-biblioteca` fixada na entrega; dev permanece no branch.

Se tocar mantém Qualquer objeto, Qualquer carrinho e Qualquer um, e acrescenta
os grupos **Objetos deste labirinto** e **Carrinhos deste labirinto**, com todos
os elementos da definição publicada. Objetos repetidos têm opções separadas,
como Caixa 1 e Caixa 2, e posição inicial na dica. A numeração segue a ordem
estável das colocações. Inclui o próprio carro, identificado como “seu carrinho”,
mas contato consigo mesmo continua falso. O alvo acompanha a identidade do carro,
não o jogador que ocupa a vaga. Carrinhos ausentes da física do treino/solo
continuam sem produzir contato; os remotos congelados são apenas visuais.

AST: `{tipo:'objeto'|'carrinho',id:<inteiro positivo>}` seleciona um elemento;
sem id preserva a categoria. `qualquer` não aceita id. Para objetos, id é a
colocação em `labirinto_objetos`, não o modelo: no mundo físico usa-se o negativo
desse número. Carrinhos usam seu id positivo. Mudar a posição não muda o alvo.
O catálogo e nomes são compartilhados entre editor e prévia da biblioteca.
Biblioteca guarda referências, não cópias dos nomes. Alvo ausente é mostrado como
indisponível, sem substituí-lo silenciosamente por uma categoria.

DDL **012_alvos_contato_individuais.sql** adiciona `objeto_colocacao_id` e
`carrinho_id` opcionais a `alvos_contato_comando`. FKs verificam a existência;
CHECK impede combinar tipo e identidade incompatíveis; o vínculo com comandos
mantém exclusão em cascata. A pertinência ao labirinto do programa é verificada
no servidor dentro da transação de gravação e ao executar, usando o catálogo da
partida. Não adiciona labirinto_id redundante nem altera DDL anterior. Clonar
publicação preserva os ids e a publicação original; programas entre labirintos
continuam separados. A migração mantém todas as categorias antigas sem id.

Motor mantém contagens de contatos ativos e sequência do último toque por id,
além das categorias. Memória limitada aos atores do mundo, sem fila de eventos.
Cada comando observa os toques desde sua própria última passagem, inclusive
coletas já removidas e contatos rápidos. Categorias e alvos individuais podem
reagir ao mesmo toque independentemente. Reiniciar a execução descarta histórico
encerrado; encostar continuamente mantém verdadeiro. Ordem de execução e Bloco
preservados; nenhuma interrupção assíncrona ou mensagem extra de WebSocket.

Cache PWA **19**. Validação: 57 unitários (`runtime/alvos-unit-final.log`) e
integrações `se_tocar alvos_contato batidas_variaveis pwa` aprovadas em banco/SMTP
descartáveis (`runtime/alvos-regressao-final.log`). Cobrem categorias antigas,
upgrade 011 e reaplicação, dois objetos iguais, ids de outro labirinto rejeitados,
carro específico nos dois jogadores, Chegada, biblioteca/clone imutável, cascata,
320 px, execução/recuperação offline, contador e modal de variáveis. O primeiro
teste novo precisou ajustar somente sua comparação de autoria ao abrir a mesma
publicação com outra identidade. Instalação do zero, upgrade, autenticação
administrativa e biblioteca também passaram (`runtime/alvos-base-final.log`).

Imagens da entrega `baborace-fisica-{web,websocket}:se-tocar-alvos` são as da
integração final, com todos os 12 SQLs e arquivos Node/motores conferidos por hash.
Backup protegido preparado em
`/srv/backups/baborace-fisica/antes-se-tocar-alvos-20261213-194832.sql` (600),
imagens anteriores `:antes-se-tocar-alvos-20261213`. Na execução há scripts e
manifestos `runtime/alvos-{preparar,congelados,publicacao,publico,partidas}.*`.
A publicação aguardou o fim da partida ativa. Depois que o usuário fechou a aba,
consultas antes dos dois reinícios confirmaram zero partidas/jogadores/reservas
nos quatro labirintos. Web novo aplicou 012 ainda com o frontend antigo; depois
WS novo saudável e troca do checkout. Main e `/baborace/` original preservados.

Verificação pública: os seis serviços saudáveis, só web/WS experimentais recriados;
banco experimental e serviços originais mantiveram IDs/início. Assets públicos,
arquivos Node e checksum 012 iguais aos testados. Os quatro mapas publicados
mantiveram paredes, perfis, carrinhos, definições/posições de objetos e eventos.
Fixture somente no navegador confirmou categorias + todos os elementos, nomes
na prévia, seleção por id, física específica e layout 320/390/1440 px, PWA 19,
sem gravar programa, partida, mapa ou configuração pública. Logs na execução:
`runtime/alvos-{publicacao,publico}.log`, `alvos-deploy-{web,websocket}.log`,
`alvos-partidas-antes-{web,websocket}.log`; fingerprints/manifesto em
`alvos-{congelados,antes}.json`. Usar **Atualizar aplicativo** no cache antigo.

Retorno: manter DDL 012 e dados. Após salvar referências individuais, um servidor
anterior não deve regravar esses programas como categorias nem ignorar seus ids;
preservar leitura/execução compatíveis ao reverter somente a apresentação.

## Atualização: batidas na parede, templates e modal de variáveis

Dev `/srv/baborace-miniaturas`, branch `codex/batidas-parede-variaveis`, base
`06d6f37`. Retorno `rollback/antes-batidas-parede-20261213`. Implementação
`6f68887`, publicada em 13/12/2026 às 19h26 (America/Bahia). Branch e tag enviados
ao GitHub. Execução `/srv/baborace-biblioteca` fixada na entrega, URL
`/baborace-fisica/`; dev permanece no branch; main e original preservados.

**batidas na parede** (`batidas_parede`) é a terceira variável automática,
somente leitura, disponível nos mesmos campos de valores/condições das posições.
Conta impactos físicos com paredes do mapa e bordas externas, não objetos ou
outros carros. O contato precisa ter impulso positivo e aproximação maior que
0,000001 unidade/s; conta uma vez até separar. Contatos nas duas faces de uma quina
no mesmo passo contam uma vez. Teleporte/nascimento em repouso não contam.
A variável não depende da imagem nem do som. Motor compartilhado entre servidor
e treino. O valor viaja no snapshot existente, sem mensagens adicionais.

Decisão de ciclo de vida: começa em zero ao ocupar uma nova vaga ou abrir treino;
executar/interromper não zera. Retomar a reserva preserva; nova ocupação zera.
Solo após desconexão copia o último contador recebido; retornar ao grupo usa o
valor autoritativo, sem mesclar batidas solo. Recarregar treino inicia simulação
nova e zera. Valores correntes não ficam no programa; DDL **011_batidas_parede.sql**
registra somente a identidade, reutilizando FK `sistema_codigo` normalizada.
Não alterou migrações anteriores nem mapas/publicações existentes.

A faixa usa duas fileiras de templates com aba superior, cor e contorno do tipo,
sem argumentos, com alvos de toque de pelo menos 44 px e rolagem horizontal quando
necessária. O botão **Variáveis** fica à direita, fora da rolagem, inclusive mobile.
Abre modal com chips automáticos/usuário, **+ Acrescentar variável** e Fechar.
Valores seguem atualizando e o treino continua com esse modal aberto; criação,
confirmação e demais diálogos mantêm a pausa local anterior. Escape fecha e devolve
foco; Espaço/Enter no botão usam ativação nativa. Avisos de variável em uso ou nome
inválido aparecem dentro do modal. Criar/apagar preserva os campos e atualiza opções
imediatamente. O painel só abre por ação do usuário. PWA **18**.

Validação: 53 testes unitários aprovados (`runtime/batidas-unit-final.log`).
Integrações com MySQL e SMTP descartáveis cobrem referências normalizadas,
publicações imutáveis, contatos, dois jogadores, criação/exclusão com modais,
execução com Variáveis aberto, teclado, 320/390 px e paisagem, áudio, flag de cores
via WebSocket e atualização da PWA antiga para 18 sem perder programas/identidade.
Logs: `runtime/batidas-regressao-final.log` (variaveis_posicao, batidas_variaveis,
se_tocar e confirmacao_exclusao passaram); `batidas-regressao-restante.log`
(controle_fluxo, cores_comandos, audio, pwa passaram). O primeiro agrupamento
falhou apenas ao preparar o downgrade da suíte seguinte, controle_fluxo: ela
precisa de banco novo sem referências de sistema já gravadas. Foi executada
separadamente. Não declarar que o comando padrão completo passou.

Imagens da entrega `baborace-fisica-{web,websocket}:batidas-parede` vieram da
integração, com os 11 SQLs e todos os arquivos de servidor/motores conferidos por
hash. Backup protegido preparado em
`/srv/backups/baborace-fisica/antes-batidas-parede-20261213-191746.sql` (600).
Imagens anteriores `:antes-batidas-parede-20261213`. Manifesto e fingerprints em
`runtime/batidas-{antes,congelados}.json` na execução. O teste final
`runtime/batidas-entrega-final.log` passou com as imagens exatas da entrega,
inclusive saída da partida com o modal aberto. Instalação/administração passaram
em `batidas-base-final.log`;
a biblioteca passou em `batidas-biblioteca-final.log` após atualizar a asserção
visual antiga (a faixa de variáveis agora é um modal).

Publicação: web novo aplicou 011 antes da troca de frontend; depois WS novo e
checkout da implementação. Duas consultas imediatamente antes dos reinícios
confirmaram zero partidas/jogadores/reservas nos quatro labirintos publicados.
Os seis serviços estão saudáveis. Só web/WS experimentais mudaram de container;
original e banco experimental preservaram IDs/início. Assets públicos, arquivos
Node e checksum SQL conferidos; fingerprints de todos os mapas publicados iguais.
Fixture somente no navegador confirmou o site público em 320/390/1440 px, modal,
criação, Espaço/Escape, leitura do contador e cache PWA 18, sem gravar programa ou
partida pública. Logs na execução: `runtime/batidas-{publicacao,publico}.log`,
`batidas-deploy-{web,websocket}.log`, `batidas-partidas-antes-{web,websocket}.log`.
Usar **Atualizar aplicativo** para instalações com cache antigo.

Retorno: preservar DDL 011 e dados. Depois que programas usarem batidas_parede,
o leitor/interpretador precisa continuar reconhecendo a referência; não restaurar
backup sobre edições posteriores nem voltar a um motor incompatível. Para reverter
apenas a apresentação, preservar a nova variável e seu processamento.

## Atualização: Se tocar por categoria e Bloco

Dev `/srv/baborace-miniaturas`, branch `codex/se-tocar-bloco`, base `f159dec`.
Retorno `rollback/antes-se-tocar-bloco-20261213`. Implementação `423033a`, publicada
em 13/12/2026 às 18h53 (America/Bahia). Branch/tag enviados ao GitHub. Execução
`/srv/baborace-biblioteca` fixada na entrega; dev permanece no branch. Main e
`/baborace/` original preservados.

Usuário esclareceu dois pontos: **somente categorias** (Qualquer objeto,
Qualquer carrinho, Qualquer um) e **manter a ordem de execução**, sem interrupção.
Se tocar é uma condição composta alcançada pela sequência normal. Verdadeiro
executa os filhos uma vez, falso os pula; depois segue o próximo comando. Repete/
Loop reavalia. + interno aceita qualquer comando válido, inclusive Bloco e laços.
Bloco agrupa uma sequência executada uma vez, sem contador nem argumento oculto.
Reutiliza frames, estrutura visual, borda, sombra e escurecimento de Repete;
Saia do laço atravessa os agrupamentos/condições até o laço de repetição mais próximo.

Detecção usa os contatos reais do Planck, independente da imagem. Considera
objetos sólidos e sensores (coletas, gatilhos, chegada), e outros carrinhos;
exclui paredes e o próprio carrinho. Cada carro mantém duas contagens de contatos
ativos e a sequência do último toque por categoria, com memória constante.
Cada Se tocar tem cursor independente durante a execução: um toque encerrado
entre passos ainda chega à próxima verificação, inclusive uma coleta já removida.
Vários toques entre verificações são uma condição verdadeira, não uma fila de
execuções. Contato mantido continua verdadeiro; iniciar novamente descarta toques
antigos já encerrados. Não adiciona mensagens ao WebSocket. Servidor e navegador
usam o mesmo interpretador/motor. No treino não há outros carros físicos; os
remotos congelados do solo seguem sendo referência visual.

Migração **010_se_tocar_bloco.sql** registra ambos os tipos e cria a tabela
`alvos_contato_comando`, com enum das três categorias, FK composta para o comando
Se tocar e exclusão em cascata. Árvore e ordem continuam normalizadas nas tabelas
existentes. Bloco não tem parâmetro de repetição. Autossalvamento, publicação,
cópia derivada, prévia da biblioteca e recuperação offline preservam os tipos e
categorias. Não altera DDL anterior nem programas existentes. Cache PWA **17**;
usar **Atualizar aplicativo** se uma instalação mantiver a faixa antiga.

Verificação: 48 testes unitários aprovados; integração com banco/SMTP descartáveis
`administracao biblioteca`, depois outro projeto com `controle_fluxo
variaveis_posicao chegada_admin se_tocar pwa`, e `se_tocar` final usando a imagem
exata da entrega. A separação evita a partida vazia residual de uma suíte afetar
a criação de partida pela seguinte. Logs no dev: `runtime/se-tocar-unit-categorias.log`,
`se-tocar-regressao-base.log`, `se-tocar-regressao-categorias.log`, `se-tocar-final.log`.
Instalação vazia, atualização 009, reaplicação, cascata, imutabilidade, contatos
rápidos/sensores, categorias, dois jogadores, Bloco, break/stop, mobile e offline
aprovados. Imagens em `runtime/se-tocar-{desktop,mobile,biblioteca}.png`.

Publicação: backup protegido em
`/srv/backups/baborace-fisica/antes-se-tocar-bloco-20261213-185134.sql` (600).
Imagens anteriores preservadas em `baborace-fisica-{web,websocket}:antes-se-tocar-bloco-20261213`.
Imagens da entrega `:se-tocar-bloco` são as que passaram na integração final,
com hashes de motor/interpretador/repositório/DDL conferidos. Web novo aplicou
010 ainda com frontend antigo; depois WS novo saudável e checkout atualizado.
Consultas imediatamente antes dos reinícios encontraram zero instâncias,
jogadores e reservas nos quatro labirintos publicados.

Os seis serviços estão saudáveis. Só web/WS experimentais foram recriados;
original e banco experimental mantiveram IDs/início. Assets públicos, PHP migration
checksum e arquivos da imagem Node conferidos. Fingerprints preservaram todos
os quatro mapas publicados (paredes, perfis, carrinhos, modelos/posições e eventos).
Fixture apenas no navegador verificou PWA 17, três categorias, layout 320/390/1440
e ordem da reação/continuação, sem criar programa ou partida público. Logs na
execução: `runtime/se-tocar-{publicacao,publico,deploy-web,deploy-websocket}.log`,
`se-tocar-partidas-antes-{web,websocket}.log`; manifestos `se-tocar-antes.json`,
`se-tocar-congelados.json`. Retorno: preservar DDL 010 e dados. Depois de programas
usarem os novos tipos, manter leitor/interpretador compatíveis; não fazer downgrade
completo nem restaurar backup sobre edições posteriores.

## Atualização: renomear rascunhos e organizar a edição de labirintos

Dev `/srv/baborace-miniaturas`, branch `codex/renomear-labirinto-admin`, base
`f71d0b7`. Retorno `rollback/antes-renomear-labirinto-20261213`. Implementação
`d5511b2`, publicada em 13/12/2026 às 18h20 (America/Bahia). Branch e tag enviados
ao GitHub; execução `/srv/baborace-biblioteca` fixada na entrega. Main e original
preservados; dev permanece no branch.

O título do labirinto aberto tem **Renomear** ao lado, disponível em rascunhos.
Abre o nome atual selecionado; Salvar nome/Enter persiste no mesmo ID,
Cancelar/Escape descarta e devolve o foco. Em erro, o formulário permanece aberto
com a tentativa; cancelar restaura o nome salvo. Atualiza apenas `labirintos.nome`,
sem publicar, copiar ou alterar mapa/objetos/eventos. Sessão administrativa e
CSRF permanecem obrigatórios. O bloqueio de linha serializa com a publicação;
nome anterior divergente retorna 409, e publicados rejeitam a ação. Nome validado
como texto UTF-8, até 100 caracteres, sem controles; acentos contam como caracteres.

Estado Rascunho/Publicado e Publicar labirinto ficam junto do título. Catálogo
fica em Escolher/Trocar labirinto; criar de arquivo e copiar têm formulários
recolhidos, sem mapa selecionado implicitamente nem sufixos “cópia” acumulados.
Campos de nome identificam qual ação executam. Eventos, catálogo de modelos e
inatividade também ficam recolhidos, reabrindo em erro. Prévia preservada, sem
repetir visualmente o nome do labirinto.

PHP/JS lint e diff-check aprovados. Integração `administracao labirintos-admin
chegada_admin` em banco/SMTP descartáveis aprovada; `labirintos-admin` novamente
após ajustar Cancelar em erro. Verificados renomeação sem mudar ID/objetos/eventos,
validação, 100 caracteres acentuados, escape HTML, conflito entre abas, CSRF,
publicação imutável, novo nome no catálogo e layout/toque em 320/390/1440 px.
Logs no dev: `runtime/renomear-admin-integracao.log`, `renomear-admin-final.log`;
imagens `runtime/renomear-admin-{desktop,320,390}.png`.

Deploy apenas pelo checkout: HTML/PHP são bind mounts. Sem migração, reconstrução
de imagens, reinício ou mudança no cache PWA 16. CSS/JS públicos conferidos com
no-store e iguais ao commit; hashes dos PHP no container iguais. Quatro endpoints
administrativos seguem protegidos. Os seis serviços mantiveram IDs/imagens/início
e estão saudáveis. Consulta somente leitura confirmou que o rascunho 4 do usuário,
seu nome, objetos e eventos permaneceram intactos. Logs na execução:
`runtime/renomear-admin-publicacao.log`; baseline `renomear-admin-servicos.json`.
Recarregar a administração basta. Retorno pelo tag não exige restaurar banco.

## Atualização: abas na administração

Dev `/srv/baborace-miniaturas`, branch `codex/abas-administracao`, base `9c5866b`.
Retorno `rollback/antes-abas-administracao-20261213`. Execução em
`/srv/baborace-biblioteca`, fixada na entrega. Implementação `c534e22`, publicada
em 13/12/2026 às 17h45 (America/Bahia). Branch/tag enviados ao GitHub; desenvolvimento
permanece no branch. Original/main preservados.

Cabeçalho administrativo comum organiza quatro abas: Câmera, Física e perfis,
Labirintos e objetos, Programação. Substituem os links de navegação soltos no
conteúdo; links específicos de perfis e mapas permanecem. Cada página informa
sua seção ao `admin_cabecalho`; `aria-current=page` marca a ativa. São links de
navegação entre as páginas existentes, compatíveis com teclado e histórico,
sem simular um widget ARIA de abas que exigiria outro modelo de interação.
No celular a faixa tem rolagem horizontal; ResizeObserver mantém a altura do
cabeçalho reservada e traz a aba atual para a área visível. O botão para a entrada
do jogo continua fixo. Login/confirmador não exibem abas administrativas.

Sem alterações de DDL, autenticação, salvamento, WebSocket ou cache público PWA 16.
Assets administrativos já usam no-store e estão fora do service worker. Publicação
somente pelo checkout, sem reconstruir imagens nem reiniciar serviços/partidas.
Verificação aprovada: suítes existentes `administracao labirintos-admin` em
banco/SMTP descartáveis, seguidas de inspeção de navegação/layout em Playwright
(`runtime/abas-admin-revisar.cjs`, invocada por uma cópia temporária do harness).
Logs `runtime/abas-admin-integracao.log`; imagens `runtime/abas-admin-{320,390,1440}.png`.

Publicação verificada: CSS/JS públicos iguais ao commit e hashes dos cinco PHP
no container correspondentes. Os quatro endpoints administrativos continuam
redirecionando visitantes anônimos ao login; login não exibe abas. O cabeçalho
real foi renderizado pelo PHP do container em fixture apenas no navegador e
conferido em 320/390/1440 px, usando CSS/JS públicos. Não houve login administrativo
real nem alteração de configurações/partidas na validação pública. Os seis serviços
mantiveram IDs/imagens/horários de início e estão saudáveis. Logs na execução:
`runtime/abas-admin-publicacao.log`, `runtime/abas-admin-publico.log`;
registro dos serviços `runtime/abas-admin-servicos.json`. Basta recarregar o admin;
não exige atualização da PWA do jogo. Retorno somente pelo checkout/tag preservado.

## Atualização: ações dentro do card do labirinto

Desenvolvimento em `/srv/baborace-miniaturas`, branch `codex/acoes-no-card-labirinto`.
Base `f325fa3`, retorno `rollback/antes-acoes-no-card-20261213`.
Implementação `143565d`, publicada em 13/12/2026 às 17h35 (America/Bahia).
Branch e tag de retorno enviados ao GitHub. Checkout de execução
`/srv/baborace-biblioteca` fixado no commit da entrega; dev permanece no branch.
Original e main preservados; alteração exclusivamente de interface.

O `article` selecionado contém os botões Criar partida em grupo/Treinar sozinho/
Biblioteca de programas, regras de disponibilidade, lista de partidas/carrinhos
e mensagem de preparação offline. O próprio título do card recebe o identificador
`nome_labirinto`, sem repetir o nome no painel. A seleção move o painel existente,
mantendo os handlers; reconstrução do catálogo na reconexão preserva controles,
mensagens e foco. Cliques no painel não propagam uma nova seleção do mapa.
Mensagens offline da escolha anterior são limpas ao trocar o labirinto.

Cards não selecionados mantêm a altura natural. Listas de partidas cabem no
card, inclusive em 320 px. No celular, a rolagem vai até o título do card com
12 px de margem, deixando nome e botões visíveis; respeita movimento reduzido.
Cache PWA **baborace-lab-16**. Sem alteração em PHP, DDL ou servidor WebSocket;
publicação não exige reconstruir imagens nem reiniciar serviços/partidas.

Verificação aprovada com banco/SMTP descartáveis:
`testes/administracao.sh selecao_labirinto biblioteca pwa`.
O teste de seleção verifica pertencimento ao `article`, foco após reconexão,
respostas fora de ordem, estado offline, mobile e navegação por biblioteca/treino/
criação/entrada/saída de partida sem selecionar o mapa novamente. Log no dev:
`runtime/acoes-card-integracao.log`; imagens `runtime/selecao-mobile-{320,390}.png`
e `runtime/acoes-card-partida-mobile.png`.

Verificação pública aprovada com PWA 16: pertencimento ao article, título único,
troca de seleção, mensagens offline do mapa correto, biblioteca/treino sem nova
seleção e layout/rolagem em 320/390/1440 px. Fixture não criou programa ou partida
público. Quatro assets iguais ao commit; os seis serviços conservaram IDs, imagens
e horários de início e permanecem saudáveis. Nenhum serviço foi reiniciado.
Logs no checkout de execução: `runtime/acoes-card-publico.log`,
`runtime/acoes-card-publicacao.log`; imagens `runtime/acoes-card-publico-{320,390,1440}.png`.
Registro dos containers: `runtime/acoes-card-servicos.json`.
Retorno é somente de frontend ao tag preservado; manter o banco e as imagens atuais.

## Atualização: Chegada quadriculada e prévia administrativa

Desenvolvimento em `/srv/baborace-miniaturas`, branch `codex/chegada-previa-admin`.
Base `16db48b`, retorno `rollback/antes-chegada-previa-admin-20261213`.
Implementação `1a45aae`, publicada em 13/12/2026 às 17h08 (America/Bahia).
Branch e tag de retorno enviados ao GitHub. Execução em `/srv/baborace-biblioteca`,
fixada no commit da entrega; desenvolvimento permanece no branch.
Original e main preservados. Biblioteca/versionamento e undo permanecem em discussão.

Cabeçalho fixo em todos os painéis administrativos, inclusive login, com
**Escolher labirinto**. O usuário confirmou que se refere à entrada do jogo
(`laboratorio.html`), com cards, instâncias e treino, e não ao catálogo do admin.
A altura do cabeçalho reserva espaço no documento e nas âncoras, também no celular.

`admin_labirintos.php` exibe uma prévia SVG com paredes, carrinhos e objetos.
Em rascunhos, escolher modelo/posição/rotação/dimensões atualiza a proposta em
amarelo sem escrita no banco. Clique/toque no mapa preenche X/Y usando a matriz
SVG (funciona com escala e margens laterais). Os campos continuam acessíveis
pelo teclado. Adicionar retorna à âncora da prévia com o objeto persistido;
erro mantém o labirinto e os campos. Publicados mostram perfis/modelos congelados;
rascunhos mostram os atuais. Prévia fixa ao lado dos campos no desktop; no celular
fica no fluxo da página, sem sobrepor os controles. Cabeçalho permanece fixo.

**Chegada**: modelo estático de objetivo, sem colisão sólida, retângulo quadriculado.
Ao colocar, proporção 1:1/2:1/3:1/4:1/1:2/1:3/1:4 ou personalizada; largura,
altura e rotação próprias por colocação. Dimensões de 0,2 a 15% do mapa. Presets
calculam a altura e ajustam a largura aos limites quando a proporção muda;
personalizada permite editar ambas. Continua a emitir o evento de concluir
objetivo uma vez por instância; não encerra corrida nem para o programa.

Migração **009_chegada_previa.sql** adiciona aparência aos modelos e snapshots,
largura/altura opcionais com CHECK nas colocações e perfil/modelo de Chegada.
Atualiza apenas o modelo original do catálogo (antes circular); snapshots dos
mapas publicados permanecem intactos. Clonar/publicar preserva dimensões.
PHP de validação/prévia, repositório SQL Node e motor usam o mesmo tamanho efetivo.
Descritores de sala carregam aparência; desenho SVG compartilhado entre jogo,
miniatura e admin em `html/chegada.js`. Cache PWA **baborace-lab-15** inclui esse
arquivo; dados e páginas administrativas seguem fora do cache.

39 testes unitários passaram: `node --test testes/chegada-unit.cjs
testes/physics-unit.cjs testes/biblioteca-unit.cjs testes/partidas-unit.cjs
testes/posicao-unit.cjs testes/controle-fluxo-unit.cjs`.
Integração inicial `chegada_admin labirintos-admin` aprovada. Verificação ampliada
também aprovada: `testes/administracao.sh administracao biblioteca selecao_labirinto
chegada_admin labirintos-admin pwa`, com banco e SMTP descartáveis.
Logs no dev: `runtime/chegada-unit.log`, `runtime/chegada-integracao.log`;
imagens `runtime/chegada-admin-desktop.png`, `runtime/chegada-admin-mobile.png`,
`runtime/chegada-jogo.png`. Imagens candidatas web/WS `:chegada-previa` preparadas.

Publicação concluída: web novo aplicou DDL 009 ainda com frontend antigo;
WebSocket novo ficou saudável; então checkout fixado no commit testado.
As consultas antes do deploy e imediatamente antes do reinício do WebSocket,
às 17h07, encontraram zero instâncias/jogadores/reservas nos três mapas.
Somente web/WS experimentais foram recriados; original e banco experimental
mantiveram os mesmos containers/horários de início. Os seis serviços estão saudáveis.

Backup protegido fora da raiz web (permissão 600):
`/srv/backups/baborace-fisica/antes-chegada-previa-20261213-170612.sql`.
Imagens anteriores preservadas em `baborace-fisica-web:antes-chegada-previa-20261213`
e `baborace-fisica-websocket:antes-chegada-previa-20261213`.
Manifesto no checkout de execução: `runtime/chegada-antes.json`.

Validação pública aprovada: dez assets servidos iguais ao commit, hashes do
motor/interpretador/repositório da imagem Node conferidos, checksum da migração
009 confirmado. Fingerprints antes/depois comprovam que todos os mapas publicados
anteriores preservaram paredes, perfis físicos, carrinhos, modelos/posições de
objetos e eventos. Admin continua protegido e sem cache. Cabeçalho fixo funciona
em 320/1440 px e seu botão abre o lobby correto. PWA 15 inclui o quadriculado
offline; fixture somente no navegador desenha a faixa em 320/390/1440 px sem
criar programa/mapa/partida público. Logs no checkout de execução:
`runtime/chegada-publicacao.log`, `runtime/chegada-navegador-publico.log`,
`runtime/chegada-deploy-web.log`, `runtime/chegada-deploy-websocket.log`,
`runtime/chegada-partidas-antes-websocket.log`. Fingerprints em
`runtime/chegada-congelados.json`; imagens `runtime/chegada-publico-{320,390,1440}.png`.

Retorno: manter migração 009. Leitor anterior ignora dimensões das colocações e
aparência; só retornar integralmente antes de publicar mapas que usam esses
campos. Se existirem mapas novos, manter leitor/motor novo e corrigir a entrega
sem apagar dados nem restaurar backup sobre trabalho posterior.

## Atualização: variáveis permanentes de posição do carrinho

Desenvolvimento em `/srv/baborace-miniaturas`, branch `codex/variaveis-posicao`.
Base `3aae655`, retorno `rollback/antes-variaveis-posicao-20261213`.
Implementação `046812e`, publicada em 13/12/2026 às 16h46 (America/Bahia).
Branch e tag de retorno enviados ao GitHub. Execução em `/srv/baborace-biblioteca`,
fixada no commit da entrega; desenvolvimento permanece no branch.
Original e main preservados. Reorganização da biblioteca e undo continuam em discussão.

**posição X** e **posição Y** são permanentes, de leitura e pertencem ao próprio
carrinho. Existem em programas vazios/antigos, sem criação manual, sem × e fora
dos destinos de Defina/Incremente/Multiplique. Estão em todos os campos numéricos
e nos dois lados de Se. Não contam no limite de 32 variáveis do jogador. A escala
é a do labirinto (0–100), para o centro visual do carro: X à direita e Y para cima.

O interpretador recebe um leitor ligado ao corpo daquele carrinho e consulta a
posição completa no instante de cada instrução. Cliente não informa o valor das
posições ao servidor. Os chips usam os frames já exibidos pelo MundoVisual,
inclusive após encerrar programa; mostram até duas casas, com valor completo
no tooltip, e não anunciam cada frame a leitores de tela. Não geram novas
mensagens de WebSocket nem alteram/gravam rascunhos conforme o carrinho anda.
Durante interpolação, o chip acompanha a imagem; execução compartilhada usa a
posição física do servidor. Zoom/pan não alteram as coordenadas.

AST usa `{sistema:'posicao_x'}` / `{sistema:'posicao_y'}` em namespace separado
das declarações locais `{variavel:chave}`. Nomes/chaves antigos são preservados;
o seletor diferencia nomes iguais com "(carrinho)". Migração **008** cria
`variaveis_sistema`, `argumentos_comando.sistema_codigo` com FK e CHECK para
exatamente um literal/referência local/referência do sistema. Destinos só aceitam
variável local. Não salva coordenadas nem reescreve publicações. Reaplicação do
DDL separa drop/add da FK, como exigido pelo MariaDB para o mesmo nome.
Prévia identifica referências automáticas e contagem de variáveis inclui as duas
do carro. Cache PWA **baborace-lab-14**.

36 testes unitários passaram: `node --test testes/posicao-unit.cjs
testes/controle-fluxo-unit.cjs testes/biblioteca-unit.cjs testes/physics-unit.cjs
testes/partidas-unit.cjs`. Integração em banco/SMTP descartáveis:
`testes/administracao.sh controle_fluxo variaveis_posicao biblioteca
blocos_biblioteca confirmacao_exclusao pwa`. Logs no dev:
`runtime/posicao-unit.log`, `runtime/posicao-integracao.log`.
Cobertura inclui DDL do zero/007→008/reexecução, publicações anteriores intactas,
namespace, proteção de escrita, FKs/CHECK, leitura do próprio corpo a cada passo,
dois jogadores lendo posições diferentes, chips após fim do programa sem autosave,
independência do zoom, seleção/armazenamento/prévia, mobile, offline e PWA.
Imagens: `runtime/posicao-desktop.png`, `runtime/posicao-mobile-offline.png`.

Publicação concluída com imagens web e WebSocket novas, preparadas no dev.
Uma consulta pública encontrou 1 jogador ativo no Gigante às 16h40; a partida
terminou antes do deploy. As consultas às 16h43 e imediatamente antes de reiniciar
o WebSocket, às 16h44, encontraram zero instâncias, jogadores e reservas nos três
labirintos. Web novo aplicou a migração 008 ainda com assets antigos; depois foi
atualizado o WebSocket e, com ambos saudáveis, fixado o checkout no novo commit.
Somente esses dois serviços foram recriados. Os três containers do original e
o banco experimental conservaram IDs e horários de início; os seis estão saudáveis.

Backup protegido em
`/srv/backups/baborace-fisica/antes-variaveis-posicao-20261213-164318.sql`
(permissão 600, fora da raiz web). Imagens anteriores preservadas em
`baborace-fisica-web:antes-variaveis-posicao-20261213` e
`baborace-fisica-websocket:antes-variaveis-posicao-20261213`.

Validação externa aprovada: 12 assets públicos iguais ao commit, hashes do
interpretador/física/repositório na imagem Node correspondentes e checksum da
migração 008 confirmado. Atualizador público ativa PWA 14. Chips permanentes
de leitura, seletor sem declarações, posição após fim do programa e layout em
320/390/1440 px verificados no navegador, sem criar programa ou partida público.
Logs no checkout de execução: `runtime/posicao-publicacao.log`,
`runtime/posicao-navegador-publico.log`, `runtime/posicao-deploy-web.log`,
`runtime/posicao-deploy-websocket.log` e `runtime/posicao-partidas-antes-websocket.log`.
Manifesto de retorno: `runtime/posicao-antes.json`; imagens:
`runtime/posicao-publico-{320,390,1440}.png`.

Retorno completo para `3aae655` só enquanto não houver referência do sistema
persistida (`argumentos_comando.sistema_codigo IS NOT NULL`). O leitor anterior
ignora essa coluna e pode converter a referência em zero; não usá-lo sobre novos
programas. Quando já existirem referências, manter leitor/interpretador novo e
corrigir a entrega sem apagar dados. Manter migração 008 e backup; não restaurar
backup sobre edições/publicações posteriores como retorno normal.

## Atualização: Se, Saia do laço e Pare o programa

Desenvolvimento em `/srv/baborace-miniaturas`, branch `codex/controle-fluxo`.
Base `97d6bae`, retorno `rollback/antes-controle-fluxo-20261213`. Execução em
`/srv/baborace-biblioteca`, fixada no commit publicado. Original e main preservados.
Implementação `5da7112`, publicada em 13/12/2026 às 16h21 (America/Bahia).
Branch e tag de retorno enviados ao GitHub; checkout de desenvolvimento permanece
no branch, checkout de execução fixado no commit da entrega.

**Se … = … então** recebe literal ou variável em cada lado e tem + interno para
comandos, condições e laços. Igualdade numérica exata avaliada na entrada;
verdadeiro executa uma vez, falso pula. Nova passagem de laço reavalia. Não há
Senão nesta etapa. AST: `{id,tipo:'se',esquerda,direita,blocos}`; operandos usam
número ou `{variavel:chave}`. Aparência com aba, borda/sombra, largura pelo conteúdo
e quebra de campos na tela móvel; mesma representação na biblioteca. Variáveis
usadas em qualquer lado da condição ficam protegidas contra exclusão.

**Saia do laço** (`sair_laco`, sem argumentos) sai do ancestral Repete/Loop (Sempre)
mais próximo, descartando também Se internos, e continua depois dele. Laços
externos continuam; se não resta instrução no programa, encerra. Editor impede
inserção fora de laços e validador do servidor também rejeita o caso.
**Pare o programa** (`parar`, sem argumentos) limpa a pilha e encerra toda a
execução daquele jogador no mesmo ciclo; não executa instruções posteriores nem
para outros carrinhos. Preserva movimento físico/inércia; Freio trata a frenagem.
O interpretador comum mantém orçamento limitado por chamada, inclusive laços
com condições vazias/sempre falsas, para não bloquear UI ou física.

`programa-core.js` compartilha tipos de blocos/laços e parâmetros com editor,
prévia e repositório SQL. Migração **007_controle_fluxo.sql** acrescenta os três
tipos e os parâmetros de Se; amplia o CHECK dos operandos para literais em
esquerda/direita e mantém destinos exclusivamente variáveis, FKs e cascata.
DDL 001–006 não alterado. Cache PWA **baborace-lab-13**.

31 testes unitários aprovados: `node --test testes/controle-fluxo-unit.cjs
testes/biblioteca-unit.cjs testes/physics-unit.cjs testes/partidas-unit.cjs`.
Integração aprovada: `testes/administracao.sh controle_fluxo biblioteca
blocos_biblioteca confirmacao_exclusao cores_comandos pwa`, banco/SMTP descartáveis.
Cobertura: aninhamento misto, continuidade após break, programa sem continuação,
stop no mesmo tick e isolado por jogador, validação/limites, atualização 006→007,
DDL do zero/reexecução, programa antigo intacto, operandos SQL e referências,
gravação/publicação/prévia, cascata de Se, comparação local/servidor, mobile 320 px,
offline, exclusão confirmada, cores administrativas e atualização de PWA.
Logs no dev: `runtime/fluxo-unit.log`, `runtime/fluxo-integracao.log`;
imagens `runtime/fluxo-editor-desktop.png`, `runtime/fluxo-biblioteca.png`,
`runtime/fluxo-mobile.png`.

Publicação exige reconstruir **web** (migrações na imagem) e **websocket**
(interpretador/repositório na imagem). Conferir partidas e reservas imediatamente
antes de reiniciar; preparar backup e imagens de retorno. Aplicar a imagem web
nova com os assets ainda antigos migra o banco; depois atualizar WebSocket e,
com ambos saudáveis, fixar o checkout no novo commit para expor os comandos.
Não reiniciar o original nem o banco. Atualizar a PWA dos clientes depois.

Publicação concluída nessa ordem: imagens preparadas no dev, backup protegido,
web novo/migração 007, WebSocket novo e checkout no commit testado. Consulta de
salas antes do deploy e novamente imediatamente antes de reiniciar o WebSocket
encontrou zero instâncias, jogadores e reservas nos três labirintos. Somente os
dois serviços experimentais foram recriados; os três containers do original e
o banco experimental conservaram IDs e horários de início.
Backup em `/srv/backups/baborace-fisica/antes-controle-fluxo-20261213-161904.sql`
(permissão 600, diretório fora da raiz web). Imagens anteriores preservadas em
`baborace-fisica-web:antes-controle-fluxo-20261213` e
`baborace-fisica-websocket:antes-controle-fluxo-20261213`.

Validação externa aprovada: nove assets iguais ao commit, interpretador/física/
repositório dentro da imagem Node com hashes correspondentes, CHECK/catálogo 007
instalados e checksum da migração confirmado. Os seis serviços estão saudáveis.
Atualizador público ativa PWA 13; campos de condição, + interno, resultado finito
com break/stop e layout em 320/390/1440 px verificados com documento somente no
navegador, sem criar programa ou partida público. Logs no checkout de execução:
`runtime/fluxo-publicacao.log`, `runtime/fluxo-navegador-publico.log`,
`runtime/fluxo-deploy-web.log`, `runtime/fluxo-deploy-websocket.log` e
`runtime/fluxo-partidas-antes-websocket.log`. Manifesto de retorno em
`runtime/fluxo-antes.json`; imagens `runtime/fluxo-publico-{320,390,1440}.png`.

Retorno: código e imagens do tag anterior preservam o banco/migração 007, mas
o interpretador antigo não entende os novos tipos. Programas já gravados com
Se/Saia do laço/Pare exigem código novo para abrir/executar. Não apagar esses
programas nem restaurar backup sobre edições posteriores como retorno normal.
Reorganização de versões da biblioteca e lista de undo continuam em discussão;
não foram implementadas por esta entrega.

## Atualização: confirmação de exclusão e diagnóstico do versionamento

Desenvolvimento em `/srv/baborace-miniaturas`, branch `codex/confirmacao-exclusao`.
Base `637802d`, retorno `rollback/antes-confirmacao-exclusao-20261213`.
Publicação pelo checkout `/srv/baborace-biblioteca`, fixado no commit testado;
o branch continua no desenvolvimento. Apenas frontend/documentação/testes;
sem alteração no DDL/API/servidor ou no fluxo de versionamento.
Implementação `99ca76f`, publicada em 13/12/2026 às 10h55 (America/Bahia).
Branch e tag de retorno enviados ao GitHub.

**×** em comandos/variáveis e **Delete** agora perguntam **Quer mesmo apagar?**.
Cancelar recebe o foco inicial; Enter nesse botão ou Escape cancela. O aviso
de Repete/Loop inclui os comandos internos. Variáveis usadas continuam protegidas.
Enter/Espaço no botão × o ativam sem executar o programa ou alternar o painel.
Confirmações repetidas são ignoradas; respostas atrasadas não atingem outro
documento nem outro objeto com ID reutilizado. Remover um laço reposiciona o
marcador quando ele estava dentro da subárvore; apagar um irmão anterior conserva
o ponto de inserção relativo aos restantes. Modal tem nome/descrição acessíveis.
Cache PWA `baborace-lab-12`.

Testes aprovados com banco e SMTP descartáveis:
`testes/administracao.sh confirmacao_exclusao biblioteca pwa`.
Log `runtime/exclusao-integracao.log`, imagens `runtime/exclusao-desktop.png` e
`runtime/exclusao-mobile.png` (320×568), no desenvolvimento. Cobertura inclui
cancelamento sem escrita, árvore aninhada, persistência/reload, teclado/toque,
variáveis referenciadas, alvo obsoleto e atualização offline preservando programas.

**Correção da afirmação anterior sobre a biblioteca:** usuário carregou o único
card do Gigante, editou e encontrou apenas o alterado. Reproduzido em banco
descartável: rascunho com Força X 10 passa a 25, mesmo ID, revisão 2→3, um único
card ao voltar ao lobby. `carregarDaBiblioteca` usa `repo.recuperar` para rascunho;
o autosave altera o registro. A revisão conta conflitos e não conserva snapshots.
`repo.novo` só é usado ao carregar uma publicação e cria cópia antes de editar.
Servidor rejeita salvar publicação; esse código foi conferido também na imagem
em execução, com hash igual ao checkout. Asset público do repositório também igual.
Consulta somente leitura de produção encontrou oito rascunhos e zero publicações
no momento da verificação; no Gigante havia quatro rascunhos (um vazio). Não é
possível atribuir um ID ao navegador do usuário sem a identidade desse navegador.
O modal lista apenas seus rascunhos e as publicações, ocultando rascunhos vazios.
Evidências no dev: `runtime/diagnostico-rascunho.cjs`, `.log` e `.png`.
Nenhum programa/partida público foi criado ou alterado para esse diagnóstico.

**Ainda em discussão:** separar Meus rascunhos de Biblioteca publicada, manter
consolidados imutáveis e criar uma versão em preparação na primeira alteração,
vinculada à origem. Preservar a ação explícita Gravar e publicar até outra decisão.
Não apresentar essa proposta como já entregue. Undo não foi implementado:
proposta de histórico limitado por rascunho no IndexedDB, ações de edição agrupadas,
restauração de blocos/variáveis, desfazer/refazer e salvamento da restauração como
edição nova com revisão atual. Sem desfazer estado da corrida ou publicações.

Retorno: fixar o checkout de execução em `637802d` ou no tag acima e atualizar a
PWA dos clientes. Formato e dados permanecem compatíveis; serviços não precisam
ser reiniciados.

Validação externa aprovada: cinco assets idênticos ao commit, atualizador ativa
PWA 12 e modal real testado em 390/1440 px com documento somente no navegador,
sem criar programa ou partida público. Cancelar preserva a árvore; Apagar remove
o laço completo. IDs/horários dos seis containers conservados, sem reiniciar jogos.
Evidências no checkout de execução: `runtime/exclusao-publicacao.log`,
`runtime/exclusao-navegador-publico.log`, `runtime/exclusao-publico-mobile.png` e
`runtime/exclusao-publico-desktop.png`. O original conserva seus arquivos locais
anteriores; main não recebeu alterações.

## Atualização: cards da biblioteca e blocos com abas

Desenvolvimento em `/srv/baborace-miniaturas`, branch `codex/cards-blocos`.
Base `358467c`, retorno `rollback/antes-cards-blocos-20261213`.
Publicação pelo checkout `/srv/baborace-biblioteca`, fixado no commit testado;
o branch permanece no desenvolvimento. Nenhuma alteração de DDL/API/servidor.
Implementação `1ac12fc`, publicada em 13/12/2026 às 10h40 (America/Bahia).
Branch e tag de retorno enviados ao GitHub.

**Meu programa** é o título padrão de um rascunho; registros distintos podem ter
esse mesmo título. Nenhum registro foi excluído ou renomeado. Os cards distinguem identificador,
rascunho/publicação, número/origem da versão e contagem de comandos/variáveis.
Cada card mostra a árvore completa, somente leitura, usando o mesmo desenho do
editor. Rascunhos vazios são ocultos após conferir o conteúdo, também offline;
os registros ficam preservados. Paginação/aberturas repetidas deduplicam
por registro, sem agrupar pelo título; gerações descartam respostas antigas.
Edições locais pendentes substituem a entrada do mesmo rascunho no servidor;
conflitos locais continuam separados para recuperação. Prévia lê a API existente,
com até três consultas simultâneas. Carregar publicação continua criando cópia.

Blocos têm aba no canto superior esquerdo, padding e largura pelo conteúdo até o
limite do container; quebram campos de linha e crescem com os comandos internos.
Repete e Loop conservam borda 2 px, sombra e gradação por ancestral. O flag de cor
continua ao vivo e vale também nas prévias. Marcadores mostram somente **+**, com
margem, à direita; verde indica a posição ativa. Não há botão Entrar: + interno e
seta para a direita fazem a navegação.

O campo de valor reúne edição numérica e lista de variáveis. Digitar substitui
a referência por literal; aceita vírgula/ponto decimal e marca entrada inválida,
sem transformar texto em zero. Novas variáveis aparecem após criação. Destino
continua dropdown, sem a palavra visual "Variável". Repete acrescenta "vezes".
Alt+↓ abre opções, setas/Enter selecionam, Escape fecha. Com opções fechadas,
↓ mantém o valor e posiciona a inserção depois do comando; Enter executa.

Módulos novos: `programa_visual.js/.css`, `campo_valor.js` e
`biblioteca_programas.js`, incluídos no cache PWA `baborace-lab-11`.
Os testes também expuseram concorrência entre a carga inicial offline/online do
catálogo e entre fechar/reabrir o modal: geração da consulta impede catálogo
antigo de sobrescrever o atual; evento close atrasado não cancela modal reaberto.

Testes aprovados: `testes/administracao.sh blocos_biblioteca biblioteca
cores_comandos pwa selecao_labirinto`, com banco/SMTP descartáveis. Cobrem cards
sem duplicação, rascunhos vazios locais/servidor ocultos, cópia de publicação,
campos de variável/literal, navegação, + nos laços, persistência, execução local
e servidor, conflitos, reconexão, autorização e atualização ao vivo de cores,
contraste, atualização da PWA e funcionamento offline. Log no desenvolvimento:
`runtime/cards-integracao.log`. Visual em 1440, 390 e 320 px e conferência extra
com oito níveis de laços: `runtime/cards-biblioteca-integracao.png`,
`runtime/cards-mobile-390.png`, `runtime/cards-mobile-320.png`,
`runtime/cards-editor-desktop.png` e `runtime/cards-profundo.png`.
As prévias externas usam documentos de exemplo no navegador, sem criar
programas/partidas públicos; os testes que gravam dados usam somente o banco isolado.

Validação pública aprovada: atualizador ativa PWA 11 e a biblioteca real abre;
exemplos somente no navegador conferem abas, campo de valor/variável, + compacto,
cards somente leitura e exclusão visual de rascunhos vazios em desktop/celular.
Os dez assets conferidos são idênticos ao commit; IDs/horários dos seis containers
conservados, sem reiniciar partidas. Evidências no checkout de execução:
`runtime/cards-publicacao.log`, `runtime/cards-navegador-publico.log`,
`runtime/cards-publico-desktop.png`, `runtime/cards-publico-mobile.png` e
`runtime/cards-publico-editor.png`.

Retorno: fixar `/srv/baborace-biblioteca` em `358467c` ou no tag acima e atualizar
a PWA dos clientes. Formato dos programas persistidos e dados permanecem compatíveis.

## Atualização: seleção do labirinto e rolagem no celular

Branch de desenvolvimento `codex/selecao-labirinto`, em `/srv/baborace-miniaturas`.
Base `8313a51`, retorno `rollback/antes-selecao-labirinto-20261213`.
Publicação pelo checkout `/srv/baborace-biblioteca`, fixado no commit testado;
o branch permanece disponível no desenvolvimento para próximas alterações.
Implementação `c60a9b0`, publicada em 13/12/2026 às 09h55 (America/Bahia).
Branch e tag de retorno enviados ao GitHub.

Diagnóstico reproduzido no site: escolher Aristeu alterava os detalhes, mas a
borda permanecia em Oficina. A classe `selecionado` só era recalculada ao
reconstruir o catálogo, como após uma reconexão, e o clique não a atualizava.
Evidências anteriores à correção no dev: `runtime/diagnostico-selecao.log` e
`runtime/diagnostico-selecao-borda-presa.png`.

Cada escolha agora atualiza imediatamente o destaque e `aria-pressed`. Miniatura,
título, botão e área do cartão selecionam o mesmo mapa; o botão conserva acesso
por teclado. Em telas até 800 px, o clique rola até partidas/treino, com animação
suave ou imediata conforme movimento reduzido. Reconexões e reconstruções
automáticas não solicitam rolagem. Durante a carga, ações ficam desabilitadas;
respostas antigas de mapas, erros e listas de partidas não substituem a escolha
atual. A lista periódica só é substituída quando a resposta vigente chega.

Cache PWA `baborace-lab-10`. Sem mudanças de servidor, API, DDL ou dados;
publicação somente por arquivos web, sem reiniciar serviços.

`testes/administracao.sh selecao_labirinto biblioteca pwa` aprovado com banco
descartável. Cobre seleção por clique/toque/teclado, reconexão, respostas fora
de ordem, uso offline, rolagem em 390×844 e 320×568 (com movimento reduzido),
entrada/execução em treino e grupo, reconexão solo e atualização da PWA preservando
programas/preferências. Evidências no desenvolvimento:
`runtime/selecao-integracao.log` e `runtime/selecao-mobile-*.png`.

Conferência no site aprovada: atualizador ativa PWA 10, miniatura/botão/título
selecionam corretamente, borda acompanha a escolha e a rolagem móvel exibe as
ações. Reconexão mantém a seleção e não força rolagem. Assets idênticos ao commit;
IDs e horários de início dos seis containers preservados. Nenhuma partida
reiniciada ou programa público criado. Logs e imagem no checkout de execução:
`runtime/selecao-publicacao.log`, `runtime/selecao-navegador-publico.log` e
`runtime/selecao-publico-mobile.png`.

Retorno: fixar o checkout de publicação em `8313a51` (ou no tag acima) e usar o
atualizador da PWA nos clientes. Banco e serviços continuam os mesmos.

## Atualização: miniaturas, inserção à direita e seta nos campos numéricos

Branch `codex/miniaturas-insercao`, base `bbea388`, retorno
`rollback/antes-miniaturas-insercao-20261212`. Desenvolvimento/verificação em
`/srv/baborace-miniaturas`; execução em `/srv/baborace-biblioteca` após publicação.
Implementação `f454549`, publicada em 13/12/2026 às 00h01 (America/Bahia).
Branch e tag de retorno enviados ao GitHub; desenvolvimento destacado nesse commit.

Todos os marcadores de inserção medem **1/6** da largura do bloco principal,
sem diminuir nos níveis internos, e ficam à direita do respectivo nível.
O marcador ativo continua verde. Seta para baixo dentro de um campo numérico
preserva o valor, transfere o foco à Programação e posiciona **Inserir aqui**
imediatamente depois do comando, no mesmo nível. Depois de Repete, fica fora
dele; depois de um comando interno, continua dentro do respectivo laço.

Cada labirinto na entrada tem miniatura SVG das paredes e objetos iniciais,
gerada a partir da geometria publicada, sem simular partidas. Usa a consulta
de leitura existente; miniaturas são guardadas separadamente no IndexedDB
(`miniatura:<id>`) e continuam visíveis offline. Carregar uma miniatura não
marca o labirinto como preparado para treino offline. Sem mudança no DDL/API.
Cache PWA `baborace-lab-9`, incluindo o novo módulo `miniatura_labirinto.js`.

`testes/administracao.sh biblioteca pwa` aprovado com banco descartável: DDL
do zero, atualização, programas salvos, execução local/servidor, reconexão,
miniaturas distintas/offline, ArrowDown sem mudar o número e inserção posterior
no lugar correto, além da atualização da PWA com preservação dos programas.
Evidência: `runtime/miniaturas-integracao.log` no desenvolvimento.
Conferência no Chrome em 1440×1000, 390×844 e 320×568, nos dois modos de cor:
largura constante entre níveis, alinhamento à direita e teclado aprovados.
Prévia sem gravar programas ou criar partidas públicas; imagens e medidas em
`runtime/miniaturas-visual.log`, `runtime/miniaturas-*.png`.

Publicação feita somente pelos assets no bind mount, sem reiniciar serviços
ou alterar dados. Retorno de código: `codex/visual-repete-loop` no checkout de
execução; atualizar a PWA dos clientes após voltar. Original e `main` preservados.

Validação pública aprovada: atualizador ativa PWA 9, todas as miniaturas aparecem,
ArrowDown preserva o valor e posiciona o marcador depois do comando aninhado;
largura de 1/6 e alinhamento à direita confirmados na tela móvel. Os seis assets
conferidos são idênticos ao commit, e os seis containers conservam IDs/horários de
início. Nenhuma partida reiniciada nem programa público criado. Logs no checkout
de execução: `runtime/miniaturas-publicacao.log` e
`runtime/miniaturas-navegador-publico.log`.

## Atualização: Repete e Sempre com o mesmo tratamento visual

Branch `codex/visual-repete-loop`, base `478a40f`, retorno
`rollback/antes-visual-repete-loop-20261212`. Desenvolvimento em
`/srv/baborace-lacos`; execução em `/srv/baborace-biblioteca` após publicação.
Implementação `b738e01`, publicada em 12/12/2026 às 23h34 (America/Bahia).
Branch e tag de retorno enviados ao GitHub; desenvolvimento destacado nesse commit.

Repete e Sempre (tipo `loop`, rótulo **Loop**) têm borda de 2 px, contra 1 px nos outros
comandos, a mesma sombra e gradação de 4% por ancestral Repete ou Loop. A gradação
considera também aninhamento misto. Padding compensado mantém o conteúdo no lugar.
Botões **+**, largura dos marcadores, campos e funcionamento dos comandos preservados.
Com o flag de cor desligado, a gradação continua somente no título. Cache PWA 8.

Conferência visual no Chrome em 1440×1000, 390×844 e 320×568, nos dois modos de cor:
bordas, sombra, igualdade de tons no mesmo nível, aninhamento misto, ausência das
linhas e uniformidade dos marcadores aprovados. Evidências em
`runtime/lacos-visual.log` e `runtime/lacos-*.png` no desenvolvimento.
Somente assets web, sem migração/reinício. Retorno: `codex/tons-repete` no checkout
de execução, preservando serviços/dados e atualizando o cache dos clientes.

Validação pública aprovada com PWA 8, três tamanhos de tela e ambos os modos de
cor. Assets idênticos ao commit; IDs/horários dos seis serviços preservados.
Logs no checkout de execução: `runtime/lacos-publicacao.log` e
`runtime/lacos-navegador-publico.log`. Nenhuma partida reiniciada.

## Atualização: tons sutis nos Repete aninhados

Branch `codex/tons-repete`, base `23300f0`, retorno
`rollback/antes-tons-repete-20261212`. Desenvolvimento em `/srv/baborace-repete`;
publicação pelo checkout `/srv/baborace-biblioteca`.
Implementação `c333faa`, publicada em 12/12/2026 às 23h26 (America/Bahia).
Branch e tag de retorno enviados ao GitHub; desenvolvimento destacado nesse commit.

O tom de Repete escurece 4% por Repete ancestral. Fundo e título recebem o mesmo
tom; botões **+**, campos e outros tipos mantêm suas cores. Com o flag de cor da
instância desligado, só o título recebe a gradação. O cálculo é somente visual:
não altera o programa nem a execução. Cache PWA `baborace-lab-7`.

Prévia no Chrome em 1440×1000 e 390×844, nos dois modos de cor: três níveis com
escurecimento sutil, contraste de texto acima de 4,5:1 e cores dos controles
preservadas. Evidências em `runtime/repete-visual.log` e `runtime/repete-*.png` no
desenvolvimento. Nenhum programa, partida ou configuração público alterado no teste.
Publicação somente de assets web, sem migração/reinício. Retorno de código:
`codex/blocos-programacao-limpos`, mantendo banco/serviços e atualizando o cache
dos clientes conforme necessário.

Verificação pública aprovada com PWA 7, três níveis, dois tamanhos de tela e os
dois modos de cor. Assets idênticos ao commit e IDs/horários dos seis serviços
preservados. Logs no checkout de execução: `runtime/repete-publicacao.log` e
`runtime/repete-navegador-publico.log`. Nenhuma partida reiniciada.

## Atualização: delimitação dos blocos e marcadores de inserção

Branch `codex/blocos-programacao-limpos`, base `30a86c6`, retorno
`rollback/antes-blocos-limpos-20261212`. Desenvolvimento/verificação em
`/srv/baborace-blocos`; publicação pelo checkout `/srv/baborace-biblioteca`.
Implementação `aa6b96c`, publicada em 12/12/2026 às 23h14 (America/Bahia).
Branch e tag de retorno enviados ao GitHub; desenvolvimento destacado nesse commit.

Repete recebe sombra suave, inclusive quando aninhado. As linhas verticais de
hierarquia foram removidas; o recuo continua indicando os níveis. Todos os **+**
têm fundo azul opaco uniforme. Os marcadores, incluindo **Inserir aqui**, medem
um terço do bloco principal, usando o container `#programa` como referência,
sem reduzir a largura novamente nos níveis internos. O marcador atual mantém
o destaque verde. Funciona com `cor_da_instancia_do_comando` ativado ou desativado.

Somente CSS e versão da PWA mudaram no aplicativo; cache `baborace-lab-6`.
Não há migração ou mudança no servidor. Publicação por troca de branch no bind
mount, sem reiniciar serviços. Retorno: `codex/cores-instancias-comandos` no mesmo
checkout; para clientes PWA, distribuir outra versão do cache se necessário.

Conferência visual com Chrome: 1440×900, 800×900, 390×844 e 320×568, nos dois modos
de cor. Sombra de Repete, ausência das linhas, cor uniforme e largura de um terço
em três níveis verificados; nenhum programa/partida/configuração público alterado
na prévia. Evidências locais: `runtime/blocos-visual.log`,
`runtime/blocos-desktop-*.png` e `runtime/blocos-mobile.png` no desenvolvimento.

Validação pública passou: atualizador ativa PWA 6, estilos conferidos em três
níveis na viewport móvel, assets CSS/versão idênticos ao commit. Os seis containers
conservaram IDs e horários de início; nenhuma partida reiniciada. Logs no checkout
de execução: `runtime/blocos-publicacao.log` e `runtime/blocos-navegador-publico.log`.

## Atualização: cor de toda a instância do comando

Branch `codex/cores-instancias-comandos`, base `a522448`, retorno
`rollback/antes-cores-comandos-20261212`. Desenvolvimento/testes em
`/srv/baborace-cores`; checkout de execução permanece `/srv/baborace-biblioteca`.
O branch `codex/atualizacao-pwa` permanece preservado. Publicado em 12/12/2026
às 23h02 (America/Bahia), com autorização explícita do usuário para reiniciar a
partida ativa. Implementação `6bdd71a`, branch e tag de retorno enviados ao GitHub.
Checkout de execução em `codex/cores-instancias-comandos`; desenvolvimento
destacado em `bfb740d`.

`cor_da_instancia_do_comando` vem `true`: o corpo inteiro do bloco na Programação
recebe a cor do tipo; filhos em Repete/Loop conservam suas próprias cores. Textos
escuros, campos contrastantes, ponto de inserção e destaque de execução preservados.
`false` retorna ao visual anterior, com somente o título colorido.

Administração → **Aparência da Programação** (`html/admin_editor.php`), protegida
pelo login administrativo existente, CSRF e revisão otimista. Migração aditiva
`006_cores_comandos.sql`: tabela `configuracoes_editor`, padrão, revisão e auditoria.
Leitura pública em `configuracoes_editor.php`; alteração exige administrador.
Nenhuma migração anterior foi modificada.

WebSocket transmite `configuracao_editor`, na primeira consulta/reconexão e ao
salvar; consulta de recuperação a cada cinco segundos. A aplicação troca somente
o estilo, sem remontar campos, alterar o programa, cursor, zoom ou execução.
IndexedDB guarda a última opção para treino offline; revisões antigas são ignoradas.
Cache PWA `baborace-lab-5`; usar **Atualizar aplicativo** para sair da versão anterior.

`testes/cores_comandos.cjs` cobre DDL vazio/upgrade/reaplicação, autorização/CSRF,
validação/conflito de revisão, cores de todos os tipos/aninhamento, contraste mínimo
de 4,5:1 nos textos/campos verificados, atualização ao vivo sem perda de foco/cursor,
offline/reconexão, aviso perdido e toque. Capturas `runtime/cores-comandos-*.png`
no worktree de desenvolvimento. Os testes usam banco descartável e SMTP de captura.

Passaram as suítes `administracao`, `biblioteca` e `cores_comandos` em
`runtime/cores-integracao-final.log`; `pwa` passou em `runtime/cores-pwa-final.log`.
O teste histórico da PWA agora entra pelo lobby: o código antigo tinha uma corrida
na primeira abertura por URL entre catálogo local vazio e conexão do WebSocket.
Isso não altera o aplicativo antigo; evita usar essa corrida como pré-condição do
teste de atualização. Verificação de sintaxe PHP/JS e `git diff --check` sem erros.

Imagens `baborace-fisica-web` e `baborace-fisica-websocket` reconstruídas e containers
substituídos após a autorização. Os três serviços experimentais estão saudáveis.
O banco experimental e os três containers do original conservaram IDs e horários
de início. Build: `runtime/cores-build-publicacao.log` no desenvolvimento.
Backup antes da migração: `runtime/baborace-fisica-antes-cores-20261212.sql`,
permissão 600, no checkout de execução. Migração 006 aplicada antes da troca dos
arquivos web; flag `true`, revisão 1. Logs no checkout de execução:
`runtime/cores-migracao-publicacao.log` e `runtime/cores-deploy-publicacao.log`.

Validação pública: assets HTTPS idênticos ao commit, PWA 5 ativada pelo atualizador,
flag booleano `true` na consulta pública e recebido por WebSocket, administração
protegida e prévia dos blocos/filhos com a cor do tipo. Nenhum programa, partida
ou publicação de teste criado no público. Logs: `runtime/cores-publicacao.log`
e `runtime/cores-navegador-publico.log`. Nenhum e-mail real foi enviado.

Implantação: reconstruir imagens web/WebSocket e aplicar a migração 006 antes
de servir os novos arquivos. Reiniciar WebSocket encerra instâncias voláteis;
não interromper uma partida ativa sem combinar com o usuário. Programas salvos
permanecem no banco. O original `/baborace/` continua independente.

Retorno visual imediato: desmarcar a opção e salvar no admin. Retorno de código:
selecionar `codex/atualizacao-pwa` no checkout de execução e reconstruir seus
serviços, preservando banco/volume e a migração aplicada; não remover dados.

## Atualização: PWA presa na versão anterior

Branch `codex/atualizacao-pwa`, base `14d0956`, retorno
`rollback/antes-atualizacao-pwa-20261212`. Desenvolvimento/teste em
`/srv/baborace-pwa`; publicação pelo checkout `/srv/baborace-biblioteca`.
O branch `codex/volume-som` permanece preservado.

Implementação `2a96b9b`, publicada em 12/12/2026 às 22h20 (America/Bahia).
Branch e tag de retorno enviados ao GitHub; worktree de desenvolvimento destacado
nesse commit. O checkout de execução acompanha `codex/atualizacao-pwa`.

Reproduzido: o cache da interface anterior ao volume continua ativo após recarga
comum, enquanto o worker novo aguarda. `html/atualizar.html` busca a versão atual,
solicita sua ativação, confirma a versão ativa e retorna ao lobby nesta aba.
Há link **Atualizar aplicativo** no lobby. O atualizador e seus scripts ficam
fora da lista de cache; falha de rede oferece nova tentativa. Identidade anônima,
IndexedDB/programas e preferências são preservados; outras abas não são recarregadas.
Os controles de som aparecem dentro da partida/treino, no canto superior direito.

Cache atual `baborace-lab-4`; incrementar `html/versao.js` nas próximas mudanças
dos assets. Esse arquivo é comum ao worker e ao atualizador. A atualização normal
em segundo plano continua aguardando as abas antigas; a ativação antecipada só
aceita a solicitação da página de atualização. Não há mudança de banco/servidor
nem necessidade de reiniciar serviços para esta entrega.

`bash testes/administracao.sh pwa audio` passou com banco descartável e SMTP de
captura: reproduz o cache antigo real do commit `275b6be`, verifica a atualização,
preservação de programa/identidade/preferências/outra aba, falha e repetição,
atualização já corrente, recarga offline e regressões de volume/toque/layout.
Logs e captura: `runtime/pwa-integracao.log` e `runtime/pwa-atualizada-mobile.png`
no worktree de desenvolvimento. Não houve envio de e-mail real.

Verificação pública: oito arquivos servidos por HTTPS correspondem ao commit;
o link do lobby atualiza para a versão 4 no Chrome em viewport móvel, conserva
identidade/volume e retorna à entrada sem erros. Os seis serviços do original e
experimental conservaram IDs e horários de início. Logs no checkout de execução:
`runtime/pwa-publicacao.log` e `runtime/pwa-navegador-publico.log`. Nenhum programa,
partida ou publicação de teste foi criado no ambiente público.

Retorno do checkout: `codex/volume-som`, sem migração/reinício. Clientes que já
atualizaram podem conservar os assets novos até fechar todas as abas da PWA.
Se precisar distribuir outro conjunto de assets de imediato, mantenha o
atualizador e publique uma nova versão de cache; não limpe dados do site para
forçar retorno, pois isso remove a identidade que acessa os rascunhos privados.

## Atualização: volume do som

Branch `codex/volume-som`, base `275b6be`, retorno
`rollback/antes-volume-som-20261212`. Desenvolvimento/teste no worktree
`/srv/baborace-volume`; execução continua em `/srv/baborace-biblioteca` após a
troca para o branch novo. O branch `codex/comando-multiplicar` permanece preservado.
Implementação `303e1a5`, publicada em 12/12/2026 às 21h13 (America/Bahia), no
checkout de execução. O worktree de testes está destacado nesse commit.

Controle de 0% a 100% no canto superior direito, junto de **Som ativado**, com
percentual visível. Padrão 75%; máximo quatro vezes o ganho anterior (25% equivale
ao anterior). Preferência em `localStorage`, chave `baborace.volume`, separada do
checkbox. Um GainNode comum aplica o volume a todos os impactos, com transição
curta para evitar estalos. Volume zero e checkbox desligado silenciam; nós de cada
impacto são desconectados ao terminar. Funciona no treino e no grupo.

Os botões Ajuda/Sair ficam na mesma linha para acomodar o slider no celular sem
aumentar a barra de 136 px. Cache PWA `baborace-lab-3`; fechar e reabrir abas/PWA
permite a atualização. Não há nova migração, alteração do servidor ou necessidade
de reiniciar partidas. A entrega só modifica arquivos web e documentação/testes.

`testes/audio.cjs` passou: verifica o sinal real do Web Audio, a proporção do ganho,
volume zero/mute, persistência após recarga, cache atualizado, toque e cinco
tamanhos de tela. Runner: `bash testes/administracao.sh audio`, em banco descartável
e SMTP de captura. Evidência: `runtime/volume-integracao.log` e
`runtime/volume-mobile.png` no worktree de desenvolvimento.

O HTTPS público entrega HTML, CSS, áudio e service worker idênticos ao commit,
verificados em `runtime/volume-publicacao.log` no checkout de execução. Os seis
containers dos ambientes original/experimental conservaram IDs e horários de
início; nenhuma partida foi reiniciada. Não houve migração nem e-mail real.

Retorno: selecionar `codex/comando-multiplicar` no checkout de execução. Como são
assets web, não precisa reconstruir/reiniciar os serviços; PWA com versão nova
em cache exige fechar abas e atualizar/remover seu cache pelo navegador.

## Atualização: comando Multiplique

Branch `codex/comando-multiplicar`, base `f7ef56c`, com retorno em
`rollback/antes-multiplicar-20261212`. Desenvolvimento e testes no worktree
`/srv/baborace-multiplicar`; a publicação utiliza o checkout já existente
`/srv/baborace-biblioteca` com o branch novo. O branch `codex/biblioteca-objetos`
permanece preservado em `f7ef56c`. Implementação `43439ec`, publicada em
12/12/2026 às 20h52 (America/Bahia), com os três serviços saudáveis. O worktree
de testes está destacado nesse commit; o checkout de execução segue o branch novo.

O bloco **Multiplique** seleciona uma variável e multiplica seu valor pelo fator
informado; valor inicial do fator 2, com suporte a zero, negativos, decimais e
referência a outra variável, como os demais operandos. Exige variável declarada.
O interpretador comum aplica a mesma operação no servidor e no treino, com limite
absoluto de 10⁹ e interrupção apenas do programa afetado quando excedido.

`005_comando_multiplicar.sql` acrescenta o comando e os parâmetros `destino` e
`valor`, preservando 001–004. A interface, ajuda e cache PWA foram atualizados.
Cache `baborace-lab-2`: a instalação busca os assets novamente na rede; o worker
novo aguarda o fechamento das abas antigas antes de assumir.

Verificação: 23 testes unitários e suítes de administração/biblioteca aprovados.
A integração verificou instalação e
upgrade de 004 com programa existente, reexecução do migrador, persistência/leitura/
publicação do comando, resultados iguais no servidor e no treino, além da inserção
e execução pelo celular. Logs ficam em `runtime/multiplicar-*.log` no worktree de
testes. Usar SMTP de captura para a suíte; nenhum e-mail real é necessário.

A validação pública passou em viewport 390×844 com toque: gesto horizontal na
faixa, inserção de blocos, variável/dropdown, multiplicador e execução `7 × 3 = 21`,
persistência SQL e cache PWA versão 2. Não substitui teste em aparelho físico.
Logs/captura no checkout de execução: `runtime/multiplicar-mobile-publico.log` e
`runtime/multiplicar-mobile-publicado.png`. O rascunho privado usado na verificação
foi removido; não houve publicação/opinião nem envio de e-mail real.

A migração 005 foi aplicada, com `destino` e `valor` cadastrados. Backup anterior:
`runtime/baborace-fisica-antes-multiplicar-20261212.sql` (600, fora do Git).
Deploy: `runtime/deploy-multiplicar-20261212.log`. Os containers do original
`/baborace/` conservaram os mesmos IDs e horários de início. Fechar e reabrir
as abas/PWA permite que o worker novo assuma e apresente o novo comando.

Para retornar apenas esta atualização, no checkout de execução, selecionar
`codex/biblioteca-objetos` e reconstruir o Compose `baborace-fisica`, preservando
volume/porta/credenciais. Não remover a migração nem os dados. Programas que já
usam Multiplique continuam gravados, mas precisam de uma versão com suporte ao
comando para executar; os programas anteriores seguem compatíveis.

## Entrega atual

As definições da conversa estão consolidadas em
[docs/ESPECIFICACAO.md](docs/ESPECIFICACAO.md), com rastreabilidade em
[docs/HISTORICO_DECISOES.md](docs/HISTORICO_DECISOES.md). Consultar esses documentos
antes de alterar escopo ou interpretar propostas antigas como decisões vigentes.
A expansão está no branch `codex/biblioteca-objetos`, checkout
`/srv/baborace-biblioteca`; a base de retorno é `d8319d9`, também marcada por
`rollback/antes-biblioteca-objetos-20261212`. O commit `77c951f` registra a primeira
consolidação da especificação e dos 70 pontos da conversa. O pedido posterior de
continuação e os defaults adotados também estão registrados nos documentos.

O [guia da biblioteca](docs/BIBLIOTECA.md) reúne uso, modelo de dados, defaults,
limites e retorno. A expansão foi implementada no commit `0c78b39`, enviada ao
GitHub e publicada em 12/12/2026, às 20h32 (America/Bahia), na rota experimental.
O branch e a tag de rollback estão no remoto. A validação pública foi concluída.

- Entrada `html/laboratorio.html`: lobby com três mapas, instâncias, vagas, reservas
  e carrinhos; treino local livre. Partidas públicas sempre compartilhadas.
- Editor com chips de variáveis somente leitura, dropdowns, Defina/Incremente,
  incremento negativo, execução com valores zerados e snapshot do programa.
- Migração 004: programa/árvore/operandos/variáveis normalizados, rascunhos privados,
  versões publicadas imutáveis, origem, opiniões fixas e uma opinião por identidade
  e versão. Gravação automática; publicação explícita. Cascatas e FKs verificadas.
- Revisão otimista, idempotência e IndexedDB preservam edições nas quedas e conflitos
  entre abas. A leitura relacional também é transacional. Não há replay de posições
  ou execução offline no servidor.
- Labirintos publicados guardam geometria, perfis e referências de imagens; mudar
  mapa/colocação/material exige outro labirinto. Arquivo e hash preservam a origem.
- Cadastro de objetos, caixas independentes, estáticos, sensores, chave/porta e
  objetivo. Impactos produzem deformação visual direcional e som opcional.
- Núcleos `html/physics-core.js` e `html/programa-core.js` comuns ao servidor e ao
  treino. `server/physics.cjs` mantém a API antiga como wrapper. Planck 1.4.2
  distribuído localmente com licença para funcionar offline.
- Reserva real por dez segundos; contagem antes da oferta solo; consentimento
  antes de voltar ao grupo. Saída explícita libera imediatamente. Inatividade
  padrão de 15 minutos, configurável em `html/admin_labirintos.php`.
- PWA com manifesto, cache público permitido e preparação de mapas/imagens;
  recarga offline testada. PHP/admin/identidade não entram no cache.
- Interface clássica conservada em `html/classico.html` e `html/game.php`; seus
  modos Original/Compartilhada continuam funcionando. O flag não muda o novo lobby.

## Verificação da expansão

O runner `testes/administracao.sh` utiliza banco descartável, projeto exclusivo e
SMTP de captura, removendo apenas seus próprios recursos. Não houve envio de
e-mail real. `runtime/suite-biblioteca-completa.log` registra aprovação de 19 testes
unitários, todas as suítes anteriores e as novas suítes de biblioteca e mapas.
`runtime/biblioteca-integracao-final.log` registra a repetição dirigida após os
ajustes de concorrência, também aprovada. Cinco rodadas de criação/publicação
simultânea por dois visitantes produziram versões consecutivas e distintas.
Transações de escrita usam READ COMMITTED com locks por visitante/família e
retry limitado de deadlock; leitura de programa usa snapshot REPEATABLE READ.
Em caso de falha o runner preserva o log do WebSocket
em `runtime/baborace-admin-test-*-websocket.log` antes de limpar o ambiente.

Cobertura: instalação vazia/upgrade/reaplicação, login/CSRF e privacidade,
consistência de revisões, publicação/opiniões, cascatas, confirmações perdidas,
conflitos entre abas, variável/runtime, salas isoladas, vagas concorrentes,
reserva/inatividade, eventos em duas telas, dez segundos reais, consentimento,
offline/PWA, câmera/zoom/teclado/imagens e desktop/celular. Capturas da entrega
estão em `runtime/biblioteca-*.png`, ignoradas pelo Git.

## Implantação e retorno da expansão

Em execução: projeto Compose `baborace-fisica`, porta 18116, volume
`baborace-fisica_database`, URL `https://host.simserv.com.br/baborace-fisica/`.
O novo checkout usa uma cópia privada do `.env` experimental; SMTP continua como
mount de `/etc/msmtprc` somente leitura. O Apache já possui a rota e não requer
alteração. Backup SQL antes da atualização: arquivo privado
`runtime/baborace-fisica-antes-biblioteca-20261212.sql` no novo checkout.

O deploy reconstruiu web e WebSocket e passou os bind mounts para
`/srv/baborace-biblioteca`. Os três serviços estão saudáveis. A migração 004 foi
aplicada sobre 001–003, preservando os seis carrinhos e as configurações existentes.
`runtime/deploy-biblioteca-20261212.log` registra essa atualização.

O teste pelo HTTPS público passou: lobby com três mapas, WebSocket, seis carros,
objetos, cookie HttpOnly/Secure isolado em `/baborace-fisica/`, treino, autosave,
service worker e redirecionamento administrativo sem sessão. Não houve envio de
e-mail nem criação de publicações/opiniões. O rascunho vazio e a identidade do
teste de treino foram removidos após a verificação. Evidência:
`runtime/verifica-publicacao-biblioteca.log` e `runtime/biblioteca-publicada-desktop.png`.

Os IDs/horários de início dos três containers do original e o conteúdo de sua
página inicial foram comparados antes/depois: permaneceram iguais. O checkout
original conserva apenas suas alterações locais anteriores; o checkout de retorno
continua limpo em `d8319d9`. `main` continua em `bddbb50`.

Para reverter o código sem remover programas ou tabelas novas:

```bash
cd /srv/baborace-fisica
docker compose -p baborace-fisica up -d --build --wait --wait-timeout 180
```

O checkout anterior permanece no branch `codex/fisica-compartilhada`, em `d8319d9`.
A migração 004 é aditiva; o código anterior continua com 001–003, ignorando as
tabelas novas. Não usar `down -v`, reaplicar seed ou restaurar backup para um retorno
normal. Para retomar esta entrega, executar o comando no novo checkout. Reinício
encerra partidas voláteis. PWA instalada pode conservar a interface nova no cache;
fechar abas e acessar `html/classico.html` permite usar a anterior imediatamente.

O original `/srv/baborace`, projeto `baborace-test`, porta 18096, e o `main` não
integram esta atualização. Preservar as alterações locais já existentes ali.

## Limites atuais

Sem login pessoal/recuperação entre dispositivos, votação por pessoa física,
clipboard/mover blocos, execução de `se`, sólidos deformáveis/Young ou replicação
horizontal do WebSocket. Coleta inicial é compartilhada e não reaparece; objetivo
emite evento sem encerrar automaticamente ou validar o programa. Imagens são
referenciadas por arquivo e não versionadas como binários no banco.

O áudio exige interação do navegador. PWA requer primeira visita online; recursos
não preparados não ficam disponíveis offline. Chrome foi testado em desktop e
viewport móvel; compatibilidade com outros navegadores, dispositivos e leitores
de tela precisa de validação específica. Cada alteração futura de assets requer
incrementar a versão do cache em `html/sw.js`.

## Histórico da entrega anterior

As seções abaixo conservam o handoff anterior, referente a `d8319d9` e suas bases.
Afirmações como “sem salas”, “sem reserva” ou “DDL 001–003” descrevem essa versão
anterior, e não a expansão acima.

## Entrega e isolamento

O branch `codex/fisica-compartilhada` está no worktree `/srv/baborace-fisica`.
Partiu de `ac0bb748436c2ad6215b3573a72fe3dc9e250dd9`, marcado por
`rollback/antes-fisica-compartilhada-20261212`. A entrega usa a tag
`entrega/fisica-compartilhada-20261212` (commit `4c37576`). A atualização do bloco
loop usa `entrega/loop-20261212`; o ponto de retorno desta atualização é
`rollback/antes-loop-20261212`, também em `4c37576`.

## Atualização: reconexão com contagem e modo solo

A entrega `entrega/modo-solo-20261212` acrescenta a espera de dez segundos e o
modo solo por tela. O retorno anterior é `rollback/antes-modo-solo-20261212`, em
`fbc7404`. O desenvolvimento e os testes ocorreram no checkout separado
`/srv/baborace-reconexao`, branch `codex/reconexao-solo`; a entrega foi integrada
por avanço direto no branch experimental `codex/fisica-compartilhada`.

- `html/conectividade.js` coordena início, grupo, espera e solo. A espera tem um
  prazo único de dez segundos desde a detecção, sem reinício a cada tentativa.
  Só depois desse prazo o diálogo oferece jogar sozinho. É possível continuar
  tentando e abrir a oferta depois pelo botão de status.
- `html/websocketa.js` envia uma sonda a cada dois segundos, exige resposta em
  cinco segundos, trata eventos offline/online e descarta conexões antigas.
  Abrir o transporte novamente não autentica automaticamente o jogador. Posições
  e programas offline não entram em fila. A retomada usa revisão, época, número
  da solicitação e identidade própria da aba, além do cookie existente.
- O modo solo ativa o motor Original, mantém os demais carros nas últimas posições
  vistas e não colide com eles. Programa, câmera e zoom permanecem na tela. Quem
  estava no Compartilhado precisa apertar Enter para executar localmente; quem
  estava no Original retoma a execução local pausada.
- O retorno ao Original preserva posição e programa, enviando só a posição atual.
  Depois de jogar localmente, retornar ao Compartilhado exige consentimento antes
  de ocupar o carrinho ou aplicar estados. Aceitar usa a posição autoritativa,
  mantém o código editado e interrompe sua execução até Enter. Recusar mantém solo
  com botão para voltar depois, sem novas perguntas automáticas.
- Os diálogos HTML são modais, acessíveis por teclado, com restauração de foco.
  Não bloqueiam o WebSocket. A física e o interpretador locais pausam enquanto
  estão abertos. Escape segue a opção secundária.
- `server/websocket.cjs` separa consulta/sonda de entrada/retomada; valida novamente
  modo, revisão e época antes de entrar. Serializa entrada/saída por carrinho para
  evitar que a saída da conexão antiga limpe uma entrada nova. Outra aba ocupando
  o carro é recusada, mesmo compartilhando o cookie. O jogador pode continuar solo
  ou abrir a seleção de outro carrinho sem perder a programação da tela atual.
- A saída deixa de depender de XHR síncrono, funcionando também sem rede. O servidor
  libera a associação ao fechar o socket; ping/pong a cada 2,5 s limita também a
  detecção de conexões silenciosamente perdidas no servidor.

Não há migração nova: o esquema continua nas versões 001–003 e a instalação vazia
continua válida. A publicação exige atualizar HTML/JS e reconstruir apenas o
WebSocket experimental; páginas já abertas precisam ser recarregadas para usar
a interface nova. O original em `/srv/baborace` permanece intacto.

Para reverter esta atualização, restaurar o código da tag de rollback em um
checkout e reconstruir o WebSocket com projeto **baborace-fisica**, porta **18116**
e o volume experimental existente. Não apagar o banco nem reaplicar o seed.
A tag já inclui a física compartilhada e o comando loop anteriores à reconexão.

Limites: funciona com a página já carregada, não com abertura/recarga offline.
A contagem começa quando a falha é detectada: até cerca de cinco segundos numa
queda silenciosa com a aba ativa, além dos dez de espera. Abas suspensas pelo
navegador podem detectar mais tarde. Não há reserva exclusiva do carro durante
a queda nem sincronização/reprodução do percurso solo. O carro que fica no mundo
do servidor pode ser empurrado; ao retornar, o jogador recebe essa posição atual.

Verificação desta atualização, em banco descartável e SMTP de captura:

- `runtime/suite-reconexao.log`: motor, administração/DDL, faixa, editor, câmera,
  zoom, enquadramento, carga de imagens e integração de física passaram.
- `runtime/reconexao-conectividade.log`: quedas curta e longa, falha silenciosa,
  dez segundos reais sem reiniciar o prazo, congelamento dos remotos, execução
  solo, consentimento antes de ocupar o carro, recusa/retorno manual, posição do
  servidor, manutenção do programa, retorno Original com uma posição sem fila,
  configuração alterada durante a entrada, disputa entre abas e saída offline.
- `runtime/reconexao-editor-final.log`: regressão do editor e dos loops após o
  ajuste da pausa do interpretador.
- Capturas desktop/celular: `runtime/conexao-perdida-desktop.png` e
  `runtime/conexao-retorno-mobile.png`. Esses artefatos ficam no checkout de
  desenvolvimento `/srv/baborace-reconexao`, ignorados pelo Git.

O runner agora aceita nomes de suítes para uma verificação dirigida, por exemplo
`bash testes/administracao.sh conectividade editor`, mantendo banco isolado e
limpeza do ambiente. Sem argumentos continua executando todas, incluindo a nova.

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
