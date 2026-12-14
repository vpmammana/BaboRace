# BaboRace — sequência e rastreabilidade das decisões

Registro consolidado do histórico disponível em 12/12/2026. Preserva a ordem dos
assuntos e as mudanças de direção; não pretende reproduzir literalmente mensagens
anteriores. A especificação vigente está em [ESPECIFICACAO.md](ESPECIFICACAO.md).

| Ordem | Discussão ou pedido | Resultado / referência vigente |
| --- | --- | --- |
| 01 | Trazer o branch mais atualizado de github.com/vpmammana/baborace.git para o diretório local | Repositório e ambiente local; §1 |
| 02 | Verificar acesso por host.simserv.com.br e configurar para testar | Publicação acessível; §1 |
| 03 | Alerta de falha ao definir posição da fantasia, possivelmente carga lenta | Corrigir carga e posicionamento; §2 |
| 04 | Parte esquerda do tabuleiro escondida pela viewport | Revisar enquadramento completo; §2 |
| 05 | Fazer handoff | Manter documentação de continuidade e retorno; §1 |
| 06 | Criar branch novo, fazer commit e push sem alterar anterior | Isolamento Git e rollback; §1 |
| 07 | Debater zoom independente das divs fixas, com + e −, sem alterar ainda | Zoom exclusivo do labirinto; §2 |
| 08 | Centralizar no carrinho do usuário daquela tela, independentemente do outro jogador | Câmera por tela; §2 |
| 09 | Avaliar complexidade e depois implementar com possibilidade de voltar | Entrega reversível; §§1–2 |
| 10 | Carro visível sem desperdiçar área com margem externa; ajustar shiftX/shiftY | Prioridade de enquadramento; §2 |
| 11 | Dois movimentos: acompanhar continuamente ou só mover câmera perto da borda | Flags acompanhar/margem e percentuais; §2 |
| 12 | Flags de priorizar bordas do labirinto ou centro do carro; explicar antes | Movimento e prioridade independentes; §2 |
| 13 | Implementar e conferir se existe suíte administrativa de configurações | Flags na administração; §§1–2 |
| 14 | Administração apenas para administradores | Autorização administrativa separada; §1 |
| 15 | Login por e-mail semelhante ao orch3; DDL instalável do zero | Login e migrações; §1 |
| 16 | Apenas vpmammana@gmail.com como administrador | Allowlist específica do BaboRace; §1 |
| 17 | Perguntar se câmera atualiza ao vivo ou exige recarga | Distribuição por WebSocket; §2 |
| 18 | Terceira prioridade: centralizar eixo que cabe e limitar bordas no eixo que excede | Modo adaptativo; §2 |
| 19 | Verificar inserção de comandos por clique, explicar complexidade antes | Clique insere em Inserir aqui; §3 |
| 20 | Esclarecimento do detalhe da interação | Fluxo de seleção/inserção preservado; §3 |
| 21 | Autorizar clique; corrigir Espaço e impedir setas de rolar labirinto | Teclado encaminhado ao editor; §3 |
| 22 | Comandos sobrepondo borda superior; inspecionar game.php?usuario=victor | Regressão de layout corrigida; §§2–3 |
| 23 | Debater necessidade de fila no WebSocket, sem alterar | Evitar filas de estados obsoletos; §9 |
| 24 | Debater frequência de mensagens em função da velocidade | Política de publicação de estados; §9 |
| 25 | Trajetória segmentada dos remotos; transmitir velocidade, animar e discutir sincronização | Suavização e autoridade do servidor; §9 |
| 26 | Questionar colisões/sobreposição; cogitar leap frog | Leap frog não foi requisito escolhido; §9 |
| 27 | Exigir colisão entre carrinhos e imagens intercambiáveis | Física independente de imagem; §9 |
| 28 | Avaliar branch versus fork e risco de sobrepor main | Branch isolado e proteção de main; §1 |
| 29 | Autorizar regras de proteção e física compartilhada no servidor | Experimento autorizado; §§1 e 9 |
| 30 | Garantir /baborace preservado e novo em /baborace-fisica | Ambientes separados; §1 |
| 31 | Esclarecer deploy e diretório de desenvolvimento do novo | Documentar paths e publicação; §1 |
| 32 | Perguntar função de Escape | Não converter pergunta em requisito já implementado; §§3 e 6 |
| 33 | Comando loop equivalente a repete sem número de repetições | Loop contínuo entregue; §3 |
| 34 | Confirmar execução do programa de cada jogador no servidor após física | Autoridade no modo compartilhado; §7 |
| 35 | Onde selecionar Compartilhada e se Original continua pelo admin | Compatibilidade anterior; evolução em §7 |
| 36 | Debater queda de internet e parada imediata do carro | Reconexão e solo; §8 |
| 37 | Especificar simulação local offline, remotos congelados e mensagem modal | Solo e informação ao usuário; §8 |
| 38 | Volta ao grupo com consentimento se servidor estiver compartilhado; retorno normal se Original | Reconciliação sem replay offline; §8 |
| 39 | Conferir modo atual e debugar especificação antes de alterar | Separar consulta factual de configuração permanente; §§7–8 |
| 40 | Perguntar acesso ao admin experimental | URL administrativa; §1 |
| 41 | Dar dez segundos de reconexão com contagem e só então oferecer solo; seguir recomendações | Prazo único entregue; §8 |
| 42 | Dividir barra superior; criar/nomear variáveis, dropdowns e atribuir/incrementar/decrementar | Variáveis e comandos; §4 |
| 43 | Perguntar se comandos estão no MySQL e se variáveis deveriam estar | Persistência relacional nova; §5 |
| 44 | Perguntar onde ficam comandos/programas e se o BaboRace antigo tinha banco | Registrar constatação sem inventar persistência antiga; §5 |
| 45 | Alterar DDL para salvar programas por jogador, inicialmente sem autenticação, com biblioteca pública | Rascunhos e biblioteca por labirinto; §5 |
| 46 | Guardar referência do arquivo do mapa no MySQL e oferecer labirintos/instâncias/vagas/carrinhos | Cadastro e lobby; §6 |
| 47 | Autosave de inserção/deleção relacional normalizada com cascatas | Estrutura e sincronização; §5 |
| 48 | Programa sobrevive à instância e queda; trocar instância preserva programa no mesmo labirinto | Independência entre biblioteca e partida; §§5–6 |
| 49 | Outro labirinto começa vazio, com sua própria biblioteca | Isolamento por labirinto; §5 |
| 50 | Catálogo de comandos, sequência para executar no servidor ou browser, variáveis na DDL; estudar lacunas antes | Modelo normalizado e motor; §§3–5 e 7 |
| 51 | Mensagem isolada '[' | Sem definição funcional adicional |
| 52 | Mover bloco não é necessário; apagar/recriar basta; clipboard só se fácil | Movimento/clipboard fora dos requisitos essenciais; §3 |
| 53 | Transformar em PWA | Treino/edição com recursos offline; §7 |
| 54 | Esclarecer tabela de carrinhos e acrescentar entidade objetos; massa e atrito em ambos | Modelo físico comum; §9 |
| 55 | Biblioteca é leitura pública; edição de programa carregado vira nova versão | Publicações imutáveis e derivação; §5 |
| 56 | Nova instância pública somente se todas as vagas das atuais estiverem ocupadas | Regra de lotação por labirinto; §6 |
| 57 | Encerrar por inatividade/todos saírem; tecla de sair; mostrar ativos/vagas; reservar carro dez segundos | Ciclo de vida e reconexão; §§6 e 8 |
| 58 | Preferir sempre compartilhado; Original seria treino individual livre em qualquer labirinto | Direção atual substitui escolha de modo por instância pública; §7 |
| 59 | Valores atuais não acompanham programa; setup por comandos; Enter zera; definição pertence ao programa | Variáveis e execução; §4 |
| 60 | Chips de variáveis e ação Gravar e publicar | Interface e distinção rascunho/publicação; §§4–5 |
| 61 | Alterar mapa cria novo labirinto; ainda não fazer, decidir em sequência | Imutabilidade e discussão anterior à autorização; §6 |
| 62 | Correção explícita: valor no chip serve para debug e não é editável | Prevalece sobre qualquer interpretação anterior; §4 |
| 63 | Perguntar massa enorme para imóvel e divisão por zero | Corpos estáticos e massa inversa zero; §9 |
| 64 | Conservação de momento, absorção, restituição e módulo de Young | Corpos rígidos nesta etapa; deformação física real adiada; §9 |
| 65 | Stretch na batida respeitando seu eixo, com som e checkbox | Efeito visual direcional e áudio local; §10 |
| 66 | Confirmar independência de cada caixa; incluir coletas e eventos | Estado próprio por objeto/instância; §11 |
| 67 | Opinar sobre programa: funciona/não funciona/funciona em parte, opções fixas no banco | Avaliações sem texto livre; §12 |
| 68 | Contar opiniões e impedir repetição pela identidade anônima | Restrição única por identidade e versão; §12 |
| 69 | Autorizar implementação: 'pode fazer' | Início no branch codex/biblioteca-objetos; §1 |
| 70 | Pedir recuperação do histórico inteiro sem perder definições | Estes documentos tornam-se referência versionada; alterações posteriores devem atualizá-los |
| 71 | Pedir continuação do trabalho | Implementação no branch separado, mantendo a especificação e o ambiente original |
| 72 | Criar comando multiplicar uma variável por um número | Multiplique, com destino por dropdown, fator numérico, execução comum e catálogo na migração 005; §4 |
| 73 | Confirmar funcionamento móvel | Verificação em viewport de celular, inclusive gestos e toque no endereço público; sem afirmar teste em aparelho físico |
| 74 | Acrescentar volume porque o som está muito baixo | Slider de 0% a 100%, ganho ampliado e preferência local; §10 |
| 75 | Volume não aparece; suspeita de cache persistente | Atualização explícita da PWA, sem apagar programas, identidade ou preferências; §7 |
| 76 | Colorir toda a instância do comando para tornar a Programação mais infantil; flag `cor_da_instancia_do_comando` com padrão `true` na administração | Opção persistida na migração 006, aplicada ao vivo, com retorno ao título colorido ao desativar; §3 |
| 77 | Sombra em Repete e remoção da linha vertical à esquerda dos blocos para limpar a delimitação | Sombra suave nas instâncias de Repete e recuo sem linhas de hierarquia; §3 |
| 78 | Botões + da mesma cor e marcadores de inserção com um terço da largura do bloco principal, em qualquer nível | Cor uniforme, largura calculada pelo container principal e destaque do marcador atual; §3 |
| 79 | Repete interno sutilmente mais escuro que o externo | Gradação de 4% por Repete ancestral, preservando as cores dos controles; §3 |
| 80 | Borda de Repete um pouco mais grossa e tudo que se aplica visualmente a Repete também em Sempre | Repete e Loop com borda 2 px, sombra e gradação comuns, inclusive em aninhamento misto; §3 |
| 81 | Reduzir + para 1/6 da largura do bloco principal, à direita; miniatura na escolha do labirinto | Marcadores alinhados à direita e miniaturas SVG da geometria publicada, com cópia offline; §§3 e 6 |
| 82 | Seta para baixo no campo numérico deve mover o cursor de inserção, sem diminuir o número | Foco na Programação e marcador depois do comando, preservando seu nível e valor; §3 |
| 83 | Borda amarela às vezes não acompanha o clique no labirinto | Atualizar destaque em cada seleção; selecionar pelo cartão e ignorar respostas atrasadas de outra escolha; §6 |
| 84 | No mobile, escolher o labirinto deve levar às opções de nova corrida | Rolar até partidas/treino após seleção do usuário, respeitando movimento reduzido; §6 |
| 85 | Explicar "Meu programa" repetido e mostrar versões em cards na biblioteca | Título padrão de rascunhos distintos; cards identificam registro/estado/versão e mostram a prévia, sem apagar programas; §5 |
| 86 | Blocos com aba superior esquerda, padding e largura pelo conteúdo, iguais no editor e na biblioteca | Renderização compartilhada, limitada à largura disponível, com cores e contorno dos laços preservados; §3 |
| 87 | Remover Entrar no Repete e tornar + apenas símbolo com margem | + interno e setas navegam pelos laços; marcador compacto, ativo em verde; §3 |
| 88 | Unificar dropdown e edição literal; tirar rótulo Variável e acrescentar vezes em Repete | Campo editável com lista de variáveis, digitação literal e destino sem rótulo visual redundante; §4 |
| 89 | Rascunho com zero comandos não deve aparecer na biblioteca | Ocultar rascunhos vazios locais e do servidor, preservando os dados; §5 |
| 90 | Perguntar "quer mesmo apagar" ao clicar em ×; depois discutir lista de undo | Modal para comandos/variáveis e Delete, cancelamento padrão e aviso de subárvore; undo somente em discussão; §3 |
| 91 | Programa consolidado não deve ser alterado; carregar e alterar deve gerar nova versão; usuário contesta equivalência com o código atual | Registrar a diferença: o modal também contém rascunhos mutáveis, cópia só na carga de publicação e consolidação explícita; reorganização/versionamento em discussão; §5 |
| 92 | No Gigante, carregar o único programa, alterar e voltar mostra somente o alterado | Reproduzido em banco isolado: Abrir rascunho mantém ID e autosave substitui conteúdo; produção sem publicações do Gigante na consulta; não atribuir registro a navegador sem sua identidade; §5 |
| 93 | Criar break de Repete/Sempre que continue depois do laço; sem continuação o programa termina | Saia do laço, ancestral de laço mais próximo, atravessando Se internos e preservando laços externos; sem argumentos; §3 |
| 94 | Criar kill ou nome canônico para interromper imediatamente | Pare o programa encerra todas as instruções do próprio carrinho no ciclo em que é executado, preservando jogadores remotos e física; Freio controla a frenagem; §3 |
| 95 | Se variável = número ou outra variável, então, abrindo bloco que aceita comandos | Se com igualdade, campos de número/variável nos dois lados, + interno, aninhamento, biblioteca e DDL 007; sem Senão nesta etapa; §3 |
| 96 | Criar duas variáveis para posição X/Y do carro que sempre existam | Variáveis permanentes de leitura do próprio carrinho, chips ao vivo, operandos e condições, servidor/treino/offline, catálogo e referências normalizados na migração 008; §4 |
| 97 | Criar Se tocar com comandos internos e Bloco equivalente a executar uma sequência uma vez | Se tocar aceita filhos; Bloco tem estrutura visual de Repete sem contador; §3 |
| 98 | Se disparar ao tocar seria interrupção? Manter a ordem de execução para não complicar | Condição avaliada quando alcançada, sem interrupção/paralelismo; toques breves lembrados até a próxima passagem; §3 |
| 99 | Alvo somente por categorias: qualquer objeto, qualquer carrinho ou qualquer um | Dropdown com essas três categorias; sem escolha de corpo individual; persistência normalizada na migração 010; §3 |
| 100 | Variável permanente para número de batidas na parede | Contador de leitura do próprio carrinho, preservado ao reexecutar; DDL 011; HANDOFF |
| 101 | Templates compactos com abas; botão de variáveis à direita, também no mobile, abrindo modal de criação e chips | Paleta em duas linhas e modal de variáveis; HANDOFF e §4 |
| 102 | Além de qualquer objeto/carrinho, listar cada objeto e carrinho em Se tocar | Grupos com todas as colocações e carrinhos do labirinto, referências por identidade e DDL 012; substitui a restrição inicial da decisão 99; HANDOFF |
| 103 | Durante execução, mostrar valores das variáveis junto dos comandos no cabeçalho; se faltar espaço retirar comandos até terminar | Medir o espaço disponível, priorizar chips durante aquela execução e restaurar os comandos ao fim; altura fixa e rolagem dos chips; §4 |
| 104 | Animar ocultação e aparecimento para rastreabilidade visual | Transições de largura, deslocamento e opacidade nos dois sentidos; respeito à preferência de movimento reduzido; §4 |
| 105 | Permitir definir batidas na parede por Defina, marcando quais variáveis especiais aceitam atribuição; X/Y conservam Vá para | Marca definivel no catálogo, contador como destino explícito e inteiros não negativos; zerar por comando, sem reset automático; §4 |
| 106 | No Se, dropdown com =, > ou < | Comparador entre os operandos, preservando igualdade em programas anteriores; execução no servidor/treino e biblioteca normalizada; §3 |
| 107 | Casas decimais fixas no debug para o chip não tremer conforme seu conteúdo muda de largura | Duas casas em posições/variáveis locais, batidas inteiro, área numérica fixa e precisão completa preservada; §4 |
| 108 | Comando para mostrar texto destacado acima do carrinho; campo confirmado no bloco da Programação | Mostre texto, literal persistido na biblioteca e balão compartilhado; §4 |
| 109 | Cronômetro em segundos de simulação com ritmo igual para todos; reset confirmado apenas no próprio carrinho | Variável cronometro definível, base individual sobre ticks comuns, Defina com 0; §4 |
| 110 | Corrigir criação de variável bloqueada com mensagem de número/variável inválida em programa recém-publicado | Validar só declarações ao criar variável; permitir completar comandos depois, conservando a validação da gravação/execução e a publicação anterior |
| 111 | Mostre texto precisa aceitar campo vazio para limpar o balão | Regra existente confirmada por teste de edição, gravação, publicação e execução; vazio permanece string, não é erro numérico |
| 112 | Anotar comportamento estranho na segunda execução do programa complexo no Labirinto gigante 2 e fazer handoff, commit e push | Pendência registrada no início de HANDOFF.md; sintoma específico, IDs e modo ainda não identificados; sem reprodução ou causa confirmada |
| 113 | Investigar chegada prematura na segunda execução do programa do Labirinto gigante — cópia, sem alterar antes de explicar | Identificados labirinto 4 e publicação 33/v4; Vá para X recria contato com a chegada na altura anterior, antes de Vá para Y. Se tocar lembra esse contato novo até sua verificação; não é fila antiga nem atraso de rede |
| 114 | Propor zerar eventos, discutir e depois autorizar a implementação | Limpar eventos, sem parâmetros, descarta toques anteriores do próprio carrinho, preserva contatos ativos, outros jogadores, variáveis e efeitos já aplicados; inserir após os dois reposicionamentos; migração 016/linguagem 4/PWA 25 |
| 115 | Incluir comentário e título no registro da biblioteca ao publicar o rascunho, podendo pedir em modal | Publicar programa solicita título obrigatório e comentário opcional; campos por versão, cards, cópias/edições preservam a publicação anterior; DDL 017 e PWA 26, sem mudança na linguagem |
| 116 | Durante a execução, rolar o código para manter o comando visível, com animação e somente ao sair da tela | Acompanhamento suave no painel de Programação, deslocamento mínimo, campos próprios dos blocos, retorno nos laços, servidor/treino/offline; foco e cursor preservados, movimento reduzido e cancelamento por interação manual; PWA 27 |
| 117 | Encerrar investigação do carrinho ocupado: usuário encontrou outra página aberta e sair dela liberou o carro | Diagnóstico interrompido, sem alterações no jogo; identidade compartilhada entre Chrome/PWA e sessões por janela esclarecidas |
| 118 | Colocar no to-do a possibilidade de puxar a execução de uma janela para o aplicativo | Pendente em TODO.md: Continuar nesta janela, começando pelo compartilhado, mesma identidade, continuidade da execução, rascunhos preservados e controle exclusivo; treino/offline para avaliação posterior |
| 119 | Criar mapa_bi_axial.json para Repete/Se, com simetria nos dois eixos, quatro quadrantes conectados e largada superior esquerda/chegada superior direita; esclarecer oito participantes com ultrapassagem e colocar junto dos demais, disponível no admin | Arquivo em html, 27 paredes, ruas de 12 e trechos regulares de 18, prévia/percurso/grade para oito; administração aceita mapa_*.json; arquivo disponível para criar rascunho, sem cadastrar carros ou publicar labirinto automaticamente; docs/MAPA_BI_AXIAL.md |
| 120 | Corrigir vantagem das largadas, inclusive Fusca diante de uma quadra; definir chegada, distâncias e curvas aproximadamente iguais; fechar ligação superior para exigir passagem pelos demais quadrantes, sem exigir mesma linha de largada | Revisão do mapa com 18 paredes, ruas alternadas espelhadas, três passagens obrigatórias, oito largadas escalonadas e chegada X57/Y94; 19 curvas e distância ortogonal igual, diagonais com diferença até 2,63%; JSON importa largadas/chegada/evento, DDL 018 por labirinto, sem mudar posições globais ou versões publicadas; atualização protegida do rascunho Biaxial, ID 5 |
| 121 | Acrescentar (Em elaboração) em Gigante, Aristeu e Oficina; renomear Gigante para Labirinto simples (pronto para jogar), acrescentar pronto para jogar ao Biaxial Isonômico e garantir instalação do zero; usuário confirmou que Simples é a cópia com chegada, enquanto o original fica Em elaboração | DDL 019 renomeia os cinco publicados mantendo IDs e vínculos; catálogo inicial inclui também Simples e Biaxial Isonômico com snapshots completos; rascunho Biaxial separado permanece intacto; testes de instalação vazia, upgrade e reexecução |
| 122 | Esclarecer que Repete exige inteiro e criar comando que atribua a uma variável o inteiro de um número ou variável | Inteiro trunca em direção a zero, aceita fonte literal/local/do carrinho e destino local, inclusive origem igual ao destino; erro e ajuda de Repete dizem inteiro de 0 a 100; execução comum, DDL 020, linguagem 5 e PWA 28 |
| 123 | Criar Repita até com condição variável comparada a número ou variável usando <, > ou = | Repita até executa corpo ao menos uma vez e testa no fim, relendo operandos; campos/operadores de Se, visual dos laços, + interno, Saia do laço/Pare, corpo vazio sem bloquear física; DDL 021, linguagem 6/PWA 29 |
| 124 | Incremente com seletor +/− (padrão +), ignorando sinais no início do campo; medir espaço livre da borda do carrinho até a parede com direção e destino em dropdown | Direções fixas Direita/Esquerda/Acima/Abaixo confirmadas; medida física do corpo inteiro em unidades 0–100, só paredes/bordas, uma amostra por execução. ASTs/publicações antigas preservadas. DDL 022, linguagem 7/PWA 30. Repita até continua pós-teste; a pergunta não autorizou mudar essa semântica. |

## Escolhas de implementação desta entrega

Os detalhes abaixo concretizam pontos que estavam em aberto; não são atribuídos
retroativamente como instruções textuais do usuário:

- Mostre texto usa até 120 caracteres, vazio apaga, e preserva a fala entre
  execuções. Cronômetro inicia na ocupação e continua mesmo sem programa ativo;
  Defina também permite outro valor não negativo. Tempo de chegada pode ser
  guardado numa variável local, sem criar ranking/placar nesta entrega.
- Leitura de variável declarada e ainda não atribuída retorna zero. Exclusão de
  variável usada é bloqueada, inclusive por integridade relacional.
- Escape abre confirmação de saída. Inatividade padrão de 15 minutos, ajustável
  pelo administrador; interação ou execução renova o prazo, heartbeat não.
- Mapas publicados guardam geometria, perfis físicos e referências das imagens;
  alterações de mapa, colocação e material geram outro labirinto. Os arquivos
  de imagem continuam no filesystem e não são cópias versionadas no MySQL.
- Coleta única compartilhada, sem reaparecimento; ações iniciais abrir porta e
  emitir conclusão de objetivo. O objetivo não publica opinião automaticamente.
- Treino/solo usa o mesmo núcleo de física e interpretador do servidor, com remotos
  congelados apenas visualmente. A interface clássica conserva seus modos antigos.
- PWA prepara recursos públicos e labirintos já abertos; IndexedDB conserva edição
  local. Publicar exige confirmação do servidor; conflito entre abas preserva ambos
  os rascunhos, e perda de confirmação é recuperada por operação idempotente.
- Novas opiniões substituem a anterior da mesma identidade e versão. Não é
  garantia de uma opinião por pessoa física.
- A versão inicial inclui Gigante, Aristeu e Oficina de objetos. A Oficina permite
  testar caixas móveis, chave, porta e objetivo em instâncias independentes.

## Regras de continuidade

1. Atualizar a especificação quando surgir correção; registrar a mudança neste histórico.
2. Antes de simplificar uma entrega, conferir se o requisito retirado foi pedido pelo usuário.
3. Não marcar sugestão como decisão explícita nem implementação como entregue sem teste.
4. Preservar decisões abertas, limitações e comportamento de retorno.
5. HANDOFF referencia estes documentos; não depende de memória informal da conversa.
