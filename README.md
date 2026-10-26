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

## Ambiente de teste neste servidor

O [handoff da sessão](HANDOFF.md) registra as correções, a infraestrutura em uso,
os resultados dos testes e as limitações conhecidas para continuar o trabalho.

O ambiente usa Docker Compose, PHP/Apache, MariaDB e um serviço WebSocket.
O banco fica em um volume exclusivo, inicializado com os seis carrinhos do projeto.
As credenciais locais são geradas em `.env`, fora do Git.

```bash
cd /srv/baborace
bash deploy/prepare.sh
```

O aplicativo fica em `http://127.0.0.1:18096/baborace/`. Para publicar no Apache
existente em `https://host.simserv.com.br/baborace/`:

```bash
sudo bash /srv/baborace/deploy/publish-apache.sh
```

O script instala apenas a rota `/baborace/`, valida a configuração e recarrega o
Apache. A conexão WebSocket usa o mesmo domínio e HTTPS. O banco não expõe uma
porta no servidor; os arquivos administrativos antigos não são publicados.

Para testar, escolha um carrinho, clique em um comando no topo, edite seu valor
na área de programação e pressione Enter. Para testar com duas pessoas, escolha
carrinhos diferentes. Os comandos de teclado existentes usam A/D para selecionar
comandos, S para inserir, setas para navegar e Enter para executar.
O tabuleiro possui uma área própria de rolagem, separada do editor. Em janelas
estreitas, o editor aparece abaixo do jogo. As barras de rolagem permitem acessar
todas as bordas do mapa; o acompanhamento automático respeita os limites dessa
área. O comando condicional `se` ainda não está implementado nesta versão.

```bash
docker compose ps
docker compose logs --tail 50 web websocket
docker compose stop
docker compose start
```

O teste `testes/smoke.cjs` requer Playwright e Chrome; usa o endereço local por
padrão, ou `BABORACE_TEST_URL` para outro endereço. `CHROME_PATH` permite escolher
outro executável. Não execute esse teste durante uma sessão de jogo: ele utiliza
os carrinhos `victor` e `victoria`.
`BABORACE_TEST_PLAYERS=apelido1,apelido2` permite escolher outros carrinhos livres.
O teste recusa iniciar quando algum desses carrinhos está ocupado.

`testes/enquadramento.cjs` verifica oito tamanhos de janela, as bordas do mapa,
rolagem, colisão, comandos e edição por teclado. `testes/carregamento.cjs` verifica
imagens lentas, falhas de download e recuperação. Ambos aceitam
`BABORACE_TEST_PLAYER` (padrão: `babolina4`) e `BABORACE_TEST_URL`.

Para retirar apenas a publicação: `sudo a2disconf baborace`, depois
`sudo apache2ctl configtest && sudo systemctl reload apache2`. Os dados persistem
no volume Docker; não use `docker compose down -v` se quiser preservá-los.

