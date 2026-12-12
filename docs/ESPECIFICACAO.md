# BaboRace — especificação consolidada da conversa

Atualizada em 12/12/2026. Este documento reúne os requisitos do histórico disponível,
incluindo correções posteriores. É uma consolidação, não uma transcrição literal.
O [histórico de decisões](HISTORICO_DECISOES.md) conserva a sequência da discussão.

## Como interpretar este documento

- **Entregue**: comportamento da base `d8319d9`, documentado no HANDOFF e nos testes.
- **A implementar**: requisito discutido e incluído na autorização “pode fazer”.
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
- Experimento de física: `/srv/baborace-fisica`, URL
  `https://host.simserv.com.br/baborace-fisica/`, banco e serviços separados.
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

- Branch `codex/biblioteca-objetos`, checkout `/srv/baborace-biblioteca`.
- Base `d8319d9`, ponto de retorno `rollback/antes-biblioteca-objetos-20261212`.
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
- Com o labirinto em foco, atalhos de programação são encaminhados ao editor e
  não deslocam o container por scroll nativo.
- Corrigir faixa superior: comandos e seta não podem sobrepor a borda ou sumir.
- Delete apaga o próximo comando; Enter inicia/interrompe a execução.
- `loop` repete sem contador até interrupção; aceita blocos internos, inclusive
  `repete`. Loop vazio precisa ceder tempo e permitir interrupção.
- Não expandir loop infinito em memória. Comandos depois de loop infinito não
  são alcançados na execução normal.
- `se` aparece historicamente, mas ainda não tem semântica executável definida.

### A implementar / preservar

- Não é necessário mover blocos nesta etapa. Usuário pode apagar e recriar.
- Clipboard, recortar/colar e deslocamento de subárvores são opcionais futuros,
  não pré-requisito para concluir o restante.
- Execução usa snapshot do programa; editar durante uma execução afeta a próxima.
- Mesmo programa precisa ser representável no servidor e no navegador.
- Não transformar edição visual em alteração de um programa público já publicado.

## 4. Variáveis

- Dividir a área fixa superior para acomodar comandos e variáveis.
- Botão **Criar variável**, com nome escolhido pelo jogador.
- Variáveis aparecem como **chips** na área superior.
- Mostrar o valor atual no chip para debug, **somente leitura**. Não editar valor
  clicando no chip nem criar um campo de valor inicial fora do programa.
- Nova variável deve ficar imediatamente disponível em todos os dropdowns.
- Campos numéricos dos comandos podem escolher número literal ou referência a
  variável por dropdown.
- Novos comandos para **definir/atribuir valor** e **incrementar** variável.
- Incremento negativo permite decrementar; variável de destino é um dropdown.
- A definição/declaracão de variável pertence ao programa e deve ser persistida.
- Ao iniciar a execução com Enter, valores são zerados. Comandos do próprio
  programa realizam o setup dos valores desejados.
- Valores atuais de execução não acompanham a versão publicada; acompanharão
  apenas o estado de debug da execução correspondente.
- Usar referências estáveis, não somente strings com o nome, para manter
  integridade entre comandos e variáveis.
- **Em aberto:** se ler uma variável declarada antes do primeiro comando de
  atribuição deve retornar zero ou gerar erro pedagógico. O zero ao iniciar foi
  definido pelo usuário; a exigência de atribuição antes da leitura foi proposta,
  não confirmada separadamente.
- **Proposta técnica:** impedir exclusão de variável referenciada e explicar onde
  ela é usada; não remover referências silenciosamente.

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
- Biblioteca tem leitura pública e uma janela própria acessível pelo jogo.
- Programa publicado não é editado pelos visitantes. Carregar e editar gera
  rascunho próprio e uma nova versão ao publicar; preservar vínculo de origem.
- Publicações imutáveis permitem identificar exatamente a versão executada e
  avaliada. Não produzir versão pública a cada tecla.
- Recuperar programa depois de queda de conexão; permitir carregar programas da
  biblioteca do labirinto.
- Mesmo labirinto, outra instância: levar o programa, reiniciando o estado de jogo.
- Outro labirinto: começar programa vazio; biblioteca e rascunho anteriores
  continuam recuperáveis no seu labirinto.
- Jogadores sem autenticação pessoal nesta fase; utilizar identidade anônima.
- **Limite:** rascunho privado associado ao navegador não implica recuperação em
  outro dispositivo. A conversa não definiu login, link de recuperação ou exportação.
- **Proposta técnica:** revisão otimista, confirmação após COMMIT e operações
  idempotentes; conflito entre abas não pode sobrescrever silenciosamente.
- **Proposta técnica:** IndexedDB conserva edição offline e alterações pendentes.
  Não é possível confirmar gravação no MySQL enquanto a rede está indisponível.
- Rascunhos e publicação não devem incluir posições, velocidades ou valores
  transitórios das variáveis de uma partida.

## 6. Labirintos e instâncias

- Cadastro de labirintos no MySQL. Pode guardar referência validada ao arquivo do
  mapa; a origem em arquivo texto não precisa ser eliminada.
- Alterar mapa cria **novo labirinto**, preservando o anterior e sua biblioteca.
- Ao entrar, mostrar labirintos e instâncias com jogadores reais em andamento.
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
- Botão e tecla de sair; **proposta**: Escape abre opção de sair, fechando primeiro
  diálogos ou dropdowns que já estejam abertos. A tecla ainda não foi fixada pelo usuário.
- **Em aberto:** duração de inatividade e quais atividades renovam esse prazo.
- **Em aberto:** se mudar propriedades físicas/posicionamento de objetos também
  cria novo labirinto. Preservar a interpretação de programas já publicados é o
  critério recomendado.
- Instâncias são voláteis; reiniciar servidor pode encerrar partidas, mas não deve
  apagar labirintos, programas, publicações ou avaliações.

## 7. Compartilhado, treino e PWA

- A direção escolhida é jogo público **sempre compartilhado**: servidor executa
  programas e resolve a física da instância.
- Usuário questionou a utilidade de escolher Original/Compartilhado por instância;
  não perpetuar essa escolha como requisito de lobby público.
- Treino individual disponível em qualquer labirinto, sem depender da lotação.
- Qualquer pessoa pode abrir treino; seu estado não afeta partidas públicas.
- Transformar em **PWA**, incluindo recursos necessários ao treino/edição offline.
- **Proposta técnica recomendada:** usar o mesmo motor e interpretador no navegador
  para treino, reduzindo diferenças físicas em relação ao servidor. O Original
  legado usa um motor diferente; “treino no navegador” não exige esse motor antigo.
- Primeira visita/download exige rede; offline usa recursos previamente guardados.
- Não prometer execução contínua com navegador fechado ou sincronização de fundo
  garantida em todos os dispositivos.
- Administração e sessões administrativas não entram no cache offline da PWA.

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

### Evolução aprovada / distinção importante

- Acrescentar reserva efetiva de carrinho por 10 segundos no servidor.
- Base anterior não reserva o carro e usa Original sem colisão com remotos no solo.
- Futuro treino com motor comum deve manter remotos congelados e não permitir que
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
- **Em aberto:** mudar para regra específica de pares de materiais. Sem nova
  decisão, preservar explicitamente a regra do motor.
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
- **Em aberto:** coleta única compartilhada ou por jogador, reaparecimento,
  catálogo inicial exato de ações e definição formal de objetivo/conclusão.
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

