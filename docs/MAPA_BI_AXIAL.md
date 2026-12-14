# Mapa bi-axial

Arquivo: [`html/mapa_bi_axial.json`](../html/mapa_bi_axial.json).

![Prévia com largada, chegada e percurso sugerido](mapa_bi_axial.svg)

O mapa usa o formato nativo `pontos`, com as quatro coordenadas percentuais de
cada parede. A escala é de 0 a 100; X cresce para a direita e Y para cima, como
os comandos e a prévia administrativa. O JSON contém somente geometria.

## Desenho e capacidade

- Simetria exata nos eixos X = 50 e Y = 50. Cada quadrante tem quatro quadras
  quadradas de 6 × 6, com o mesmo desenho espelhado.
- Ruas e passagens têm largura livre de 12 unidades. Com o perfil atual de
  carrinho de 4 × 1,5, duas faixas com centros separados por 5 unidades deixam
  espaço para ultrapassagem. Capacidade planejada: oito participantes, em
  conjunto; não oito carros lado a lado.
- Quatro passagens ligam os quadrantes, nos centros (25, 50), (50, 25),
  (75, 50) e (50, 75). Todas as ruas pertencem à mesma região conectada.
- Largada sugerida no quadrante superior esquerdo (Q1); chegada no superior
  direito (Q2). O percurso ilustrado visita Q1 → Q3 → Q4 → Q2. Existem outras
  rotas; atravessar os quatro quadrantes é um desafio sugerido, não uma regra
  automaticamente imposta pelas paredes.

## Inserção pela administração

Em **Labirintos e objetos → Novo labirinto a partir de arquivo**, informe um nome,
selecione **mapa_bi_axial.json** e clique em **Criar rascunho de labirinto**.
O arquivo fica no mesmo diretório `html/` dos outros mapas. A listagem aceita
nomes `mapa_*.json`, mantendo a validação de geometria e os arquivos anteriores.

Para marcar o final da corrida, coloque um objeto **Chegada** em **X = 93, Y = 93**,
com largura **10**, altura **3**, proporção personalizada e rotação **0**.
Configure o evento de conclusão conforme a atividade. Depois confira a prévia
e publique o labirinto para ele aparecer na escolha de partidas.

O arquivo não cria carrinhos, objetos, eventos ou uma partida. O cadastro atual
tem seis carrinhos; criar este mapa não aumenta esse número. Oito posições de
largada foram verificadas no motor físico, para quando houver oito cadastrados:

| Fila | Y | X do carro à esquerda | X do carro à direita |
| --- | --- | --- | --- |
| 1 | 93 | 5 | 10 |
| 2 | 90 | 5 | 10 |
| 3 | 87 | 5 | 10 |
| 4 | 84 | 5 | 10 |

Essas posições são recomendações; a importação atual usa as posições cadastradas
dos carrinhos. Os seis pontos de partida atuais também ficam na via esquerda.

## Ideias para Repete e Se

Os cruzamentos de cada quadrante estão separados por **18 unidades**. Os centros
das ruas são X = 7, 25, 43 na metade esquerda, e X = 57, 75, 93 na direita;
Y usa os mesmos valores. As travessias entre metades medem 14 unidades entre
os centros das ruas vizinhas ao divisor.

Uma sequência de dois deslocamentos pode ser colocada em **Repete 2 vezes**
para fazer a escada de cada quadrante. **Se** pode consultar posição X/Y ou uma
variável de etapa para escolher o próximo trecho, inverter a direção e decidir
quando seguir para outro quadrante. **Se tocar Chegada** pode mostrar uma mensagem
e terminar o programa. As distâncias são coordenadas do mapa; força e tempo
precisam ser ajustados pelo programa, considerando a física do carrinho.

## Validação

27 paredes válidas, sem sobreposição, espelhadas nos dois eixos. Conectividade
verificada considerando o tamanho real do carrinho, e não apenas um ponto.
O motor físico acomodou os oito carros da grade sem deslocamento automático.
As duas faixas do percurso foram conferidas em 1802 posições, incluindo os
portais entre quadrantes. Essas verificações garantem espaço geométrico;
colisões continuam fazendo parte da corrida.
