# BaboRace — especificação consolidada da conversa

Atualizada em 13/12/2026. Este documento reúne os requisitos do histórico disponível,
incluindo correções posteriores. É uma consolidação, não uma transcrição literal.
O [histórico de decisões](HISTORICO_DECISOES.md) conserva a sequência da discussão.

## Como interpretar este documento

- **Entregue na base**: comportamento anterior, de `d8319d9`.
- **Implementado nesta expansão**: comportamento do branch `codex/biblioteca-objetos`,
  validado em banco descartável. O §14 relaciona a entrega aos requisitos abaixo.
- **Proposta técnica**: escolha sugerida para concretizar o requisito; não atribuir
  ao usuário uma decisão técnica que ele não tomou.
- **Em aberto**: detalhe que a conversa ainda não fixou. Não deve desaparecer
  durante a implementação nem ser tratado como decisão anterior do usuário.
- Uma correção posterior prevalece. Exemplo: chips mostram valores para debug,
  mas não permitem editar valores; publicação exige ação explícita, embora o
  rascunho seja salvo automaticamente.
- A autorização de implementação não remove a obrigação de preservar o ambiente
  anterior e permitir retorno. Não significa autorização para integrar no main.

## 1. Repositório, ambientes, administração e retorno

### Entregue

- Repositório GitHub `vpmammana/BaboRace`, informado inicialmente como
  `github.com/vpmammana/baborace.git`.
- Original: `/srv/baborace`, URL `https://host.simserv.com.br/baborace/`.
- Experimento: URL `https://host.simserv.com.br/baborace-fisica/`, banco e serviços
  separados do original. Checkout atual `/srv/baborace-biblioteca`; checkout
  anterior `/srv/baborace-fisica` preservado para retorno.
- Não substituir nem tirar o original do ar ao publicar o experimento.
- Branches separados, commits, push e pontos de rollback; main protegido contra
  push direto, force push e exclusão, com integração por pull request.
- Branch não se integra sozinho; um merge deliberado ainda é possível.
- Login administrativo por link enviado por e-mail, semelhante ao orch3.
- Somente **vpmammana@gmail.com** autorizado a administrar o BaboRace.
- Administração não exige que os jogadores tenham autenticação pessoal.
- Painel experimental: `/baborace-fisica/html/admin.php`; física em
  `/baborace-fisica/html/admin_fisica.php`.
- Configurações administrativas chegam às telas abertas pelo WebSocket.
- DDL deve instalar do zero e atualizar instalações existentes, com migrações
  numeradas e registro de checksum. Não alterar migrações já aplicadas.
- HANDOFF deve registrar entrega, testes, limitações e procedimento de retorno.

### Trabalho atual

- Branch `codex/rolagem-execucao`, checkout de execução `/srv/baborace-biblioteca`;
  desenvolvimento/verificação desta atualização em `/srv/baborace-miniaturas`.
- O branch fica no desenvolvimento; publicação fixa o checkout de execução no
  commit testado, permitindo novas edições no dev sem alterar o site.
- Base `29dfec1`, retorno `rollback/antes-rolagem-execucao-20261214`. A expansão anterior
  permanece no branch `codex/biblioteca-objetos`; seu retorno inicial é `d8319d9`.
- Desenvolver e testar fora dos bind mounts da aplicação pública.
- Não incluir credenciais, arquivos `.env`, tokens ou runtime nos commits.

## 2. Tabuleiro, câmera, zoom e carga das imagens — entregue

- Corrigir tabuleiro parcialmente escondido à esquerda e revisar enquadramento
  em desktop e celular, inclusive após redimensionamento e zoom.
- Aguardar carga válida da fantasia; tratar carga lenta/falha sem o antigo alerta
  “Não foi possível definir a posição da fantasia”.
- Zoom do labirinto por + e − em camada independente do zoom do navegador.
- Barra fixa superior e painel fixo de programação não acompanham esse zoom.
- Cada tela acompanha seu próprio carrinho; não o carrinho de outra tela.
- Maximizar a área útil visível do labirinto mantendo o carrinho local visível.
- Dois modos independentes de movimento da câmera:
  - `acompanhar`: acompanha continuamente o carro;
  - `margem`: carro anda dentro da região visível e a câmera começa a mover perto
    da borda, com margens percentuais configuráveis em X e Y.
- Três prioridades de enquadramento:
  - `labirinto`: prioriza manter as bordas do labirinto junto ao container;
  - `carrinho`: prioriza manter o carro no centro, admitindo margem exterior;
  - `adaptativo`: decide por dimensão; se a dimensão inteira couber, centraliza o
    labirinto nesse eixo; se exceder a viewport útil, limita o deslocamento às
    bordas nesse eixo. Largura e altura podem ter comportamentos diferentes.
- Os flags e as margens são definidos no painel administrativo, com atualização
  ao vivo pelo WebSocket, sem exigir recarga da página.

## 3. Editor, seleção de comandos e execução

### Entregue

- Clique em comando da faixa superior insere no ponto **Inserir aqui**.
- A/D selecionam comandos; S insere. Espaço alterna entre Comandos e Programação.
- Setas navegam pelo ponto de inserção e pelos blocos; direita entra e esquerda sai.
- Preservar edição de texto nos campos: esquerda/direita movem o cursor.
- Em campo numérico, seta para baixo não diminui o número: transfere o foco à
  Programação e posiciona **Inserir aqui** depois do comando, no mesmo nível.
- Com o labirinto em foco, atalhos de programação são encaminhados ao editor e
  não deslocam o container por scroll nativo.
- Corrigir faixa superior: comandos e seta não podem sobrepor a borda ou sumir.
- Delete solicita confirmação para apagar o próximo comando; Enter inicia/interrompe a execução.
- Durante a execução, Programação rola suavemente apenas quando a aba ou os
  campos do comando atual ultrapassam a área visível do painel. O deslocamento
  é o necessário para revelá-los, inclusive ao voltar num laço; o conteúdo
  inteiro de um bloco composto não precisa caber. Labirinto, foco e ponto de
  inserção permanecem no lugar. Vale para servidor, treino e treino offline;
  respeita movimento reduzido e permite interromper a animação por interação manual.
- **×** em comando ou variável abre **Quer mesmo apagar?**, com Cancelar como
  foco inicial, Escape para cancelar e Apagar para confirmar. Remover um laço
  avisa que seus comandos internos também serão apagados. Cancelar preserva
  conteúdo e ponto de inserção. Variáveis referenciadas continuam protegidas.
  Respostas atrasadas não podem apagar outro documento/objeto, e solicitações
  repetidas não acumulam confirmações de exclusão.
- Discutir lista de undo antes de implementá-la: histórico por rascunho, restauração
  de blocos/variáveis, desfazer/refazer e agrupamento de digitação. Ainda não entregue.
- `loop` repete sem contador até interrupção; aceita blocos internos, inclusive
  `repete`. Loop vazio precisa ceder tempo e permitir interrupção.
- Não expandir loop infinito em memória. Comandos depois de loop infinito não
  são alcançados na execução normal.
- **Se … comparação … então** é bloco composto com **+** interno, aceitando comandos e
  blocos aninhados. Os dois operandos aceitam literal ou variável declarada, com
  os mesmos campos editáveis usados no restante do editor. Comparação numérica
  exata, avaliada ao entrar no bloco; verdadeiro executa uma vez, falso pula o
  conteúdo. Um laço reavalia a condição em cada passagem. O dropdown entre os
  campos escolhe **=**, **>** ou **<**; comparações estritas, sem tolerância ou Senão.
  Programas anteriores sem operador explícito continuam usando igualdade.
- **Incremente** tem dropdown **+ / −** antes do operando, padrão +. Sinais
  iniciais digitados ou colados são ignorados, inclusive no mobile. Números aceitam
  ponto/vírgula e expoentes; variáveis usam o valor atual com seu sinal algébrico.
  Valores negativos em programas antigos são preservados; só sua apresentação
  vira seletor − e magnitude positiva. Alterar uma publicação continua criando
  rascunho novo. O sinal faz parte da AST/persistência normalizada, sem afetar os
  campos numéricos de outros comandos.
- **Distância da parede** (`distancia_parede`) tem direção fixa do mapa
  (Direita, Esquerda, Acima, Abaixo) e variável de destino criada pelo jogador.
  Mede na execução o espaço livre desde a borda física do próprio carro até a
  parede, considerando toda sua largura, formato e rotação. Inclui bordas
  externas; ignora objetos e outros carros. Medida em unidades do mapa (0–100),
  independente do zoom, velocidade ou orientação; repetir o comando renova a
  amostra. Contatos tangenciais e pequenas penetrações do motor usam tolerância
  0,01; uma parede atrás não bloqueia a leitura para longe dela. Retângulos,
  círculos e polígonos usam seus contornos físicos, sem depender da imagem.
  Destino não admite variáveis do carrinho. DDL 022 normaliza direção e sinal
  com FKs tipadas/cascata; leituras não acompanham a publicação. Linguagem 7/PWA 30.
- **Repita até** (`repita_ate`) executa os comandos internos pelo menos uma vez
  e avalia a condição **ao final de cada volta**. Quando verdadeira, continua
  depois do bloco; enquanto falsa, repete. Ambos os campos aceitam números,
  variáveis declaradas ou do carrinho, com **=**, **>** ou **<**, como em Se.
  Os valores são relidos a cada verificação; não são capturados na entrada.
  Aceita qualquer comando/bloco válido no + interno. Visual de Repete/Loop:
  cor amarela, borda 2 px, sombra e escurecimento sutil por aninhamento.
  Se nunca atingir a condição, continua até interrupção, Saia do laço ou Pare.
  Mesmo vazio ou contendo apenas blocos sem efeito, cede tempo à simulação;
  não expande a árvore nem bloqueia outros carrinhos. Sem limite de 100 voltas;
  mantém limites de 256 comandos/8 níveis. Semântica anunciada antes de implementar.
  DDL 021 reutiliza argumentos e comparações normalizadas; linguagem 6/PWA 29.
- **Saia do laço** (`sair_laco`, sem argumentos) equivale a break de Repete/Loop
  (Sempre)/Repita até. Sai do ancestral de laço mais próximo, inclusive de dentro de Se,
  e continua depois do laço. Em aninhamento, o externo continua. Quando não há
  mais instruções no programa, termina. Editor e servidor rejeitam fora de laços.
- **Se tocar** (`se_tocar`) preserva a ordem normal de execução, conforme escolha
  explícita do usuário; não é interrupção nem evento paralelo. Ao ser alcançado,
  verifica contato do próprio carrinho e executa o conteúdo uma vez se verdadeiro.
  Dropdown com exatamente **Qualquer objeto**, **Qualquer carrinho**, **Qualquer um**;
  o usuário escolheu categorias, sem alvos individuais. Carrinhos excluem o próprio;
  paredes não entram nessas categorias. Inclui os objetos sólidos e sensores.
  Toques breves desde a última passagem daquele comando são lembrados; primeira
  passagem considera desde o início da execução. Contato mantido permanece verdadeiro.
  Cada comando tem verificação independente; múltiplos toques entre passagens são
  uma condição verdadeira, sem fila de interrupções. Execução nova não reutiliza
  contatos antigos já encerrados. Em Repete/Loop, reavalia a cada passagem.
- **Limpar eventos** (`limpar_eventos`) é uma instrução sem parâmetros, executada
  na sequência normal. Descarta os registros de toques anteriores com objetos e
  carrinhos para todos os Se tocar do próprio carrinho. Contatos ainda ativos
  continuam verdadeiros e contatos novos voltam a ser observados. Não interfere
  nos outros jogadores, variáveis, batidas, cronômetro, texto ou efeitos já
  aplicados aos objetos. Para inicialização com Vá para X/Y, colocar depois dos
  dois comandos, pois a posição intermediária pode tocar a chegada. Não insere
  limpeza automaticamente nem altera programas publicados. Mesmo motor em treino,
  solo/offline e grupo; catálogo na migração 016, linguagem 4 e PWA 25.
- **Bloco** (`bloco`) agrupa uma sequência executada uma vez, sem número de repetições.
  Reutiliza estrutura, + interno, cor, sombra, borda e escurecimento por aninhamento
  de Repete. Não introduz um novo laço para Saia do laço: esse comando atravessa
  Bloco/Se tocar até o Repete/Loop ancestral mais próximo. Ambos aceitam filhos,
  usam o mesmo interpretador no servidor e no treino, e aparecem na prévia da biblioteca.
- Migração 010 adiciona os dois tipos e uma tabela normalizada de categoria por
  Se tocar com FK composta/cascata. Instalação do zero e atualização preservam os
  programas existentes. Estados de contato ficam somente na simulação.
- **Pare o programa** (`parar`, sem argumentos) encerra toda a execução do próprio
  carrinho no ciclo em que é alcançado, descartando laços, condições e comandos
  posteriores. Não interrompe jogadores remotos. Mantém a física/inércia: Freio
  é o comando de frenagem. O nome evita confundir com Sair da partida.
- Os três comandos usam o mesmo interpretador no navegador e no servidor,
  persistência normalizada e prévia somente leitura na biblioteca. O Se mantém
  a aparência de bloco com aba, padding e largura limitada ao container; botão
  de exclusão remove filhos após confirmação. Variáveis usadas em qualquer
  operando da condição ficam protegidas contra exclusão. Laços vazios ou com
  condições sempre falsas cedem tempo para não bloquear a física ou a interface.
- Migração 007 acrescenta tipos/parâmetros e amplia o CHECK de argumentos para
  literais nos lados esquerdo/direito, conservando destino exclusivamente variável,
  FKs e dados anteriores. Atualização de instalação 006 e instalação vazia testadas.

### Implementado / preservado nesta expansão

- Não é necessário mover blocos nesta etapa. Usuário pode apagar e recriar.
- Clipboard, recortar/colar e deslocamento de subárvores são opcionais futuros,
  não pré-requisito para concluir o restante.
- Execução usa snapshot do programa; editar durante uma execução afeta a próxima.
- Mesmo programa precisa ser representável no servidor e no navegador.
- Não transformar edição visual em alteração de um programa público já publicado.
- `cor_da_instancia_do_comando` é uma opção administrativa booleana, com padrão
  `true`: colore a instância inteira conforme seu tipo, inclusive em blocos
  aninhados. `false` restaura a cor somente no título. Persistir no MySQL pela
  migração 006 e aplicar por WebSocket sem recarregar ou modificar o programa,
  foco, cursor ou execução. Manter contraste e a última opção no treino offline.
- Sombra ao redor das instâncias de Repete e Sempre (Loop); remover as linhas verticais de
  hierarquia, mantendo o recuo. Botões **+** com a mesma cor em todos os níveis.
  A atualização mais recente substitui a largura proporcional: marcadores mostram
  somente **+**, com largura do símbolo e margem, alinhados à direita. O ponto
  **Inserir aqui** continua verde e acessível por nome. Remover o botão Entrar;
  usar o **+** interno ou seta para a direita para entrar nos laços.
- Repete e Sempre (Loop) compartilham borda de 2 px (demais blocos: 1 px), sombra
  e gradação sutil de 4% por ancestral de qualquer um desses tipos. Aplicar ao
  fundo/título, preservando as cores dos campos e botões. A equivalência é visual.
- Cada comando tem o nome numa aba superior esquerda ligada ao corpo, com padding.
  Largura pelo conteúdo até o limite do container, sem forçar largura total;
  crescer em altura e quebrar campos de linha para evitar scroll interno.
  Editor e prévias na biblioteca compartilham o mesmo formato.

## 4. Variáveis

- Dividir a área fixa superior para acomodar comandos e variáveis.
- Botão **Variáveis** à direita, inclusive no mobile, abre um modal com todos
  os chips e **Acrescentar variável**, com nome escolhido pelo jogador.
- Durante a execução, chips e valores de debug aparecem também no cabeçalho,
  ao lado dos comandos quando couberem juntos. Se faltar espaço, os comandos
  se recolhem até aquela execução terminar. A próxima execução calcula de novo.
  Reagir a mudança de largura da tela, nomes e valores sem alternar repetidamente.
- Ocultação e reaparecimento usam deslocamento, mudança de largura e opacidade
  suaves, preservando a rastreabilidade visual; respeitar movimento reduzido.
  A altura do cabeçalho permanece fixa. Muitos chips usam rolagem horizontal
  dentro da barra, sem alterar o espaço do tabuleiro. Finalização, interrupção,
  erro e perda de conexão compartilhada devolvem os comandos.
- **posição X** e **posição Y** sempre existem, inclusive com programa vazio e
  nas publicações antigas, sem criação manual. Representam o centro do próprio
  carrinho na escala 0–100 do labirinto; X cresce à direita, Y para cima, sem
  depender do zoom/pan do navegador ou da câmera.
- As duas posições são automáticas e de leitura: sem botão de excluir e fora
  dos destinos de Defina/Incremente/Multiplique/Inteiro. Estão disponíveis nos valores
  numéricos e em ambos os lados de Se. Não ocupam o limite de 32 variáveis do jogador.
- Ler posição usa o corpo físico atual daquele carrinho na simulação que executa
  o programa: servidor no compartilhado, navegador no treino/solo. Atualização
  não depende de executar programa nem de um valor informado pelo cliente.
- Chips acompanham a posição visível, com duas casas fixas e precisão completa no
  tooltip. A execução usa precisão física completa; durante interpolação, o chip
  pode estar visualmente atrasado em relação ao servidor, como o próprio carrinho.
  Reusar frames já existentes, sem novas mensagens por variável. Não salvar
  coordenadas continuamente nem marcar o programa como alterado ao mover o carro.
- Migração 008: catálogo normalizado `variaveis_sistema` e FK `sistema_codigo`
  nos argumentos. Exclusão mútua literal/local/sistema; posições não são destinos.
  AST `{sistema:'posicao_x'}` / `{sistema:'posicao_y'}`, separado de `{variavel:...}`.
  Publicações e declarações antigas permanecem intactas. Nomes iguais a uma variável
  do jogador são diferenciados na escolha pela indicação "(carrinho)".
- **batidas na parede** é uma variável especial permanente. A marcação
  `definivel` permite escolhê-la como destino de **Defina**, inclusive sem criar
  variável local. X/Y têm essa marcação falsa e continuam usando Vá para X/Y.
  Incremente/Multiplique/Inteiro continuam aceitando somente variáveis do jogador.
- **Defina batidas na parede como 0** zera o contador quando essa instrução é
  executada. Pode receber literal ou outra variável, inteiro de 0 a 10⁹; valor
  inválido interrompe o programa sem alterar o contador. Não zera automaticamente
  ao iniciar. Próximas batidas incrementam o valor escolhido; um contato contínuo
  com a parede não se torna uma nova batida só porque o contador foi zerado.
  Somente o contador do próprio carrinho muda. Valores atuais não vão à biblioteca.
- Migração 013 marca as variáveis definíveis no catálogo e permite referência
  de sistema no destino de Defina, com FK que exige a permissão. A 014 normaliza
  operadores e comparação por comando Se, com exclusão em cascata; programas
  antigos recebem igualdade sem alterar seu conteúdo/versão.
- **cronômetro (s)** é uma variável do sistema definível, individual, com base
  no mesmo tick de simulação de 1/60 s para todos os carrinhos. Começa na ocupação
  e continua entre execuções; Defina com 0 zera apenas o próprio relógio. Também
  aceita número não negativo até 10⁹. Para registrar uma chegada, copiar o valor
  para variável local. Não implementa largada coletiva nem ranking oficial.
  Reconexão reservada mantém a base; modo solo parte do último tempo mostrado
  e congela os demais. Nenhuma contagem pelo relógio civil do cliente.
- **Mostre texto** recebe literal em campo de edição no bloco da Programação
  (local confirmado pelo usuário), até 120 caracteres. Ao executar, mostra balão
  destacado acima do carrinho para todos; vazio apaga. Mantém orientação e tamanho
  legíveis com rotação/zoom, contém apenas texto e permanece até outra mensagem
  ou nova ocupação. DDL 015 normaliza `textos_comando` com tipo/FK/cascata e
  registra cronômetro definível. Biblioteca salva instruções, não estado atual.
  Linguagem 3/PWA 23 protege programas novos contra edição por cache antigo.
- Mostrar o valor atual no chip para debug, **somente leitura**. Não editar valor
  clicando no chip nem criar um campo de valor inicial fora do programa.
- Posições, cronômetro e variáveis locais usam sempre duas casas decimais; batidas permanece
  inteiro. Dígitos tabulares e largura numérica fixa evitam oscilação dos chips,
  inclusive na troca de sinal ou quantidade de dígitos inteiros. Exibição sem
  separador de milhar, com vírgula decimal; tooltip guarda o valor completo.
  Arredondamento visual não altera valores, condições ou cálculos do programa.
- Nova variável deve ficar imediatamente disponível em todos os dropdowns.
- Um único campo editável permite escolher referência a variável na lista ou
  digitar um número literal. Digitar abandona a referência anterior. Novas variáveis
  aparecem imediatamente. Remover a palavra "Variável" antes do dropdown de destino;
  manter seu nome acessível. Repete exibe "vezes" depois do campo de valor.
- Novos comandos para **definir/atribuir valor** e **incrementar** variável.
- Incremento negativo permite decrementar; variável de destino é um dropdown.
- Atualização solicitada: **Multiplique** multiplica o valor atual de uma variável
  por um número. Selecionar a variável por dropdown e preencher o multiplicador;
  seguir o padrão dos operandos, permitindo também referência a variável.
- Multiplicação aceita zero, negativos e decimais. Resultado fora do limite
  numérico interrompe somente esse programa, conservando o valor anterior.
- **Inteiro** (`inteiro`) atribui à variável de destino a parte inteira de um
  literal ou variável, descartando a fração em direção a zero: `2,8 → 2`,
  `−2,8 → −2`, `−0,8 → 0`. Não arredonda nem aplica piso. Origem consultada na
  execução, inclusive variáveis do carrinho; destino somente variável declarada
  pelo jogador, como em Incremente/Multiplique. A mesma variável pode ser origem
  e destino. Mantém limites numéricos e cadência dos demais comandos de atribuição.
  Editor e prévia mostram `Inteiro [destino] de [valor ou variável]`, em roxo.
- **Repete** exige número inteiro entre 0 e 100, inclusive ao ler uma variável.
  Zero pula o bloco; um fracionário é rejeitado, sem conversão implícita. Mensagem
  de erro, ajuda e descrição do bloco explicam a exigência. Para converter,
  o jogador deve colocar Inteiro antes do Repete. O resultado convertido ainda
  precisa estar no intervalo permitido.
- DDL 020 registra Inteiro e os operandos `destino`/`valor`; sem valores de debug
  persistidos. Linguagem 5 protege programas novos contra clientes antigos,
  inclusive comandos aninhados e tentativa de salvar uma árvore vazia sobre eles.
  PWA 28 inclui a mesma semântica no treino offline.
- A definição/declaracão de variável pertence ao programa e deve ser persistida.
- Ao iniciar a execução com Enter, valores das variáveis do jogador são zerados. Comandos do próprio
  programa realizam o setup dos valores desejados.
- Valores atuais de execução não acompanham a versão publicada; acompanharão
  apenas o estado de debug da execução correspondente.
- Usar referências estáveis, não somente strings com o nome, para manter
  integridade entre comandos e variáveis.
- **Padrão de implementação:** ler uma variável declarada antes da atribuição
  retorna zero. A exigência de atribuição prévia não foi adotada.
- Exclusão de variável referenciada é impedida pelo editor e pela FK no banco;
  não remover referências silenciosamente.

## 5. Persistência, programa, rascunho, publicação e biblioteca

### Constatação sobre a base existente

- Antes desta expansão não há persistência de programas/comandos/variáveis no
  MySQL. Programa em edição está na memória JavaScript/DOM da página.
- O banco antigo guarda jogadores/carrinhos, fantasias, associações e operações
  de entrada/saída. Depois foram adicionados administração, câmera e física.
- O mapa é originado de texto e convertido para JSON; não há cadastro de labirintos
  nem instâncias de jogo na base `d8319d9`.

### Requisitos

- Persistir na própria base `baboracex` em estrutura **relacional normalizada**.
- Catálogo de tipos de comandos; instâncias ordenadas dos comandos do programa;
  hierarquia dos blocos; operandos literais/referências; variáveis e suas ligações.
- JSON pode ser transporte, mas não substituir essas relações por um blob único.
- Exclusões em cascata: apagar bloco composto apaga seus comandos internos e
  operandos; remover rascunho apaga sua estrutura dependente.
- Não confundir apagar instância de jogo com apagar programa ou labirinto.
- Programa pertence a um labirinto, independentemente da instância volátil.
- Rascunho é atualizado automaticamente conforme inserções, alterações e deleções.
- **Gravar e publicar** é ação explícita para aparecer na biblioteca pública.
- Ao publicar, abrir modal com **título** obrigatório, preenchido com o atual,
  e **comentário** opcional. Limites de 100 e 1000 caracteres, respectivamente;
  comentário permite várias linhas. Cancelar/Escape não altera os campos;
  confirmar salva antes de publicar. Os dois pertencem à versão e aparecem nos
  cards como texto simples, preservando a imutabilidade de publicações anteriores.
  Cópias herdam os campos, que podem ser alterados para a nova versão. Dados
  confirmados permanecem no navegador se a conexão falhar. Comentário descreve
  o programa pelo autor; avaliações de visitantes continuam sendo opções fixas.
  DDL 017 adiciona o atributo `versoes_programa.comentario`, vazio nas versões
  antigas; clientes sem esse campo não podem apagá-lo por omissão em salvamentos.
- Biblioteca tem leitura pública e uma janela própria acessível pelo jogo.
- Apresentar versões e rascunhos em cards, com identificador/estado e prévia dos
  comandos. Títulos iguais não tornam dois registros idênticos: conservar os
  programas e distinguir seu conteúdo. Evitar duplicação do mesmo registro em
  aberturas concorrentes ou respostas repetidas; preservar cópias locais em conflito.
- Ocultar da biblioteca rascunhos com zero comandos, inclusive cópias locais;
  não apagar seus registros. Publicações mantêm a regra de imutabilidade.
- Programa publicado não é editado pelos visitantes. Carregar e editar gera
  rascunho próprio e uma nova versão ao publicar; preservar vínculo de origem.
- Publicações imutáveis permitem identificar exatamente a versão executada e
  avaliada. Não produzir versão pública a cada tecla.
- **Diagnóstico de 13/12/2026:** a biblioteca atual também lista rascunhos privados.
  Abrir um deles reutiliza seu ID; autosave substitui o conteúdo, sem versão anterior
  separada. A publicação cria proteção apenas após **Gravar e publicar**. Carregar
  publicação cria cópia imediatamente, mesmo sem edição; não ocorre apenas na
  primeira alteração. A revisão do rascunho é contador de conflito, não histórico.
  Relato do Labirinto gigante reproduzido em banco descartável; consulta de produção
  não encontrou publicação consolidada nesse labirinto. Não identificar um rascunho
  específico como sendo do usuário sem conhecer a identidade de seu navegador.
- **Em discussão após a correção do usuário:** biblioteca exclusivamente de
  versões consolidadas, rascunhos separados e primeira alteração criando nova
  versão em preparação ligada à origem. Não tratar isso como já implementado
  nem migrar/publicar rascunhos existentes sem decisão. Manter publicação explícita
  como regra anterior até eventual revisão pelo usuário.
- Recuperar programa depois de queda de conexão; permitir carregar programas da
  biblioteca do labirinto.
- Mesmo labirinto, outra instância: levar o programa, reiniciando o estado de jogo.
- Outro labirinto: começar programa vazio; biblioteca e rascunho anteriores
  continuam recuperáveis no seu labirinto.
- Jogadores sem autenticação pessoal nesta fase; utilizar identidade anônima.
- **Limite:** rascunho privado associado ao navegador não implica recuperação em
  outro dispositivo. A conversa não definiu login, link de recuperação ou exportação.
- **Implementado:** revisão otimista, confirmação após COMMIT e operações
  idempotentes; conflito entre abas não pode sobrescrever silenciosamente.
- **Implementado:** IndexedDB conserva edição offline e alterações pendentes.
  Não é possível confirmar gravação no MySQL enquanto a rede está indisponível.
- Rascunhos e publicação não devem incluir posições, velocidades ou valores
  transitórios das variáveis de uma partida.

## 6. Labirintos e instâncias

- Catálogo inicial reproduzível pela DDL 019: Gigante, Aristeu e Oficina recebem
  `(Em elaboração)`; a cópia do Gigante com chegada vira **Labirinto simples
  (pronto para jogar)**; **Biaxial Isonômico (pronto para jogar)** é a versão
  publicada com largadas equilibradas. Renomear os já existentes nesta entrega
  altera somente o título: IDs, programas vinculados, geometrias e objetos são
  preservados. Numa instalação vazia, criar/publicar também as duas versões
  prontas com seus snapshots, sem depender de passos manuais no painel.
  O rascunho Biaxial do administrador não é promovido nem confundido com a versão
  Isonômico publicada. Nomes são apresentação; IDs continuam sendo as referências.
- Mapa bi-axial disponível como `html/mapa_bi_axial.json`, no diretório dos demais
  mapas e na seleção administrativa. Ruas repetidas e espelhadas nos quatro
  quadrantes, com ultrapassagem para oito participantes. A passagem superior
  é fechada: corrida obrigatória superior esquerdo → inferior esquerdo → inferior
  direito → superior direito. Largadas escalonadas compensam distâncias; todos
  têm 19 curvas no percurso de referência e no mínimo ortogonal verificado.
  Distância ortogonal igual; diagonais com diferença máxima calculada de 2,63%.
  Chegada em X57/Y94, tamanho 12 × 2. Detalhes em [MAPA_BI_AXIAL.md](MAPA_BI_AXIAL.md).
- JSON pode incluir `largadas` e `chegada`, importadas junto das paredes,
  transacionalmente. DDL 018 guarda as largadas por mapa, copiadas ao clonar e
  aplicadas por ordem de ID do carrinho. A publicação congela essas coordenadas.
  Não altera modelos globais nem versões publicadas; sem metadados, vale o
  comportamento anterior. Oito posições não criam oito carrinhos: o cadastro
  atual contém seis. A simetria interna permanece; a das passagens foi relaxada
  para atender à exigência de atravessar os dois quadrantes inferiores.
- Cadastro de labirintos no MySQL. Pode guardar referência validada ao arquivo do
  mapa; a origem em arquivo texto não precisa ser eliminada.
- Alterar mapa cria **novo labirinto**, preservando o anterior e sua biblioteca.
- Ao entrar, mostrar labirintos e instâncias com jogadores reais em andamento.
- Mostrar uma miniatura das paredes e objetos iniciais de cada mapa publicado,
  sem simulação. Guardar as miniaturas carregadas para exibição offline.
- Miniatura, título e botão selecionam o mapa. O destaque acompanha cada escolha
  imediatamente, incluindo seleções após reconexão e offline. Dados e partidas de
  respostas antigas não podem substituir a escolha atual; bloquear ações durante
  o carregamento do mapa selecionado.
- Em telas de até 800 px, uma seleção feita pelo usuário rola até a seção de
  partidas e treino. Respeitar movimento reduzido; atualizações automáticas da
  lista e reconexões não devem iniciar essa rolagem.
- Mostrar jogadores ativos, carrinhos livres e reservas de reconexão.
- Escolher instância e depois um carrinho disponível nela.
- Uma nova instância pública só pode ser criada se **todas** as instâncias públicas
  daquele labirinto estiverem sem vagas; se não existir nenhuma, criar a primeira.
- Verificar disponibilidade atomicamente para evitar duas criações concorrentes
  quando ainda há vaga. Treinos não entram nessa contagem.
- Permitir trocar de instância a qualquer momento: perde estado da partida,
  preserva programa conforme as regras do labirinto acima.
- Instância termina por inatividade ou quando todos os jogadores saírem.
- Saída voluntária libera imediatamente o carrinho; queda de rede reserva por
  **10 segundos** para a identidade/sessão que estava ocupando-o.
- Não terminar instância enquanto existe reserva válida de reconexão.
- Botão Sair e Escape abrem confirmação de saída; diálogos abertos tratam Escape
  antes desse atalho. Essa tecla foi adotada como escolha de implementação.
- **Padrão de implementação:** inatividade de 15 minutos, configurável no admin
  entre 60 e 86400 segundos. Entrada, interação e programa executando renovam o
  prazo; heartbeat de conexão sozinho não o renova.
- **Padrão de implementação:** geometria, perfis, imagens referenciadas e posições
  iniciais são congelados ao publicar. Mudá-los exige novo labirinto. Os arquivos
  de imagem em si não são versionados no banco.
- Instâncias são voláteis; reiniciar servidor pode encerrar partidas, mas não deve
  apagar labirintos, programas, publicações ou avaliações.

**To-do, ainda não implementado:** transferência explícita do carrinho e da
execução entre janelas da mesma identidade, incluindo aba do Chrome e PWA.
Começar pelo compartilhado; critérios e etapa posterior de treino/offline em
[TODO.md](../TODO.md).

## 7. Compartilhado, treino e PWA

- A direção escolhida é jogo público **sempre compartilhado**: servidor executa
  programas e resolve a física da instância.
- Usuário questionou a utilidade de escolher Original/Compartilhado por instância;
  não perpetuar essa escolha como requisito de lobby público.
- Treino individual disponível em qualquer labirinto, sem depender da lotação.
- Qualquer pessoa pode abrir treino; seu estado não afeta partidas públicas.
- Transformar em **PWA**, incluindo recursos necessários ao treino/edição offline.
- **Implementado:** usar o mesmo motor e interpretador no navegador
  para treino, reduzindo diferenças físicas em relação ao servidor. O Original
  legado usa um motor diferente; “treino no navegador” não exige esse motor antigo.
- Primeira visita/download exige rede; offline usa recursos previamente guardados.
- Não prometer execução contínua com navegador fechado ou sincronização de fundo
  garantida em todos os dispositivos.
- Administração e sessões administrativas não entram no cache offline da PWA.
- Atualização explícita por **Atualizar aplicativo** e `html/atualizar.html`,
  preservando programas, identidade e preferências. Exige rede, confirma a versão
  ativa e retorna à entrada na própria aba, sem recarregar outras partidas abertas.
  A versão compartilhada pelo worker e atualizador fica em `html/versao.js`.

## 8. Queda de conexão e retorno

### Entregue na base

- Ao detectar falha, esperar **10 segundos** tentando reconectar, mostrando
  contagem regressiva. Não oferecer solo antes de terminar esse prazo.
- Prazo não reinicia a cada tentativa. Detecção de uma rede silenciosamente
  interrompida pode demorar além do instante físico da queda.
- Após o prazo, modal informa perda de conexão e oferece continuar sozinho até a
  internet retornar; texto adaptado à situação e opção de continuar aguardando.
- Demais carrinhos ficam na última posição conhecida durante o solo.
- Ao retornar para servidor em Original, retorno normal. Se está jogando
  localmente e o servidor está em Compartilhado, perguntar se quer voltar ao grupo.
- Consentimento vem antes de ocupar carro ou aplicar estado autoritativo.
- Ao aceitar, manter o programa, usar posição do servidor e exigir Enter para
  reiniciar a execução; recusa mantém solo, com botão para retornar depois.
- Não enfileirar posições/programas de execução offline para reproduzir no grupo.
- Em modo compartilhado, perda interrompe execução; não manter programa órfão ativo.
- Modal HTML não pode bloquear WebSocket; pausar execução local enquanto necessário.

### Evolução implementada / distinção importante

- Acrescentar reserva efetiva de carrinho por 10 segundos no servidor.
- Base anterior não reserva o carro e usa Original sem colisão com remotos no solo.
- Treino/solo com motor comum mantém remotos congelados e não permite que
  eventos offline alterem retroativamente a instância compartilhada.
- Coletas, posições e acionamentos ocorridos no solo não são reproduzidos ao voltar.

## 9. Física, carrinhos, objetos e imagens

- Colisão entre carrinhos é requisito explícito. Imagens podem ser trocadas sem
  reescrever a física ou extrair contorno de cada imagem automaticamente.
- Cadastro de carrinhos e de outros objetos com os quais interagem.
- Propriedades físicas comuns: massa, atrito, resistência/amortecimento,
  restituição, geometria de colisão e possibilidade de rotação.
- Diferenciar atrito entre superfícies de resistência ao movimento.
- Corpos móveis usam massa positiva e finita; objetos fixos usam tipo **estático**.
- Não modelar imobilidade artificialmente com massa enorme, zero dinâmico ou
  infinito numérico. Motor usa massa inversa zero para estáticos e protege divisões.
- Colisões entre corpos livres conservam quantidade de movimento dentro da
  precisão numérica; dissipação de energia cinética não contradiz isso.
- Paredes fixas representam transferência de impulso ao suporte/ambiente.
- Amortecimento, controles, limites de velocidade e restrições de rotação tornam
  a partida diferente de um sistema físico isolado.
- Coeficiente de restituição entre 0 e 1 controla rebote normal; não é porcentagem
  direta de energia absorvida. Campo existente `elasticidade` já significa isso.
- Planck atual combina restituição pelo máximo e atrito pela média geométrica.
- **Padrão de implementação:** preservar a regra do motor para combinar materiais.
  Uma regra específica por par de materiais continua como possibilidade futura.
- Módulo de Young foi discutido, mas não basta para simular amassamento físico.
  Simulação real de sólidos deformáveis não integra esta primeira implementação.
- Trajetórias remotas devem ser suaves. Base interpola estados; “leap frog” foi
  cogitado, não escolhido. Não introduzir colisão independente divergente no remoto.
- Balancear rede: base envia até 20 estados/s em movimento, extras em contato e
  atualização em repouso; não prometer fila ilimitada nem entrega de trajetória velha.

## 10. Impacto visual e áudio

- Deformar imagem temporariamente para transmitir impressão de impacto.
- Comprimir no eixo normal à batida e expandir levemente no perpendicular;
  considerar impactos diagonais e orientação de cada corpo.
- Intensidade acompanha impacto; retorno suave à forma original, com limites.
- Propriedades visuais podem variar por tipo/material.
- Manter geometria física estável; efeito visual não altera massa ou collider.
- Não substituir transformação de rotação nem interferir no zoom/câmera.
- Servidor decide impacto; cliente apresenta som/deformação no instante visual
  correspondente. Treino calcula o mesmo evento localmente.
- Som de batida e checkbox **Som ativado**, preferência por navegador.
- Controle **Volume** de 0% a 100%, persistente no navegador e atualizado ao vivo;
  padrão adotado de 75% e ganho máximo quatro vezes o anterior. Zero silencia.
- Controle por toque/teclado; preservar a área do labirinto e a altura da barra.
- Respeitar desbloqueio de áudio por interação; volume depende de intensidade.
- Limiar e intervalo mínimo evitam ruído contínuo em contato persistente.
- Evitar repetir efeitos por mensagens duplicadas, snapshots ou reconexão.

## 11. Caixas, coletas e acionamento de eventos

- Cada caixa colocada é um objeto independente, mesmo quando usa o mesmo modelo.
- Cada instância do labirinto tem cópias e estados próprios dos objetos.
- Posição, velocidade, coletado e porta aberta são estados da instância, não
  alterações no modelo público do labirinto.
- Coletas e gatilhos podem detectar contato sem aplicar bloqueio físico.
- Exemplos discutidos: chave, porta, mecanismo e conclusão de objetivo.
- No compartilhado, servidor arbitra coleta concorrente e aciona evento uma vez.
- **Padrão de implementação:** coleta única compartilhada, sem reaparecimento na
  mesma instância. Ações iniciais `abrir` (desativa a porta) e `concluir` (emite
  aviso de objetivo). Conclusão não encerra automaticamente a partida nem avalia
  um programa; regras mais específicas ficam para uma próxima definição.
- Não confundir opinião de que o programa funciona com verificação automática
  de objetivo; outros jogadores podem interferir em uma execução compartilhada.

## 12. Opiniões públicas por versão

- Ação **Opinar sobre o programa** com alternativas fixas no banco:
  **Funciona**, **Não funciona**, **Funciona em parte**.
- Sem campo livre de comentário nessa avaliação.
- Cada opinião pertence à **versão publicada** que foi testada, e não apenas ao
  nome/família do programa. Versão nova não herda contagens da anterior.
- Tabela de tipos de opinião e tabela de opiniões com FKs.
- Restrição única `(versao_programa_id, identidade_anonima_id)` no banco.
- Mostrar contagem de cada alternativa. Clique repetido/reenvio não soma voto.
- **Proposta adotada como padrão de implementação:** mudar opinião substitui a
  anterior, mantendo apenas uma por identidade e versão.
- Limite explícito: outra identidade obtida por outro navegador/limpeza de dados
  pode votar novamente; não há garantia de uma opinião por pessoa física.
- Opções fixas eliminam texto ofensivo nesse campo, não toda avaliação de má-fé.

## 13. Verificações necessárias para concluir a implementação

- Instalação vazia, atualização 001–003 e reexecução de migrações sem perda de dados.
- Integridade relacional, cascatas, exclusão de variável referenciada e imutabilidade
  de publicação; proteção contra alteração de rascunho alheio.
- Autosave confirmado, retomada offline, conflito entre abas e publicação idempotente.
- Execução equivalente servidor/treino, variáveis zeradas no início, loops limitados
  em memória e capacidade de interromper programas.
- Isolamento de instâncias, corrida por última vaga, reserva de dez segundos,
  saída voluntária, expiração e troca de labirinto sem perda de biblioteca.
- Impactos entre massas distintas, estático/dinâmico sem NaN/Infinity, direção
  correta do efeito, áudio opcional e eventos sem duplicação.
- Uma opinião por identidade/versão, atualização de voto e contagens corretas.
- Regressões de câmera, zoom, faixa superior, teclado, imagens, login administrativo
  e reconexão. Verificar desktop e celular.
- Documentar diferenças deliberadas e limites; não declarar concluído o que não
  tiver implementação/validação correspondente.

## 14. Entrega da expansão e evidências

Implementados os requisitos dos §§3–12 no novo lobby `html/laboratorio.html`:
editor/variáveis, MySQL normalizado, biblioteca/publicações/opiniões, labirintos e
instâncias compartilhadas, treino/PWA, reconexão com reserva, objetos/coletas,
efeitos de impacto e administração de mapas. A interface anterior permanece em
`html/classico.html`, com seus modos Original/Compartilhada. `main` e o jogo
original permanecem separados.

Detalhes do modelo, defaults adotados e limites estão em
[BIBLIOTECA.md](BIBLIOTECA.md). O DDL é `004_biblioteca_labirintos.sql`, aplicado
depois do seed e das migrações 001–003. A validação completa passou em ambiente
descartável, incluindo 19 testes unitários, todas as regressões anteriores e as
novas suítes de biblioteca e administração de mapas. O HANDOFF registra os logs,
a publicação e o procedimento de retorno.

Limites deliberados preservados: sem mover/clipboard, sem execução do comando
`se`, sem deformação física de sólidos/Young, sem identidade pessoal dos jogadores,
sem recuperação automática entre dispositivos e sem reprodução de eventos offline.
PWA/áudio/layout foram verificados no Chrome; outros navegadores e leitores de tela
exigem validação específica antes de afirmar compatibilidade equivalente.

