# Mapa bi-axial

Arquivo: [`html/mapa_bi_axial.json`](../html/mapa_bi_axial.json).

![Largadas, chegada e percurso pelos quatro quadrantes](mapa_bi_axial.svg)

Revisão de 14/12/2026: substitui as quadras isoladas por ruas em zigue-zague,
fecha a ligação superior entre quadrantes e define largadas e chegada no JSON.
A escala é de 0 a 100; X cresce para a direita e Y para cima.

## Percurso e equilíbrio

- Os quatro quadrantes repetem o mesmo desenho de duas paredes alternadas,
  espelhado em X e Y. A **ligação entre quadrantes** deixa de ter simetria vertical:
  fechar a passagem superior é necessário para obrigar o percurso
  **superior esquerdo → inferior esquerdo → inferior direito → superior direito**.
- As três passagens ficam em **(25, 50), (50, 9,5) e (75, 50)**. Bloquear qualquer
  uma delas impede chegar ao final. Não há atalho entre os quadrantes superiores.
- Vias e portais têm pelo menos **12 unidades de largura**, com duas faixas
  verificadas para o perfil atual de **4 × 1,5**. A proposta são oito participantes
  com ultrapassagens; não oito carros lado a lado em todas as ruas.
- Largadas escalonadas, com todos voltados para a direita e pelo menos **15,5
  unidades até a primeira curva de referência**. Nenhum carrinho começa diante
  de uma quadra próxima ou precisa ser reposicionado pelo motor físico.
- Chegada quadriculada em **X = 57, Y = 94**, largura **12**, altura **2**, rotação
  **0**. É um objetivo estático sem bloqueio físico, com evento **Concluir objetivo**.

| Posição de largada | X | Y | Curvas no percurso de referência |
| --- | --- | --- | --- |
| 1 | 13,5 | 83,5 | 19 |
| 2 | 15,5 | 85,5 | 19 |
| 3 | 17,5 | 87,5 | 19 |
| 4 | 19,5 | 89,5 | 19 |
| 5 | 21,5 | 91,5 | 19 |
| 6 | 23,5 | 93,5 | 19 |
| 7 | 25,5 | 95,5 | 19 |
| 8 | 27,5 | 97,5 | 19 |

Como **Y − X = 70** em todas as largadas, a primeira reta horizontal compensa a
distância vertical adicional. O percurso ilustrado mede **416,5 unidades até
X57/Y92,5, já em contato com a chegada**, igualmente para todos. A busca em uma grade
de 0,5 unidade, considerando o tamanho do carro e movimentos horizontais/verticais,
encontrou o mesmo mínimo: **354 unidades e 19 curvas**, para todas as oito posições.

Permitindo diagonais e contornando as paredes com uma folga de 0,05 unidade,
os menores trajetos medem de **266,66 a 273,65 unidades**: diferença máxima de
**2,63%**. Esses cálculos medem equilíbrio geométrico; não são uma previsão de
probabilidade de vitória. Programa, velocidade e colisões continuam afetando a corrida.

## Importação e persistência

A partir da DDL **019**, instalações novas já trazem **Biaxial Isonômico
(pronto para jogar)** publicado, incluindo oito largadas, os seis carrinhos do
catálogo e a chegada com seu evento. A importação abaixo serve para criar outra
versão editável. Na instalação atual, o publicado tem ID 6; o rascunho Biaxial,
ID 5, permanece separado. IDs podem ser diferentes em outras instalações.

Em **Administração → Labirintos e objetos → Novo labirinto a partir de arquivo**,
informe o nome, selecione **mapa_bi_axial.json** e crie o rascunho. A prévia já mostra
os carrinhos nas novas posições e a chegada colocada. Confira e use **Publicar
labirinto** para disponibilizá-lo na escolha de partidas.

O formato mantém `pontos` e aceita dois campos opcionais:

```json
{
  "pontos": [],
  "largadas": [{"x": 13.5, "y": 83.5}],
  "chegada": {"x": 57, "y": 94, "largura": 12, "altura": 2, "angulo": 0}
}
```

Esse trecho apenas ilustra os campos; o arquivo completo contém **18 paredes e
oito largadas**. A importação é transacional: paredes, largadas, chegada e evento
são gravados juntos, ou nada é gravado em caso de erro.

A DDL **018** cria `largadas_labirinto`, com posições ordenadas por labirinto e
deleção em cascata. Os carrinhos usam essas posições pela ordem crescente de seu
ID; modelos excedentes não entram no mapa. Há **seis carrinhos cadastrados** na
instalação atual, portanto são usadas as seis primeiras posições. As posições 7–8
ficam disponíveis para futuros cadastros, em rascunhos ou novas publicações.

Prévia e publicação usam as mesmas posições. Ao publicar, `carrinhos_labirinto`
preserva suas coordenadas junto dos perfis; treino e servidor compartilhado leem
essa mesma versão. **Criar uma cópia** preserva largadas, chegada e evento.
Mapas sem `largadas` mantêm o comportamento anterior. As coordenadas globais dos
carrinhos e os labirintos já publicados não são alterados.

Trocar o arquivo não reimporta automaticamente versões salvas no banco. Nesta
correção, o rascunho existente **Biaxial (ID 5)** foi atualizado explicitamente
após conferir que continuava sem publicação nem objetos adicionados pelo usuário.
O nome foi preservado e ele continua rascunho, aguardando publicação pelo painel.
Labirintos publicados exigem uma nova versão, com biblioteca própria.

## Repete e Se

As ruas alternadas permitem repetir o padrão de atravessar a largura, descer ou
subir e inverter a direção. **Se** pode consultar posição X/Y ou uma variável de
etapa para inverter o sentido e escolher a passagem para o próximo quadrante.
**Se tocar Chegada** permite mostrar uma mensagem e interromper o programa.
O desenho não impõe um programa: força, tempo e frenagem continuam sendo parte
do desafio de programação.

## Verificação

`node --test testes/mapa-bi-axial-unit.cjs` confere simetria interna, ausência de
paredes sobrepostas, obrigatoriedade das três passagens, oito largadas sem
realocação, lançamento simultâneo sem impacto imediato, trajetos/curvas,
diagonais, duas faixas livres e detecção da chegada.

`bash testes/administracao.sh mapa_bi_axial labirintos-admin` usa banco e SMTP
descartáveis para verificar instalação/upgrade/reexecução da DDL, importação,
validação e rollback, prévia desktop/mobile, cópia/cascata, publicação imutável,
treino do Fusca e posições no servidor compartilhado, preservando os mapas anteriores.
