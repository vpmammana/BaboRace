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

## Labirintos, biblioteca, variáveis e objetos — ambiente experimental

O ambiente experimental inclui as variáveis permanentes
**posição X** e **posição Y** do próprio carrinho. Mantém **Se**, **Saia do laço**,
**Pare o programa**, confirmação de exclusão, biblioteca em cards com
prévias e os comandos como blocos
com aba e campo único para número/variável, além de miniaturas, cores, PWA, volume,
biblioteca e comando **Multiplique**. O ambiente oferece seleção de labirintos e partidas,
programas salvos no MySQL, variáveis, publicação e opiniões, objetos interativos e
treino offline em PWA. O checkout é `/srv/baborace-biblioteca`, publicado na rota
experimental `https://host.simserv.com.br/baborace-fisica/`. O jogo original continua
em `/srv/baborace`, porta 18096, com seu próprio banco. O `main` não foi alterado.

Durante a execução, o painel de Programação acompanha o comando atual com
rolagem suave, somente quando ele sai da área visível. O labirinto e o ponto de
inserção permanecem no lugar, inclusive no celular e no treino offline.

Na entrada, escolha **Oficina: caixas, chave e porta** para experimentar caixas, chave, porta
e objetivo, ou um dos mapas anteriores. Escolha uma partida e um carrinho livre;
**Treinar sozinho** está sempre disponível. Partidas públicas executam programas e
física no servidor. Treinos usam o mesmo motor no navegador. Uma nova partida
pública só pode ser criada quando as existentes daquele labirinto estão lotadas.

Cada labirinto mostra uma miniatura das suas paredes e objetos, gerada com os dados
do mapa publicado. As miniaturas já carregadas ficam disponíveis offline.

O arquivo `html/mapa_bi_axial.json` está disponível para criar outro labirinto
pela administração: ruas espelhadas nos quatro quadrantes e vias para ultrapassagem.
Inclui oito largadas equilibradas e chegada; a passagem superior fechada obriga
a corrida a atravessar os dois quadrantes inferiores. A importação guarda as
posições por labirinto, sem mudar os carrinhos globais ou os mapas publicados.
Veja a [prévia e as instruções do mapa bi-axial](docs/MAPA_BI_AXIAL.md).

A instalação inicial já inclui cinco labirintos publicados:

- Labirinto gigante (Em elaboração)
- Labirinto Aristeu (Em elaboração)
- Oficina: caixas, chave e porta (Em elaboração)
- Labirinto simples (pronto para jogar)
- Biaxial Isonômico (pronto para jogar)

O Simples é a antiga cópia do Gigante com chegada. O Biaxial Isonômico inclui
as largadas por labirinto e a chegada quadriculada. Em instalações existentes,
a atualização conserva os IDs, os programas vinculados e os objetos publicados.

Clique na miniatura, no título ou no botão para selecionar: a borda amarela muda
imediatamente. No celular, a página rola até as opções de corrida e treino,
respeitando a preferência de movimento reduzido. Trocas rápidas preservam os dados
da última escolha, mesmo quando uma resposta anterior demora a chegar.

Use **Variáveis**, à direita do cabeçalho, e **+ Acrescentar variável** para criar
um chip de debug. O modal reúne todas as variáveis e acompanha os valores sem
pausar a execução; Fechar ou Escape volta ao jogo. A barra tem duas fileiras de
templates com abas, sem valores; no celular, deslize os comandos horizontalmente.
O botão Variáveis permanece visível à direita. Nos comandos, escolha número ou
variável; **Defina**, **Incremente** e **Multiplique** alteram valores. Multiplique
substitui o valor da variável pelo produto com o multiplicador: `contador = 4`,
seguido de `Multiplique contador por 3`, resulta em `12`. Aceita zero, negativos
e decimais. Enter zera as variáveis criadas pelo jogador e inicia o programa. O chip não é editável.
O rascunho é salvo automaticamente; **Gravar e publicar** disponibiliza uma versão
imutável na biblioteca. Editar uma publicação cria outro rascunho. As opiniões são
**Funciona**, **Não funciona** e **Funciona em parte**, uma por identidade e versão.

**posição X** e **posição Y** estão sempre disponíveis, inclusive em programas
antigos ou vazios. Mostram o centro do carrinho na escala de 0 a 100 do labirinto:
X cresce para a direita e Y para cima, independentemente do zoom. São automáticas,
sem botão de apagar e sem atribuição por Defina/Incremente/Multiplique; podem ser
usadas como valores ou nos dois lados do Se. Os chips acompanham o carrinho visível
mesmo com o programa parado, com até duas casas decimais; os comandos consultam
a posição da simulação ao executar, com sua precisão completa. No compartilhado,
o servidor usa a posição real daquele jogador. O treino offline usa a física local.
**batidas na parede** também está sempre disponível e é somente leitura. Conta
impactos contra paredes do mapa e bordas externas; objetos e outros carrinhos não
entram na contagem. Permanecer empurrando a mesma parede não soma a cada quadro;
sair e bater novamente soma outra batida. Duas faces de uma quina atingidas no
mesmo passo contam uma vez. Teletransportar ou nascer encostado não conta como
batida. O motor exige aproximação maior que 0,000001 unidade/s para ignorar ruído
numérico; colisões lentas acima disso contam, mesmo sem som.

O contador começa em zero ao ocupar um novo carrinho numa partida ou abrir um
treino. Executar/parar o programa não zera. Uma reconexão dentro da reserva mantém
a contagem; jogar sozinho após a queda continua do último valor recebido. Voltar
ao grupo retoma o valor autoritativo do servidor, sem somar batidas do treino solo.
Recarregar um treino inicia outra simulação, com contador zero. Essas três variáveis
não ocupam as 32 declarações disponíveis para o jogador e seus valores atuais não
são gravados no programa; apenas a referência é salva no MySQL (DDL 011).

**Se … = … então** aceita número ou variável em cada lado. Use seu **+** interno
para inserir comandos, outros Se ou laços. A comparação numérica é avaliada ao
entrar no bloco; ele executa uma vez se os valores forem iguais. **Saia do laço**
equivale a `break`: sai do Repete ou Loop (Sempre) mais próximo, mesmo dentro de
um Se, e continua depois desse laço. Laços externos continuam normalmente;
sem instruções restantes no programa, a execução termina. Fora de laços, sua
inserção é bloqueada. **Pare o programa** encerra todas as instruções daquele
carrinho assim que o comando é executado; outros jogadores continuam. O movimento
segue a física, e **Freio** controla a frenagem. Os três comandos funcionam no
treino offline, na partida compartilhada e nos programas guardados na biblioteca.

**Meu programa** é o título inicial de um rascunho, editável em **Nome do programa**.
Rascunhos diferentes podem ter o mesmo título. A biblioteca distingue cada registro
por identificador, estado e versão, com contagem e prévia completa dos comandos.
Carregar uma publicação cria uma cópia própria; registros existentes são preservados.
Rascunhos sem comandos ficam ocultos na biblioteca, inclusive os guardados offline.

**Gravar e publicar** abre um modal para confirmar ou alterar o **título** e
escrever um **comentário opcional** sobre o programa ou as mudanças da versão.
O título aceita até 100 caracteres; o comentário, até 1000 e várias linhas.
Cancelar conserva os dados anteriores. Ambos aparecem no card da biblioteca,
e uma cópia os mantém preenchidos para você ajustar antes da próxima publicação.
**Abrir rascunho** retoma o mesmo registro: o salvamento automático substitui seu
conteúdo, sem guardar versões anteriores. Estar nessa janela não significa estar
publicado. Separar rascunhos e versões consolidadas está em discussão; o fluxo de
versionamento não foi alterado nesta atualização.

No editor experimental, **×** e **Delete** abrem **Quer mesmo apagar?**; Cancelar
recebe o foco inicial e Escape cancela. Apagar Repete/Loop avisa que remove também
os comandos internos. Variáveis usadas continuam protegidas. Uma lista de undo
foi proposta, mas ainda não está implementada.

**Se tocar** oferece Qualquer objeto, Qualquer carrinho e Qualquer um, além de
cada objeto e carrinho do labirinto em grupos separados. Duas caixas do mesmo
modelo são escolhas distintas (Caixa 1, Caixa 2); a posição inicial aparece na
dica da opção. O alvo é o elemento do labirinto, não o jogador que ocupa o carro.
O próprio carrinho aparece identificado na lista, mas não toca em si mesmo.
A referência individual é salva de forma relacional (DDL 012), preservada na
biblioteca e nas outras instâncias do mesmo labirinto. No treino/solo, carrinhos
que não participam da simulação não produzem contato, mesmo quando aparecem
congelados após uma desconexão. Paredes continuam fora do Se tocar.
O teste acontece ao chegar ao comando e preserva a ordem do programa. Batidas rápidas
desde a última verificação também são consideradas; use dentro de Loop para testar
repetidamente. **Bloco** agrupa comandos executados uma vez, com + interno e sem
contador de repetições. Ambos funcionam na biblioteca, no servidor e no treino.

**Limpar eventos** descarta os toques anteriores do seu carrinho para todos os
**Se tocar**, sem parâmetros. Contatos que ainda estão acontecendo continuam
valendo; novos toques voltam a ser detectados. Não altera variáveis, batidas,
cronômetro, outros jogadores nem efeitos dos objetos. Para reiniciar um percurso,
insira **depois de Vá para X e Vá para Y**: a posição intermediária desses comandos
pode tocar a chegada. Disponível no grupo e no treino, inclusive offline.

**Sair** ou Escape abre a saída da partida. Desconexões reservam o carrinho por dez
segundos, com contagem antes de oferecer solo. Voltar ao grupo depois de jogar solo
exige consentimento; o percurso offline não é reproduzido no servidor. A PWA permite
reabrir o editor e treinar sem rede nos labirintos previamente preparados online.

No canto superior direito, **Som ativado** liga/desliga os impactos e **Volume**
ajusta de 0% a 100%. As duas preferências ficam guardadas neste navegador. O padrão
de volume é 75%; o ganho máximo é quatro vezes o anterior. O controle funciona
por toque ou teclado, mantendo a mesma altura da barra no celular.

Se uma versão antiga esconder o controle, abra **Atualizar aplicativo** na entrada
ou o [link direto de atualização](https://host.simserv.com.br/baborace-fisica/html/atualizar.html).
O processo exige conexão, instala a versão atual e volta à entrada nesta aba,
preservando identidade, programas e preferências. Não é necessário limpar os dados
do navegador. O volume aparece depois de entrar em uma partida ou treino.

Administração de mapas e objetos: `/baborace-fisica/html/admin_labirintos.php`,
protegida pelo mesmo login administrativo por e-mail. Somente
`vpmammana@gmail.com` está autorizado nesta instalação. A câmera continua sendo
configurada ao vivo em `admin.php`. O flag Original/Compartilhada de
`admin_fisica.php` controla a interface clássica; o novo lobby sempre usa partidas
compartilhadas e oferece treino local separadamente.

Antes de publicar um rascunho, use **Renomear**, ao lado do nome, e **Salvar nome**.
Isso altera o labirinto aberto, preservando seu mapa e objetos. **Criar uma cópia**
é uma ação separada e cria outro labirinto; mapas publicados continuam imutáveis.

Em **Administração → Aparência da Programação** (`html/admin_editor.php`),
`cor_da_instancia_do_comando` vem ativado (`true`): o bloco inteiro recebe a cor
do tipo, incluindo blocos dentro de Repete e Loop. Desativar restaura o visual
com somente o título colorido. Salvar aplica a mudança por WebSocket, sem recarga
nem alteração do programa, foco, ponto de inserção ou execução. O treino offline
conserva a última configuração recebida. A opção só pode ser alterada por administrador.

Repete e Sempre (chamado **Loop** no editor) têm borda de 2 px, contra 1 px dos
demais comandos, a mesma sombra suave e tom 4% mais escuro por ancestral de
qualquer um dos dois tipos. Há recuo nos níveis
internos e sem linhas verticais de hierarquia. Todos os botões **+** usam a mesma
cor. Os marcadores mostram somente **+**, com largura do símbolo e margem, à direita.
O marcador atual continua destacado em verde. Dentro do campo de valor, seta
para baixo mantém o número e leva o marcador para depois daquele comando, no
mesmo nível, com o foco na Programação.

Editor e biblioteca usam blocos com o nome em uma aba superior esquerda, largura
ajustada ao conteúdo até o limite disponível e espaçamento interno. No editor,
o próprio campo permite digitar um número ou selecionar variável pela seta;
Alt+↓ abre as opções pelo teclado. Digitar substitui a referência por um literal.
Repete mostra **vezes** depois do valor; o **+** interno substitui o botão Entrar.

O [guia da biblioteca e do modelo de dados](docs/BIBLIOTECA.md) explica persistência,
defaults, limites e retorno. A [especificação](docs/ESPECIFICACAO.md) e o
[histórico de decisões](docs/HISTORICO_DECISOES.md) preservam as definições discutidas.
O checkout anterior `/srv/baborace-fisica` permanece em `d8319d9`, ponto de retorno
`rollback/antes-biblioteca-objetos-20261212`; não foi integrado ao branch novo.

## Instalação do ambiente experimental

O [handoff da sessão](HANDOFF.md) registra as correções, a infraestrutura em uso,
os resultados dos testes e as limitações conhecidas para continuar o trabalho.

O ambiente usa Docker Compose, PHP/Apache, MariaDB e um serviço WebSocket.
O banco fica em um volume exclusivo, inicializado com os seis carrinhos do projeto.
As credenciais locais ficam em `.env`, fora do Git. Antes da primeira execução,
configure o envio de e-mail e o administrador conforme a seção de instalação.

```bash
cd /srv/baborace-biblioteca
bash deploy/prepare.sh
```

O projeto Compose padrão é `baborace-fisica`, com volume
`baborace-fisica_database` e acesso `http://127.0.0.1:18116/baborace/` no servidor.
Não reutilize o `.env`, o nome de projeto ou o volume do jogo original.
Para publicar a rota separada `https://host.simserv.com.br/baborace-fisica/`,
defina essa URL em `BABORACE_PUBLIC_URL`, execute novamente `prepare.sh` e então:

```bash
sudo bash /srv/baborace-biblioteca/deploy/publish-apache.sh
```

O script instala `baborace-fisica.conf`, valida e recarrega o Apache. Mantém a
rota original `/baborace/` e separa também os cookies do ambiente experimental.
A conexão WebSocket usa o mesmo domínio e HTTPS. O banco não expõe uma porta no
servidor; os arquivos administrativos antigos não são publicados. O último passo
exige acesso sudo; iniciar o Compose sozinho não publica a nova rota. Neste servidor
essa rota já está configurada e não precisa ser republicada no Apache.

## Interface clássica preservada

O link **Versão anterior** abre `html/classico.html`; as URLs `html/game.php`
continuam disponíveis. As instruções desta seção até a seção de administração
descrevem essa interface e seu mundo único, anteriores à biblioteca e ao lobby.

Em **Administração → Física e objetos**, escolha **Compartilhada** para ativar
as colisões no servidor. **Original** volta à simulação anterior. Uma instalação
nova ou atualização começa no modo original. A mudança chega às telas pelo
WebSocket, sem recarga, e interrompe os programas em andamento. Alterar perfis
também reinicia a simulação: conserva posições quando possível e zera velocidades.
As configurações da câmera continuam independentes e não interrompem programas.

O servidor calcula o mundo 60 vezes por segundo com Planck 1.4.2 e executa os
blocos em ciclos de 300 ms. Os navegadores enviam o programa, não as posições.
As telas animam os estados recebidos, com um atraso visual de aproximadamente
100 ms, e não calculam colisões por conta própria. Há até 20 atualizações de
movimento por segundo, mensagens adicionais ao começar um contato e uma mensagem
por segundo quando tudo está parado. Isso evita divergências de colisão entre
duas telas; conexão lenta ainda pode causar pausas visuais.

Os perfis físicos são independentes da fantasia: retângulo, círculo ou polígono
convexo de 3 a 8 vértices. O administrador configura dimensões, massa, resistência
ao movimento, atrito, elasticidade e rotação, e associa um perfil a cada objeto.
As dimensões são percentuais do mapa; o zoom não altera os corpos. A imagem é
ajustada dentro dessas dimensões, preservando a proporção. O contorno é uma
aproximação configurada, sem análise automática dos pixels da imagem.

Enter inicia ou interrompe o programa no modo compartilhado; interromper cancela
os próximos comandos e deixa a inércia agir. Os valores são lidos ao iniciar: uma
edição vale na execução seguinte. `vá! X/Y` procura espaço livre perto do destino,
sem colocar um objeto dentro de uma parede ou de outro carrinho. A desconexão
interrompe o programa e a velocidade do jogador; a reconexão não o repete.
Carrinhos sem jogador continuam no mapa e podem ser empurrados. As configurações
persistem no banco; posições e programas ficam em memória e recomeçam após reiniciar
o serviço. Esta primeira versão tem um único mundo compartilhado, com os seis
objetos existentes; não implementa salas nem gravação de partidas.

### Queda de conexão e modo solo

Ao detectar uma queda, o jogo pausa nesta tela e tenta reconectar por **10 segundos**,
com contagem regressiva. Novas tentativas não reiniciam esse prazo. O navegador
avisa quando detecta que ficou offline; para uma falha silenciosa, o jogo verifica
respostas do servidor e detecta a falta delas em até aproximadamente cinco segundos,
com a aba ativa. A contagem de dez segundos começa nessa detecção.

Se a conexão não voltar, aparece **Jogar sozinho** ou **Continuar tentando**.
O modo solo usa a física original no navegador e mantém os demais carrinhos
congelados, sem colisões com eles. A programação, a câmera e o zoom são preservados.
Um programa que estava no servidor é interrompido: pressione Enter para executá-lo
localmente. No modo Original, o programa local fica pausado durante a espera e
continua quando você escolhe jogar sozinho ou quando retorna à partida Original.

Se o servidor voltar no modo Original, o retorno é automático, mantendo a posição
e a execução locais; apenas a posição atual é enviada, sem acumular mensagens.
Se estiver no modo Compartilhado depois de uma partida local, o jogo pergunta
**Voltar ao grupo** ou **Continuar sozinho**. Aceitar restaura a posição atual do
servidor, descarta o percurso solo e mantém o programa editado parado até Enter.
Recusar mantém a partida solo e um botão para voltar depois, sem repetir a pergunta.
Essa escolha também impede retorno automático posterior até você usar o botão.
Uma queda breve no Compartilhado permite retomar automaticamente durante a espera,
sem repetir o programa interrompido.

A reconexão consulta o modo antes de ocupar o carrinho. Se outra tela já o estiver
usando, você pode continuar sozinho ou escolher outro em uma nova aba, preservando
a programação na tela atual. Trocas de configuração durante o retorno são
validadas pelo servidor antes de aceitar a entrada. Os diálogos pausam a simulação
local, mas não bloqueiam a reconexão; Escape escolhe a opção secundária.

Solo é uma escolha desta tela e não modifica a configuração administrativa. A página
precisa estar carregada antes da queda; esta função não permite recarregar ou abrir
o jogo sem internet. No servidor, o carrinho desconectado para e permanece sujeito
a colisões dos outros jogadores. Ao voltar, sua posição pode ter mudado.

O retorno mais simples é selecionar **Original** no painel. Para comparar com o
código anterior, a tag `rollback/antes-fisica-compartilhada-20261212` aponta para
`ac0bb74`. O checkout e o serviço público originais também permanecem disponíveis.
Ao restaurar código antigo em outro checkout, mantenha explicitamente projeto,
porta e volume separados: o Compose antigo usa nomes e porta diferentes.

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
| → | Entra diretamente no loop. Nos outros blocos, edita o valor; no fim do contador de uma repetição, entra nela. |
| ← | Sai da repetição para o bloco que a contém, quando o foco está no painel. |
| Enter | Executa o programa. Outra pressão interrompe um loop; no modo compartilhado, também interrompe programas finitos. |
| Delete / Backspace | Apaga o bloco depois do marcador, quando o foco está fora de um campo. |

O bloco **loop (sempre)** repete os comandos internos sem contador. Para usá-lo,
clique nele na faixa superior, pressione **↑** para colocar o marcador antes do
bloco e **→** para entrar. Insira os comandos que serão repetidos; **←**, com foco
na Programação e fora dos campos numéricos, volta ao nível anterior. Ele também
pode conter `repete`, ou estar dentro de outra repetição.

**Enter** inicia e outra pressão interrompe o programa. Um loop alcançado não
termina sozinho: comandos depois dele não são executados. Mesmo vazio, ele continua
podendo ser interrompido. Editar ou apagar blocos durante a execução não altera o
programa em andamento; as mudanças valem ao iniciar novamente. O loop funciona
nos modos compartilhado e original deste branch experimental.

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

Abra **Administração** na página de escolha dos carrinhos do ambiente desejado.
O painel experimental fica em `/baborace-fisica/html/admin.php` após a publicação.
Neste servidor, somente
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

1. Clone o repositório e entre no diretório. Para reproduzir esta entrega, use
   o branch `codex/incremento-distancia` ou um commit posterior que inclua a migração
   022. Execute `bash deploy/prepare.sh` uma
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
   `BABORACE_PUBLIC_URL=http://127.0.0.1:18116/baborace`; para publicação, use a URL
   HTTPS e configure o proxy Apache.

O DDL de instalação é composto por [deploy/seed.sql](deploy/seed.sql), que cria as
seis tabelas e os carrinhos originais em um volume vazio, e pelas migrações em
[sql/migrations](sql/migrations). O serviço web executa `php/migrar.php` antes de
iniciar o Apache, tanto na instalação quanto nas atualizações. A migração 001 cria
usuários administrativos, links, limites de solicitações, auditoria e configurações.
A migração 002 acrescenta a prioridade `adaptativo`, preservando os valores salvos.
A migração 003 cria as configurações e perfis físicos e acrescenta a associação
do perfil aos objetos existentes, mantendo a simulação original selecionada.
A migração 004 acrescenta identidades anônimas, labirintos e suas geometrias/perfis
congelados, carrinhos/objetos/eventos, programas normalizados, versões, variáveis,
opiniões e registro de instâncias/reservas. Não modifica os arquivos 001–003 nem
apaga dados anteriores. O estado físico das partidas permanece volátil.
A migração 005 acrescenta `multiplicar` e seus parâmetros `destino`/`valor` ao
catálogo, sem alterar programas existentes nem as migrações anteriores.
A migração 006 cria `configuracoes_editor`, com `cor_da_instancia_do_comando`
ativado por padrão, revisão e vínculo ao administrador que salvou a opção.
A migração 007 acrescenta `se`, `sair_laco` e `parar`, os operandos normalizados
`esquerda`/`direita` da condição e o CHECK que permite literais nesses dois lados.
Destinos continuam exigindo referências de variável. Programas anteriores são preservados.
A migração 008 cria `variaveis_sistema` e a referência `sistema_codigo` em
`argumentos_comando`, com FK e exclusão mútua entre literal, variável do programa
e variável do sistema. Destinos não aceitam variáveis do sistema. Posições atuais
permanecem na simulação; programas/publicações anteriores não são reescritos.
A migração 018 cria `largadas_labirinto`, com posições opcionais por mapa e
deleção em cascata. Prévia e publicação aplicam essas posições; mapas anteriores
sem largadas próprias preservam seu comportamento. Instalações novas e upgrades
executam a mesma sequência até 022. A migração 019 atualiza os nomes do catálogo
e cria Simples/Biaxial Isonômico caso ainda não existam, com geometria, carrinhos,
perfis, chegadas e evento do Biaxial. Ambos já ficam publicados numa instalação
vazia; não é necessário montá-los manualmente na administração. A migração
adota as versões existentes pelos nomes/arquivos conhecidos e preserva seus IDs
e dados; o rascunho separado chamado Biaxial continua rascunho. Reexecutar o
migrador não duplica os mapas nem repõe nomes alterados posteriormente.
A migração 020 acrescenta **Inteiro**, com `destino` e `valor` normalizados, sem
reescrever programas anteriores. O comando guarda na variável escolhida a parte
inteira do número ou variável de origem: `2,8 → 2` e `−2,8 → −2`, sem arredondar.
Pode usar a mesma variável como origem e destino. Repete exige inteiro de 0 a 100;
use Inteiro antes dele para converter uma quantidade fracionária. A origem aceita
também variáveis do carrinho; o destino é uma variável criada pelo jogador.
Treino e servidor usam a mesma implementação. Linguagem 5/PWA 28: clientes antigos
recebem a orientação de atualizar antes de abrir ou alterar um programa com Inteiro.
A migração 021 acrescenta **Repita até**, com os dois operandos e comparação
normalizados. Executa o conteúdo ao menos uma vez; no fim de cada volta verifica
**=**, **>** ou **<** entre números ou variáveis (inclusive do carrinho). Continua
depois do bloco quando verdadeiro, repete enquanto falso. Aceita comandos internos,
Saia do laço e Pare o programa. Condições nunca atingidas podem ser interrompidas;
laços vazios não bloqueiam a simulação. PWA 29/linguagem 6 protege os programas novos
contra clientes antigos. Não altera publicações ou a semântica do comando Se.
A migração 022 acrescenta **Distância da parede** e o seletor **+ / −** do
**Incremente**. O sinal padrão é +; sinais digitados/colados no início do campo
são ignorados. O operando pode ser uma variável, inclusive negativa. Literais
negativos dos programas antigos são preservados; aparecem como − e magnitude
positiva no editor. O novo comando mede o espaço livre desde a borda física do
carrinho até a parede nas direções fixas Direita, Esquerda, Acima ou Abaixo e
guarda numa variável do jogador. Usa unidades do mapa (0–100), considera todo o
corpo físico, inclui bordas externas e ignora objetos/carrinhos. Mede somente
quando executado; use num laço para atualizar. Direção e sinal têm tabelas próprias,
com FK tipada e cascata; leituras não são gravadas com o programa. PWA 30/linguagem 7
protege programas com os novos recursos contra clientes desatualizados.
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

O teste `testes/smoke.cjs` requer Playwright e Chrome. Os testes históricos usam
a porta 18096 por padrão: neste branch, sempre defina
`BABORACE_TEST_URL=http://127.0.0.1:18116/baborace` e selecione **Original** antes
de executar as suítes antigas. `CHROME_PATH` permite escolher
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
BABORACE_TEST_URL=http://127.0.0.1:18116/baborace NODE_PATH="$PWD/runtime/browser/node_modules" node testes/zoom.cjs
```

`testes/camera.cjs` verifica as seis combinações dos modos, margens em cada
direção, oito janelas, quatro escalas, bordas e mapas menores que a área visível.
Inclui largura e altura cabendo separadamente e transições a um pixel do limite.
Aceita `BABORACE_TEST_PLAYER` e `BABORACE_TEST_URL`.

`testes/editor.cjs` verifica clique e setinha, inserção por S, alternância por
Espaço, edição numérica, atalhos com o labirinto em foco, programa crescendo sem
mover a câmera, repetições e botões. Cobre 1366×768 e 390×844, aceita as mesmas
variáveis de jogador/endereço e não utiliza carrinhos ocupados.

Para verificar toda a entrega em um banco descartável, com SMTP de captura:

```bash
NODE_PATH="$PWD/runtime/browser/node_modules" bash testes/administracao.sh
```

Para conferir especificamente instalação do catálogo, upgrade e seleção dos
labirintos: `bash testes/administracao.sh catalogo_inicial biblioteca selecao_labirinto`.
O teste usa volume vazio, aplica a DDL até 022, verifica os dois mapas prontos no
motor físico e abre treino/partida compartilhada. Também reconstrói os nomes
anteriores, reaplica a migração e confere IDs, programas, snapshots e ausência de
duplicatas. Nenhum teste exige dados ou envio de e-mails de produção.

Para Inteiro e a exigência de Repete: `node --test testes/inteiro-unit.cjs` e
`bash testes/administracao.sh inteiro`. Cobrem truncamento positivo/negativo,
referências, execução compartilhada/treino, persistência, atualização do DDL,
clientes antigos, biblioteca, telas de 320/390 pixels e treino offline.

Para Repita até: `node --test testes/repita-ate-unit.cjs` e
`bash testes/administracao.sh repita_ate`. Cobrem condição após o corpo, todos os
comparadores, laços aninhados, interrupção, espera pelo relógio, dois jogadores,
DDL limpa/upgrade, persistência, versões antigas, biblioteca, mobile e offline.

Para Incremente e Distância da parede:
`node --test testes/incremento-distancia-unit.cjs` e
`bash testes/administracao.sh incremento_distancia`. Cobrem compatibilidade dos
programas antigos, sinais na digitação/colagem/mobile, direções fixas e geometrias,
DDL limpa/upgrade, cascata, biblioteca, treino/servidor e execução offline.

O script cria um projeto exclusivo `baborace-admin-test-*` nas portas locais
18106/18107, executa os testes do motor, administração, câmera, editor, física
compartilhada, reconexão, biblioteca e administração de labirintos, e remove somente
esse ambiente. Não usa o banco nem o SMTP público.
`testes/fisica_compartilhada.cjs` exige esse ambiente e verifica duas telas,
transferência de movimento no impacto, interpolação, rejeição de posições enviadas
pelo cliente, troca de perfil, reconexão e retorno ao modo original. A suíte de
administração cobre banco vazio, atualização do DDL anterior e reexecução das
migrações sem perder dados. Os testes do motor também podem rodar isoladamente:

```bash
npm ci --prefix server --ignore-scripts --no-audit --no-fund
node --test testes/physics-unit.cjs testes/biblioteca-unit.cjs testes/partidas-unit.cjs
```

`testes/conectividade.cjs` simula queda explícita, tráfego silenciosamente perdido,
reconexão, modo solo, recusa/aceitação do retorno, alteração concorrente do modo e
carrinho ocupado em outra aba. Usa dez segundos reais e verifica que a programação
não é reenviada. Para executar apenas essa suíte no ambiente descartável:

```bash
NODE_PATH=/srv/baborace/runtime/browser/node_modules bash testes/administracao.sh conectividade
```

`testes/faixa_comandos.cjs` verifica todos os comandos com A/D, alternância por
Espaço e redimensionamento em seis tamanhos de janela, com barras de rolagem
visíveis. Confere que os blocos ficam afastados do contorno de foco e que a seta
inteira cabe acima da rolagem, preservando fonte de 20 px e faixa de 64 px.

`testes/biblioteca.cjs` cobre autosave normalizado, autorização dos rascunhos,
publicação imutável, leituras/publicações concorrentes, conflitos entre abas,
confirmações perdidas, cascatas, opiniões, eventos em duas telas, reservas e dez
segundos reais, retomada offline/PWA e layout desktop/celular.
`testes/labirintos-admin.cjs` cobre acesso administrativo/CSRF, clonagem, objetos,
eventos, validação física e preservação dos mapas/perfis publicados. Para executar
apenas essas suítes com o mesmo isolamento:

```bash
NODE_PATH=/srv/baborace/runtime/browser/node_modules bash testes/administracao.sh biblioteca labirintos-admin
```

`testes/audio.cjs` mede a saída do Web Audio, verifica ganho, volume zero/mute,
persistência das preferências, toque e disposição dos controles em cinco tamanhos
de tela. Pode ser executado pelo mesmo runner com o argumento `audio`.

`testes/pwa.cjs` reproduz a interface anterior ao volume com um worker novo em
espera, verifica a atualização explícita, preservação dos dados e de outra aba,
repetição após falha e recarga offline. Execute pelo runner com `pwa`; o teste
utiliza os assets do commit `275b6be` no histórico local do Git.

`testes/cores_comandos.cjs` verifica instalação/upgrade/persistência, acesso
administrativo, CSRF e conflitos de revisão, atualização pelo WebSocket, cores
aninhadas, contraste, foco, toque e recuperação offline. Execute pelo runner com
`cores_comandos`. Se executar junto de `administracao`, rode `administracao` primeiro,
pois essa suíte verifica o estado inicial dos tokens/e-mails do banco descartável.

## Histórico e retirada da publicação experimental

As entregas anteriores e suas instruções de reversão permanecem no histórico Git,
por exemplo em `entrega/faixa-comandos-20261212:HANDOFF.md`. O script
`revert-camera-admin.sh` pertence àquela sequência antiga; para esta experiência,
use o checkout anterior para retornar à entrega anterior ao lobby. O flag
**Original** só modifica o motor da interface clássica; não desinstala a biblioteca.
O procedimento completo está em [docs/BIBLIOTECA.md](docs/BIBLIOTECA.md#retorno).

Para retirar apenas a publicação experimental: `sudo a2disconf baborace-fisica`,
depois `sudo apache2ctl configtest && sudo systemctl reload apache2`. Isso não
retira `/baborace/`. Os dados persistem no volume Docker; não use
`docker compose down -v` se quiser preservá-los.
