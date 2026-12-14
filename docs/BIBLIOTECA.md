# Biblioteca, labirintos e objetos

Entrega de 12/12/2026 no branch `codex/biblioteca-objetos`, checkout
`/srv/baborace-biblioteca`. A URL experimental continua
`https://host.simserv.com.br/baborace-fisica/`. O original `/baborace/`, seu banco,
checkout e branch não são substituídos.

A atualização `codex/comando-multiplicar` acrescenta **Multiplique** ao editor,
ao motor comum e ao catálogo SQL, mantendo o mesmo endereço e checkout de execução.

## Uso

1. Escolher labirinto clicando na miniatura, título ou botão. A borda amarela
   acompanha a seleção imediatamente, inclusive após reconexão e offline. O
   próprio card selecionado contém **Criar partida em grupo**, **Treinar sozinho**,
   **Biblioteca de programas**, as partidas/vagas e o estado da preparação offline.
   O nome aparece uma única vez, no título do card. No celular, a página rola
   até esse título e as opções de corrida/treino; com movimento reduzido,
   a rolagem é imediata. Respostas atrasadas de outra escolha são ignoradas e as
   ações ficam indisponíveis enquanto o mapa escolhido carrega. Escolher partida
   e carrinho livre, ou **Treinar sozinho**. Miniaturas usam a geometria publicada, sem simular
   partidas; a cópia local permanece disponível offline. Treinos
   não ocupam vagas públicas; partidas públicas sempre executam no servidor.
2. Clicar nos comandos para inserir no **+** verde (**Inserir aqui**). A/D selecionam, S insere,
   Espaço alterna foco; setas navegam e entram/saem de blocos. Delete solicita
   confirmação para apagar o bloco seguinte, assim como **×**. O modal pergunta
   **Quer mesmo apagar?**, com Cancelar inicialmente selecionado; Escape cancela.
   Apagar Repete/Loop inclui seus comandos internos e o aviso informa isso.
   Variável em uso continua sem poder ser apagada. Dentro de um campo numérico,
   seta para baixo mantém o valor e leva
   **Inserir aqui** para depois do comando no mesmo nível, com foco na Programação.
   O **+** interno posiciona a inserção dentro de Repete/Loop, substituindo Entrar.
   Os outros atalhos de edição dos campos permanecem disponíveis.
3. **Variáveis**, à direita do cabeçalho, abre os chips e **Acrescentar variável**.
   Durante a execução, os valores também aparecem ao lado dos comandos no
   cabeçalho. Se não couberem juntos, os comandos se recolhem até a execução
   terminar; ao terminar/interromper, voltam. A troca é animada nos dois sentidos,
   respeita movimento reduzido e mantém a altura do cabeçalho. Muitos chips têm
   rolagem horizontal, inclusive no mobile. O modal permanece disponível.
   **Acrescentar variável** cria uma declaração e um chip, mesmo se houver um
   comando ainda sem valor ou com valor inválido. A nova variável aparece
   imediatamente nas opções para completar esse comando. Na criação, validar
   apenas nomes, chaves únicas e limite de 32 declarações; o programa completo
   continua sendo validado antes de gravar no servidor, publicar ou executar.
   Edições incompletas ficam guardadas neste navegador. A criação de uma variável
   em programa publicado segue a regra de novo rascunho, preservando a publicação.
   O valor exibido é debug somente
   leitura; **Defina**, **Incremente**, **Multiplique** e **Inteiro** alteram o valor. Incremento
   negativo decrementa. Multiplique seleciona a variável de destino e um fator;
   por exemplo, `5 × 3` deixa `15` na variável. O fator inicial do bloco é `2`;
   aceita zero, negativos e decimais. Todos os operandos numéricos podem usar o
   mesmo campo editável para escolher variável pela seta ou digitar um número.
   Digitar muda para literal; aceita ponto ou vírgula decimal. Alt+↓ abre a lista,
   setas/Enter escolhem e Escape fecha. O dropdown de destino não recebe o rótulo
   visual redundante "Variável". Repete mostra "vezes" depois do campo.
   **Incremente** agora tem um dropdown **+ / −** antes do operando, padrão **+**.
   Digite a magnitude sem sinal; +/− iniciais são ignorados também ao colar e no
   teclado mobile. Escolher uma variável usa seu valor atual: subtrair uma variável
   negativa soma o módulo. Programas antigos com `valor:-5` continuam intactos e
   executam igual; o editor/prévia exibem **− 5**, sem converter a publicação.
   **Distância da parede** tem direção **Direita/Esquerda/Acima/Abaixo** e destino
   numa variável do jogador. São eixos fixos do mapa, independentes da orientação
   ou velocidade do carro. Mede o espaço livre desde a borda do corpo físico até
   a parede, considerando a largura do carro, inclusive paredes fora do seu eixo
   central. Inclui bordas externas, ignora outros carros e objetos. A unidade é
   a do mapa (0–100), sem depender do zoom ou de pixels. É uma amostra no instante
   do comando; repetir em um laço renova a medida. Encostado na direção medida dá
   zero, com tolerância geométrica de 0,01 unidade para contatos tangenciais e
   pequenas penetrações numéricas do motor. Usa retângulos, círculos ou polígonos
   físicos, inclusive com rotação, e não as dimensões da imagem.
   **Inteiro** guarda a parte inteira de um número ou variável no destino escolhido:
   `2,8 → 2`, `−2,8 → −2` e `−0,8 → 0`, sem arredondar. Pode ler as variáveis do
   carrinho ou usar a mesma variável do jogador como origem e destino; escreve
   somente nas variáveis criadas pelo jogador. **Repete exige inteiro de 0 a 100**,
   mesmo quando vem de variável. Use Inteiro antes para converter; zero pula o bloco.
   O comando está no catálogo da DDL 020, na execução compartilhada/treino e no
   cache offline PWA 28. Clientes anteriores à linguagem 5 precisam atualizar
   para abrir ou alterar programas que o contenham; publicações antigas permanecem iguais.
   Valores e resultados devem permanecer entre −10⁹ e 10⁹;
   exceder o limite interrompe somente o programa daquele carrinho.
   **posição X** e **posição Y** são permanentes e de leitura, inclusive com zero
   declarações. Mostram o centro do seu carrinho na escala do labirinto (0–100),
   X para a direita e Y para cima. Aparecem nos campos de valor/condição, mas não
   nos destinos de Defina/Incremente/Multiplique/Inteiro/Distância da parede nem têm botão de exclusão.
   Os chips acompanham a posição exibida, com duas casas decimais fixas e valor
   completo no tooltip, sem alterar o rascunho. O interpretador consulta a posição
   física de seu próprio carrinho no instante da instrução, também após novo
   programa, troca de carrinho, reconexão e treino offline. Usa mensagens de estado
   existentes; não envia coordenadas extras pelo WebSocket para os chips.
   **batidas na parede** pode ser destino de **Defina**, mesmo sem declarar variável.
   Use `Defina batidas na parede como 0` no começo para reiniciar a contagem.
   Aceita inteiros de 0 a 10⁹, literais ou lidos de outra variável; próximas batidas
   somam a esse valor. Executar novamente não zera automaticamente. X/Y continuam
   usando Vá para X/Y, e Incremente/Multiplique/Inteiro/Distância da parede têm somente destinos locais.
   **cronômetro (s)** conta segundos de simulação desde a entrada no carrinho.
   Todos usam os mesmos passos de 1/60 s; a velocidade do carro/navegador não
   altera o ritmo no grupo. **Defina cronômetro como 0** reinicia só o seu relógio.
   Também aceita outro número não negativo até 10⁹. Continua entre execuções e
   depois de Pare; para guardar um tempo, use Defina em uma variável local com
   o cronômetro como valor. Não é um placar oficial nem uma largada sincronizada.
   Reconexão na reserva conserva a medição; treino novo/nova ocupação inicia zero.
   Ao perder a conexão, a exibição congela. Continuar sozinho usa o último valor
   visível; outros carrinhos ficam congelados, inclusive seus textos e relógios.
   No debug, posições, cronômetro e variáveis locais têm duas casas fixas; batidas é inteiro.
   A área numérica reserva largura constante, com dígitos tabulares e sem separador
   de milhar. O valor completo fica no tooltip; a precisão da execução não muda.
4. Enter inicia/interrompe. Cada início zera as variáveis criadas pelo jogador e captura o programa:
   edição durante execução só vale na próxima execução. Ler antes de atribuir dá
   zero. `repete` avalia o contador na entrada; `loop` repete até interrupção.
   **Mostre texto** tem um campo de texto no próprio bloco. Exibe até 120 caracteres
   acima do carrinho quando executado, inclusive nos navegadores dos outros
   jogadores. Texto vazio apaga; a mensagem permanece entre execuções e é limpa
   numa nova ocupação. Balão destacado, texto simples (sem HTML), legível sem
   acompanhar a rotação/deformação do carro ou o zoom do labirinto. Campos numéricos
   continuam exclusivamente numéricos; este comando não aceita variável como texto.
   **Se** tem um dropdown **=**, **>** ou **<** entre os campos e executa seu bloco
   uma vez quando a comparação é verdadeira. Os valores são lidos ao entrar; dentro de
   laços a condição é avaliada em cada passagem. Use o **+** interno para inserir
   qualquer comando válido nesse contexto, inclusive outros Se e laços.
   **Repita até** usa dois campos numéricos/variáveis e a comparação **=**, **>**
   ou **<**. Executa seu conteúdo pelo menos uma vez e verifica a condição no
   fim de cada volta, consultando os valores atuais. Quando verdadeira, continua
   depois do bloco; falsa repete. Por exemplo, contador começando em 0, Repita até
   contador = 5 com Incremente contador por 1 executa cinco voltas. Sem limite
   fixo de voltas; pode ser interrompido normalmente. Blocos vazios continuam
   deixando a física avançar, permitindo esperar por cronômetro/posição.
   **Saia do laço** sai do Repete/Loop (Sempre)/Repita até mais próximo, atravessando os Se
   internos, e continua depois desse laço. Laços externos ainda podem repetir;
   se não resta instrução no programa, ele termina. Fora de laços, o editor e o
   servidor recusam o comando. **Pare o programa** encerra toda a execução daquele
   carrinho no mesmo ciclo em que é alcançado, ignorando os comandos posteriores.
   Outros jogadores continuam; a inércia do carrinho permanece e Freio controla
   a frenagem. O Se usa comparação numérica exata, inclusive com decimais.
   **Se tocar** verifica os contatos do próprio carrinho ao chegar ao bloco,
   com três categorias: **Qualquer objeto**, **Qualquer carrinho** e **Qualquer um**.
   Executa seus comandos internos uma vez quando verdadeiro e depois continua
   a sequência. Não interrompe outra instrução. Para verificar repetidamente,
   coloque dentro de Repete/Loop. Contatos ainda ativos contam; toques breves
   desde a última verificação desse Se tocar também contam, inclusive coletas
   que já desapareceram. Na primeira passagem, vale o início desta execução.
   Vários toques entre verificações resultam em uma condição verdadeira, sem
   acumular uma fila de execuções. Cada Se tocar tem sua própria verificação;
   reiniciar o programa descarta os toques encerrados da execução anterior.
   O próprio carrinho e paredes não contam. Caixas, portas, coletas, gatilhos e
   chegada são objetos; detecção usa a forma física, independentemente da imagem.
   Em treino não há outros carrinhos físicos; os remotos congelados no modo solo
   continuam sendo apenas referência visual. Nenhum contato precisa ser enviado
   ao navegador para decidir um programa compartilhado: o servidor faz o teste.
   **Limpar eventos** descarta a memória dos toques anteriores com objetos e
   carrinhos para todos os Se tocar daquele carrinho, inclusive os ainda não
   alcançados. Não recebe parâmetros e executa na ordem normal. Contatos ainda
   ativos continuam verdadeiros; novos toques voltam a ser registrados. Outros
   jogadores, variáveis, batidas, cronômetro, texto e efeitos de objetos permanecem
   intactos. Não reabre uma coleta nem desfaz uma porta aberta. Use **depois** de
   Vá para X e Vá para Y para descartar contatos gerados na posição intermediária
   do reposicionamento. No meio do percurso, pode descartar um toque legítimo
   ainda não verificado: a posição do comando faz parte do programa.
   **Bloco** agrupa comandos e executa a sequência uma vez, sem contador ou pausa
   adicional. Tem + interno e o visual de Repete. Pode conter outros blocos;
   Saia do laço atravessa Bloco/Se tocar e continua saindo do Repete/Loop mais próximo.
5. O rascunho salva automaticamente, com atraso de 650 ms após edição. O status
   distingue edição local de confirmação no servidor. **Gravar e publicar** abre
   o modal **Publicar programa**, com título obrigatório (até 100 caracteres)
   preenchido com o nome atual e comentário opcional (até 1000 caracteres, várias
   linhas). Cancelar/Escape não alteram esses campos; confirmar os guarda no
   rascunho antes de criar uma versão pública imutável. Comentário vazio é válido
   e não ocupa espaço no card. Título e comentário aparecem como texto simples
   na biblioteca. Carregá-la cria um rascunho próprio antes da edição;
   publicar esse rascunho gera outra versão da família e conserva a versão de origem.
   **Abrir rascunho**, por outro lado, retoma o mesmo registro e as edições substituem
   seu conteúdo. O contador de revisão detecta conflitos, mas não guarda snapshots.
   Cópias herdam título/comentário, editáveis antes da próxima publicação. Mesmo
   uma alteração apenas desses campos em publicação existente gera um rascunho
   derivado; a versão anterior permanece intacta. Falha de conexão conserva os
   dados confirmados no navegador; publicar exige conexão. Reenvios após perda
   de confirmação continuam idempotentes. O comentário é uma descrição do autor,
   separado das opiniões dos visitantes, que continuam nas três opções fixas.
6. **Biblioteca** lista publicações e os rascunhos desta identidade no labirinto.
   Cada registro aparece em um card com identificador, estado, número da versão
   publicada, contagem e prévia completa dos blocos. **Meu programa** é somente
   o título padrão: programas diferentes podem ter esse nome. Requisições repetidas
   não repetem o mesmo registro; rascunhos distintos continuam disponíveis.
   Rascunhos sem comandos não aparecem, no servidor ou no navegador; seus dados
   continuam preservados e voltam à listagem quando recebem comandos.
   Cada versão publicada recebe uma opinião por identidade: Funciona, Não funciona
   ou Funciona em parte. Mudar de opinião substitui a anterior; nova versão começa
   sem opiniões. Não existe campo livre de avaliação.
7. **Sair** ou Escape confirma a saída e libera o carrinho. Trocar de instância do
   mesmo labirinto conserva o programa. Trocar de labirinto durante a sessão abre
   programa vazio; os anteriores continuam na biblioteca correspondente.

O relato de 13/12/2026 sobre o Labirinto gigante foi reproduzido em banco descartável:
abrir o único card de rascunho, alterar e retornar deixa um único card com o mesmo
identificador e conteúdo alterado. Na consulta de produção, não havia publicações
consolidadas nesse labirinto. A janela mistura rascunhos editáveis e publicações;
não equivale a uma coleção exclusivamente imutável. A separação **Meus rascunhos /
Biblioteca publicada** e o momento de criar a versão derivada estão em discussão.
Nenhuma migração de programas ou mudança de versionamento foi feita nesta entrega.

Undo também está em discussão: lista de alterações por rascunho, incluindo blocos
internos e variáveis, agrupamento da digitação e desfazer/refazer. A proposta é
guardar um histórico limitado no navegador e salvar a restauração como edição
nova, sem retroceder revisões do servidor nem alterar publicações consolidadas.

## Banco relacional e estado em memória

O banco continua sendo `baboracex`, no volume experimental
`baborace-fisica_database`. O seed e as migrações 001–017 instalam do zero. A 004
cria a biblioteca; a 005 acrescenta o comando de multiplicação e seus parâmetros;
a 006 acrescenta a configuração visual e a 007 registra Se, Saia do laço e Pare
o programa. A 007 permite operandos literais ou referências em `esquerda` e
`direita` de Se, mantendo as FKs e a obrigatoriedade de variável nos destinos.
A 008 cria o catálogo `variaveis_sistema` e o argumento `sistema_codigo`, com FK,
para referências a posição X/Y. Um argumento contém exatamente um literal,
uma variável do programa ou uma variável do sistema; posições não são destinos.
Não grava coordenadas atuais, não acrescenta declarações aos programas
nem modifica publicações anteriores. Referências de sistema usam namespace
próprio, preservando nomes/chaves de variáveis antigas. A biblioteca conta as
variáveis automáticas além das declarações do jogador e identifica essa parcela.
A 009 acrescenta a chegada quadriculada e dimensões por colocação. A 010 registra
Bloco e Se tocar e cria `alvos_contato_comando`: uma categoria por comando,
com FK composta para o comando correspondente e exclusão em cascata. As três
categorias são um domínio enumerado; não são IDs de objetos/carrinhos nem argumentos
numéricos ou variáveis. Filhos continuam em `comandos_programa`, sem transformar
Bloco em repetição com um argumento oculto. Contatos atuais/históricos são memória
da simulação e não fazem parte do programa salvo.
A 011 registra batidas na parede e a 012 acrescenta alvos individuais a Se tocar.
A 013 acrescentou `variaveis_sistema.definivel` para permitir batidas na parede em
Defina. A referência de destino usa `sistema_codigo`, sem declaração local;
CHECK exige Defina e uma FK composta com discriminador gerado exige a permissão
do catálogo. O valor corrente continua pertencendo à física, não ao banco.
A 014 cria `operadores_comparacao` e `comparacoes_comando`, com FK para Se e
exclusão em cascata. Se antigo é preenchido com `=`, sem alterar publicações.
No AST, destino especial é `{sistema:'batidas_parede'}`; destino local mantém
sua chave string. Comparações diferentes usam `operador:'>'` ou `operador:'<'`;
ausência de operador significa igualdade. PWA 21 anuncia `programa_versao:2`;
clientes antigos continuam lendo programas antigos, mas recebem pedido de
atualização ao tentar ler/clonar/alterar/publicar programas com estes recursos.
A 015 registra `mostrar_texto` e o cronômetro definível. `textos_comando` guarda
um literal VARCHAR(120) por comando, com FK composta, tipo restrito e cascata;
não mistura strings com os argumentos numéricos. AST `{tipo:'mostrar_texto',
texto:'Cheguei!',id:1}` e referências `{sistema:'cronometro'}`. Estado corrente
de fala/cronômetro continua na física e não altera a publicação. PWA 23 anuncia
linguagem 3; clientes com linguagem 1/2 precisam atualizar para estes recursos,
inclusive antes de sobrescrever um rascunho que já os contenha.
O cronômetro deriva de ticks inteiros e uma base por carrinho, sem somar erros
de arredondamento. Snapshots incluem o tempo e a revisão de reset. A interpolação
fica entre tempos já confirmados e não atravessa resets. Partidas paradas enviam
estado a cada 100 ms para esse debug; movimentos mantêm a cadência de 50 ms,
com eventos antecipados. Não há uma mensagem separada por relógio ou por texto.
A 016 registra `limpar_eventos` como comando simples, sem argumentos nem nova
tabela. AST `{id:1,tipo:'limpar_eventos'}`. O histórico de contatos continua apenas
na simulação; limpar não reinicia o contador global de contatos. PWA 25 anuncia
linguagem 4. Clientes 1–3 precisam atualizar antes de ler, clonar, alterar ou
publicar programas que contenham esse comando; programas antigos seguem acessíveis.
A 017 acrescenta `versoes_programa.comentario` (VARCHAR(1000), não nulo, padrão
vazio), atributo da versão junto de seu título. Não muda comandos nem cria tabela
de comentários de visitantes. Gravação omissa por cliente antigo conserva o valor
existente; string vazia explícita limpa o comentário do rascunho. Leitura/listagem,
cópia, salvamento e recuperação local preservam o campo. PWA 26 mostra o modal;
a linguagem dos comandos permanece 4. Publicações anteriores recebem apenas o
novo atributo vazio, sem alterar título, conteúdo, revisão ou número da versão.
A 020 acrescenta `inteiro` e seus parâmetros `destino`/`valor` ao catálogo, sem
nova tabela nem alteração de dados anteriores. AST `{id:1,tipo:"inteiro",
destino:"minha_chave",valor:2.8}`; `valor` também pode ser `{variavel:"chave"}`
ou `{sistema:"posicao_x"}`. PWA 28 anuncia linguagem 5; clientes 1–4 recebem
orientação de atualizar para programas com Inteiro, inclusive em blocos internos.
Migrações anteriores não foram alteradas. `schema_migrations` registra checksums.

A 021 acrescenta `repita_ate`, os operandos `esquerda`/`direita` e estende o CHECK
de `comparacoes_comando` para permitir Se ou Repita até. FK composta conserva
a correspondência exata do tipo ao comando. Publicações e Se anteriores não são
reescritos. AST tem `tipo:"repita_ate"`, os dois operandos, `blocos` e `operador`
opcional (`=` se omitido). PWA 29/linguagem 6: clientes antigos precisam atualizar
antes de abrir/copiar/alterar/publicar programas com esse bloco; antigos continuam
acessíveis. Operadores e argumentos são apagados em cascata com o bloco e filhos.

A 022 acrescenta o tipo `distancia_parede`, seu argumento normalizado `destino` e
`distancias_parede_comando` (direção obrigatória), além de
`sinais_incremento_comando` para o `sinal:'-'` do Incremente. Ambas usam FK composta
com o tipo do comando e deleção em cascata. Sinal ausente/+ preserva a soma antiga;
valores negativos anteriores não são reescritos. AST do sensor contém só direção e
destino; a leitura atual vive na simulação. PWA 30/linguagem 7 exige atualização
antes de abrir, copiar, salvar ou publicar programas com esses recursos, inclusive
quando estão aninhados. Servidor e treino usam o mesmo código.

| Entidade | Tabelas e responsabilidade |
| --- | --- |
| Identidade anônima | `visitantes`: hash de token aleatório em cookie HttpOnly; não é login pessoal |
| Labirinto | `labirintos`: nome, origem, arquivo/hash e publicação; `paredes_labirinto`: geometria normalizada |
| Carrinhos | `carrinhos`: catálogo ligado aos móveis existentes; `carrinhos_labirinto`: nome, imagem, perfil e posição congelados |
| Materiais | `perfis_fisicos`: catálogo editável; `perfis_labirinto`: propriedades congeladas por labirinto |
| Objetos | `objetos`: modelos; `modelos_objetos_labirinto`: cópia publicada; `labirinto_objetos`: cada colocação com identidade própria |
| Eventos | `tipos_evento` e `eventos_labirinto`: origem, ação e destino no mesmo labirinto |
| Programa | `programas`: família vinculada ao labirinto; `versoes_programa`: autor anônimo, origem, título, revisão e estado |
| Comandos | `tipos_comando` e `parametros_comando`: catálogo; `comandos_programa`: tipo, pai e ordem; `argumentos_comando`: literal ou FK de variável |
| Variáveis | `variaveis_programa`: declaração e nome; não guarda valor corrente da execução |
| Gravação | `rascunhos_atuais`: última versão por visitante/labirinto; `operacoes_biblioteca`: idempotência de criação/publicação |
| Opiniões | `tipos_opiniao`: três opções; `opinioes_programa`: PK versão/visitante e FK da opção |
| Partidas | `instancias_labirinto`, `ocupacoes_instancia`: registro e reservas; `configuracoes_partidas`: prazo de inatividade |

Programa não é um blob JSON no MySQL. JSON transporta a árvore pela rede; uma
transação salva comandos, hierarquia, operandos e variáveis nas respectivas
tabelas. O comando raiz permite cascata por subárvore. FKs impedem referências a
variáveis de outra versão e exclusão de variável ainda utilizada. Ler um programa
também usa transação para nunca misturar comandos de revisões diferentes.

Rascunhos exigem a identidade autora; publicações são de leitura pública. Revisão
otimista impede sobrescrita por outra aba. O conflito oferece salvar uma cópia.
Criação/publicação e repetição de gravações usam identificadores de operação;
perder uma confirmação não cria outra publicação nem altera uma já publicada.
Publicações concorrentes da mesma família são serializadas para numerar versões.
Escritas usam READ COMMITTED com bloqueios por visitante/família; leituras usam
REPEATABLE READ para preservar a árvore de uma revisão. Deadlocks transitórios
repetem a transação inteira após rollback, até três tentativas.

Posições, velocidades, execução, valores de debug, coletas e portas abertas vivem
na instância em memória. Reiniciar o WebSocket encerra partidas e limpa ocupações
obsoletas; programas, mapas e opiniões ficam no banco. O servidor atual é um único
processo WebSocket; várias réplicas exigiriam coordenação de salas e reservas.

## Administração e defaults

`html/admin_labirintos.php` usa a mesma sessão administrativa, login por e-mail e
CSRF dos demais painéis. A instalação autoriza apenas `vpmammana@gmail.com`.

Todos os painéis têm cabeçalho fixo com **Escolher labirinto**, que abre
`laboratorio.html`: a página de entrada do jogo com os cards de labirintos,
instâncias e treino. O cabeçalho acompanha a rolagem sem cobrir os campos.
As seções ficam em abas no mesmo cabeçalho: **Câmera**, **Física e perfis**,
**Labirintos e objetos** (inclui eventos e partidas) e **Programação** (aparência
dos blocos). A seção atual fica destacada; no celular a faixa rola horizontalmente
e mantém a aba atual visível. A navegação continua disponível por teclado e pelo
histórico do navegador. Login e confirmação de e-mail não exibem as abas.

O labirinto aberto tem título único e indicação **Rascunho**/**Publicado**.
Em rascunhos, **Renomear**, ao lado do título, abre o campo do nome atual;
**Salvar nome** (ou Enter) atualiza esse mesmo labirinto. **Cancelar** ou Escape
descarta a edição do nome. Objetos, eventos, mapa e identidade do labirinto
permanecem iguais. O nome aceita até 100 caracteres, inclusive acentuados.
O salvamento exige sessão administrativa/CSRF e bloqueia alterações em publicados;
uma aba com nome antigo recebe conflito em vez de sobrescrever outra renomeação.
Não requer migração: utiliza `labirintos.nome` existente.

**Trocar labirinto**, **Novo labirinto a partir de arquivo** e **Criar uma cópia**
expandem apenas os campos da ação escolhida. Criar uma cópia pede um nome novo,
sem acumular sufixos “cópia”; criar a partir de arquivo exige escolher o mapa
explicitamente. **Publicar labirinto** fica junto do estado do rascunho. Eventos
do labirinto, catálogo global de modelos e inatividade ficam em seções recolhidas.
Erros reabrem o formulário correspondente. Renomear não publica o rascunho.

Ao selecionar um labirinto, **Posicionamento de objetos** exibe a geometria,
os objetos e os carrinhos iniciais. Em rascunhos, trocar o modelo, X/Y, rotação
ou dimensões atualiza a prévia sem gravar. Clique/toque no mapa preenche X/Y;
os campos numéricos continuam disponíveis pelo teclado. X cresce à direita,
Y para cima, e a posição é o centro do objeto. O contorno amarelo indica a
proposta; **Adicionar objeto ao labirinto** grava e retorna à prévia com o
objeto colocado. Mapas publicados exibem suas definições congeladas.

O modelo **Chegada** é uma faixa quadriculada retangular estática, com detecção
de passagem sem bloquear os carros. Ao posicioná-la, escolha a proporção
largura:altura (1:1, 2:1, 3:1, 4:1, 1:2, 1:3, 1:4 ou personalizada), a largura
e a rotação. A altura acompanha a proporção; no modo personalizado é editável.
Largura e altura vão de 0,2 a 15% do mapa, independentemente do zoom. Cada faixa
tem suas próprias dimensões, preservadas ao copiar/publicar. O desenho é o
mesmo na prévia administrativa, no card do labirinto e na partida. Ao atingir
a faixa, conserva-se a ação de concluir objetivo (uma vez por instância), sem
parar o programa nem encerrar a corrida automaticamente.

A migração **009_chegada_previa.sql** acrescenta `aparencia` aos modelos e às
suas cópias publicadas e dimensões opcionais à colocação (`largura`, `altura`,
ambas nulas ou ambas válidas). As dimensões efetivas são lidas pelo servidor,
pela simulação de treino e pela validação antes de publicar. O modelo original
do catálogo passa de círculo para faixa 8:2; suas cópias nos labirintos já
publicados continuam circulares. Para usar a faixa, crie uma cópia editável.
O DDL é reaplicável e faz parte da instalação do zero. Cache PWA 15 inclui o
desenho quadriculado; páginas/dados administrativos permanecem fora do cache.

- Criar mapa a partir de arquivo JSON permitido ou clonar um existente; acrescentar
  modelos, colocações e eventos enquanto rascunho. A origem textual/JSON permanece
  identificável por nome e hash, mas a execução lê a geometria guardada no banco.
- Publicar valida corpos no motor e congela geometria, posições, imagens
  referenciadas e perfis. Editar um material depois não altera mapas publicados.
  Para novas propriedades/posições, clonar e publicar outro labirinto.
- Modelos permitem corpo dinâmico/estático, perfil físico, imagem existente,
  comportamento e intensidade visual de deformação. Cada caixa colocada ganha
  estado próprio em cada partida. Massa dinâmica deve ser positiva e finita.
- Coleta é única compartilhada, sem reaparecimento na instância. Ações iniciais:
  abrir porta e emitir aviso de objetivo. Não há avaliação automática do programa
  nem encerramento obrigatório ao atingir um objetivo.
- Inatividade padrão: 900 segundos, ajustável entre 60 e 86400. Entrada, interação
  e programa executando renovam o prazo; sondas de conexão não. Reserva válida
  impede encerramento. Partida recém-criada sem seleção de carro expira em 60 s.
- Limites atuais: 64 partidas simultâneas, 128 corpos por mapa, 256 comandos,
  oito níveis de blocos e 32 variáveis por programa.

A câmera mantém os dois modos de movimento e três prioridades, com atualização
por WebSocket. O zoom é local e os controles ficam fora da área visível do mapa,
inclusive no celular. `admin_fisica.php` continua controlando Original/Compartilhada
para a interface clássica; essa escolha não modifica as novas salas públicas.

## Física e efeitos

`html/physics-core.js` e `html/programa-core.js` são compartilhados entre Node e
navegador. Planck 1.4.2 está fixado e incluído com sua licença para treino offline.
Servidor avança a 60 Hz, programa a cada 300 ms e envia até 20 atualizações de
movimento por segundo, com extras de contato e atualização de repouso. O cliente
interpola com aproximadamente 100 ms de atraso, sem resolver colisões remotas.

Estáticos usam o tipo estático do motor; não se usa massa enorme nem divisão por
zero. Restituição e atrito conservam a combinação do Planck. Amortecimento, forças
de controle, restrições e limites de velocidade continuam fazendo parte do jogo;
ele não representa um sistema isolado de física experimental.

Impactos comprimem a imagem no eixo normal da batida e expandem no perpendicular,
respeitando rotação. O efeito é cosmético, limitado e temporário; não deforma o
corpo físico nem simula módulo de Young. O servidor emite eventos de impacto;
sequência/tempo evitam repetição ao reconectar. O checkbox **Som ativado** guarda
preferência local. Áudio sintetizado é desbloqueado após interação e limitado para
não produzir ruído contínuo de contato.

**Volume** ajusta o ganho dos impactos de 0% a 100%, inicialmente em 75%. O máximo
equivale a quatro vezes o ganho anterior; 25% mantém o ganho antigo e 0% silencia.
Volume e checkbox são preferências independentes, guardadas neste navegador.
A alteração vale imediatamente no treino e no grupo, sem mensagem ao servidor.
O slider aceita toque e teclado e não altera o volume de outras abas/aplicativos.

## Aparência da Programação

O comando em execução é acompanhado por rolagem suave do painel, somente quando
sua aba ou seus próprios campos deixam a área visível. O movimento termina em
220 ms, antes do próximo ciclo normal de instrução de 300 ms, e desloca apenas
o necessário, com uma pequena margem. Laços e condições acompanham o cabeçalho
e os campos próprios, sem tentar enquadrar todos os filhos. O labirinto, o foco
e o ponto de inserção não são deslocados. Funciona com os estados enviados pelo
servidor e com a execução local/offline. Interação manual cancela a animação atual;
o próximo comando retoma o acompanhamento. Atualizar/trocar o programa ou parar
a execução também cancela uma animação pendente. Movimento reduzido dispensa
a animação. A entrega usa PWA **27**, sem alteração de DDL ou linguagem.

`html/admin_editor.php`, acessível pela administração, controla a opção booleana
`cor_da_instancia_do_comando`. O padrão é `true`: cada instância recebe no corpo
inteiro a mesma cor do tipo na faixa de comandos. Blocos aninhados conservam sua
própria cor. Campos e botões mantêm contraste; o destaque de execução e o ponto
de inserção continuam visíveis. Com `false`, somente o título fica colorido.

Repete e Sempre (**Loop** no editor) compartilham borda de 2 px, enquanto os
demais blocos usam 1 px, e a mesma sombra suave. Cada ancestral Repete ou Loop
escurece seu tom em 4%, inclusive quando os dois tipos se alternam, preservando
a cor dos campos, botões e outros tipos de comando.
Com a cor da instância desativada, a gradação aparece somente no título.
O recuo indica aninhamento sem
linhas verticais à esquerda. Os botões **+** têm cor uniforme em todos os níveis;
os marcadores mostram apenas o símbolo com margem e ficam à direita de seu nível.
O ponto atual conserva o destaque verde e o nome acessível **Inserir aqui**.
Cada bloco tem uma aba superior esquerda com o nome e largura ajustada ao conteúdo,
limitada pelo container; campos podem quebrar de linha. O corpo inclui padding e
cresce para mostrar os comandos internos. A biblioteca usa o mesmo desenho em
prévias somente leitura, sem controles de edição. Essas regras também valem quando
a cor da instância está desativada.

A migração 006 guarda a opção em `configuracoes_editor`, com revisão, data e
administrador da alteração. Escrita exige login administrativo/CSRF e rejeita
revisões antigas; `configuracoes_editor.php` permite apenas leitura pública.
O WebSocket transmite `configuracao_editor` e recupera notificações perdidas em
até cinco segundos. A aplicação muda apenas o estilo, preservando campos, foco,
programa e execução. IndexedDB guarda a última opção para treino offline; ao
reconectar, prevalece a revisão atual do servidor. A interface clássica é independente.

## Rede e PWA

Na detecção da queda, o jogo tenta reconectar com contagem de dez segundos antes
de oferecer solo. O servidor reserva o carrinho por dez segundos após detectar a
desconexão e interrompe seu programa. Os dois prazos partem das respectivas
detecções; redes silenciosas e abas suspensas podem ser percebidas mais tarde.

Queda breve retoma automaticamente sem repetir execução. Solo conserva remotos
congelados visualmente, fora da colisão local. Voltar depois de jogar solo exige
consentimento antes de ocupar carro/aplicar posição autoritativa. O programa é
preservado; posições, coletas e eventos offline não são reproduzidos no grupo.
Se a reserva terminou, o usuário pode escolher outra partida/carrinho.

O manifesto inicia em `html/laboratorio.html`. O service worker guarda somente
assets públicos permitidos; PHP, identidade e páginas administrativas ficam fora
do cache. Labirintos visitados online e imagens preparadas ficam disponíveis para
treino offline; a primeira visita exige rede. IndexedDB conserva rascunhos e
reenvia gravações ao reconectar. A atualização em segundo plano aguarda o
fechamento das abas antigas; uma recarga comum pode continuar usando a versão
anterior. **Atualizar aplicativo** na entrada, ou `html/atualizar.html`, busca e
ativa a versão atual e retorna à entrada nesta aba. Outras abas não são
recarregadas. Não apaga identidade, IndexedDB ou preferências.

Ao alterar os assets no futuro, incrementar a versão em `html/versao.js`,
compartilhada pelo worker e pelo atualizador. `atualizar.html`, `atualizar.js` e
`versao.js` ficam fora da lista de cache offline. O atualizador exige rede e só
declara sucesso após confirmar a versão ativa; uma falha oferece nova tentativa.
Não orientar limpeza dos dados do site como rotina de atualização.

Rascunhos pertencem à identidade deste navegador. Limpar seus dados perde a chave
de acesso; outro dispositivo não recupera automaticamente rascunhos privados.
Outra identidade pode votar novamente: unicidade anônima não é unicidade por
pessoa. Chrome foi validado em desktop e viewport móvel, incluindo recarga offline
e critérios de instalação do manifesto. Não houve validação em todos os aparelhos,
navegadores, leitores de tela ou modos de suspensão do sistema.

## Verificação

`bash testes/administracao.sh` cria banco descartável, projeto Compose exclusivo e
SMTP de captura. Inclui 19 testes unitários e as suítes anteriores, mais biblioteca
e administração de labirintos. Nesta entrega passaram:

- Seed vazio, atualização do esquema anterior, reaplicação sem perda e CSRF/login.
- Autosave, leituras e publicações concorrentes, privacidade, cascatas, conflitos
  entre abas e perdas de confirmação de gravação/publicação.
- Variáveis/chips, execução, opiniões e contagens por versão.
- Disputa de vagas, reserva/saída/inatividade, isolamento, coletas e porta em duas
  telas, dez segundos reais, consentimento de retorno e recarga offline.
- Layout desktop/celular e regressões de câmera, zoom, teclado, imagens e física.
- Publicação administrativa de mapas, validação física e preservação de snapshots.

Logs locais ignorados pelo Git: `runtime/suite-biblioteca-completa.log` e
`runtime/biblioteca-integracao-final.log`. Capturas: `runtime/biblioteca-mobile.png`,
`runtime/biblioteca-variaveis-desktop.png`, `runtime/biblioteca-offline-desktop.png`
e `runtime/biblioteca-admin.png`. Testes não enviaram e-mail real.

A implantação pública de `0c78b39` foi concluída em 12/12/2026 às 20h32
(America/Bahia), com migração 004 e os três serviços saudáveis. O smoke pelo HTTPS
validou lobby/WebSocket, mapas/objetos, treino, autosave, PWA e bloqueio do admin
anônimo. Logs: `runtime/deploy-biblioteca-20261212.log` e
`runtime/verifica-publicacao-biblioteca.log`. O rascunho vazio do smoke foi removido;
nenhum programa ou opinião foi publicado. O original manteve os mesmos containers
e conteúdo da página inicial durante a atualização.

## Retorno

Para variáveis de posição, a base é `rollback/antes-variaveis-posicao-20261213`
(`3aae655`). Antes de voltar ao leitor/interpreter anterior, verificar que não
existem argumentos com `sistema_codigo IS NOT NULL`. O leitor anterior ignora
essa coluna e pode interpretar uma referência do sistema como zero. Se programas
já usarem posição X/Y, conservar o leitor/interpretador novo e corrigir a entrega
sem apagar dados; não fazer downgrade completo. Cópias locais offline também
precisam da versão nova para usar essas referências. Banco/migração 008 permanecem
no retorno; backup não deve ser restaurado sobre trabalho posterior.

Para a entrega de controle de fluxo, a base é
`rollback/antes-controle-fluxo-20261213` (`97d6bae`). O retorno de código preserva
os dados e a migração 007, porém o interpretador anterior não entende Se, Saia do
laço ou Pare o programa: programas que já os usem exigem a versão nova para
abrir/executar. Não remover seus registros nem restaurar um backup sobre edições
posteriores para contornar essa incompatibilidade. Atualizar a PWA acompanha a
troca de código; reiniciar o WebSocket encerra partidas voláteis.

O ponto anterior é `rollback/antes-biblioteca-objetos-20261212`, commit `d8319d9`.
O checkout `/srv/baborace-fisica` e seu `.env` permanecem disponíveis. Para devolver
a rota experimental à entrega anterior, sem apagar o banco:

```bash
cd /srv/baborace-fisica
docker compose -p baborace-fisica up -d --build --wait --wait-timeout 180
```

Isso retorna os bind mounts e a imagem do WebSocket ao código anterior, mantendo
porta 18116 e volume experimental. Não usar `down -v`, reaplicar seed ou remover
tabelas. A migração 004 é aditiva: o código anterior ignora suas tabelas, e os
programas continuam guardados para uma futura retomada da expansão.

Para retomar a expansão, usar o mesmo comando em `/srv/baborace-biblioteca`, com o
`.env` experimental preservado. Reiniciar o servidor encerra as partidas voláteis.
Aplicativo PWA já instalado pode conservar a interface nova offline: fechar abas
e usar `html/classico.html` para acessar imediatamente o código anterior. Para
retirar também a instalação/cache local, usar as opções do navegador.

O backup anterior ao primeiro deploy fica em
`runtime/baborace-fisica-antes-biblioteca-20261212.sql`, permissão 600, fora do Git.
Restaurá-lo não faz parte do retorno normal, pois descartaria publicações posteriores.
