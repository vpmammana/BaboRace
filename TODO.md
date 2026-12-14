# To-do do BaboRace

## Transferir a execução entre janelas e o aplicativo instalado

- [ ] Implementar **Continuar nesta janela** para assumir um carrinho em uso
  por outra janela da mesma identidade anônima.

Registrado em 14/12/2026 a pedido do usuário. **Pendente; implementação futura.**

Começar pelas partidas compartilhadas, em que programa e física já executam no
servidor. A transferência deve conservar o andamento do programa e do carrinho,
sem reiniciar a execução nem interromper o movimento.

Critérios para a implementação:

- Identificar a ocupação própria com **Você está usando este carrinho em outra
  janela**, oferecendo a ação explícita de transferência.
- Permitir a transferência somente entre sessões da mesma identidade.
- Entregar à janela de destino o programa que realmente está em execução, o
  comando atual, os valores das variáveis e o estado do carrinho.
- Preservar os rascunhos de ambas as janelas, inclusive quando diferem do programa
  em execução.
- Transferir o controle de forma atômica, avisar a janela anterior e impedir que
  comandos ou reconexões atrasadas dela retomem o controle ou parem o carrinho.
- Validar transferência entre aba e PWA, disputas simultâneas, falha de conexão
  durante a transferência e saída da janela anterior depois da transferência.

Transferência de treino/solo/offline fica para uma etapa posterior a avaliar:
exige transportar o estado da execução e da física que estão no navegador.

Contexto: o relato de carrinho ocupado foi esclarecido pelo usuário — havia
outra página aberta; sair dela liberou o carro. A investigação foi encerrada
sem alterar o jogo. Este item registra a melhoria de transferência discutida.
