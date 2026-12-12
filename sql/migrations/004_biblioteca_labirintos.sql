-- Additive schema. No existing program/game/admin data is dropped or rewritten.
CREATE TABLE visitantes (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE labirintos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    arquivo VARCHAR(100) NOT NULL,
    sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    publicado BOOLEAN NOT NULL DEFAULT FALSE,
    origem_id INT UNSIGNED NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (origem_id) REFERENCES labirintos(id)
) ENGINE=InnoDB;

CREATE TABLE paredes_labirinto (
    labirinto_id INT UNSIGNED NOT NULL,
    ordem INT UNSIGNED NOT NULL,
    esquerda DOUBLE NOT NULL,
    topo DOUBLE NOT NULL,
    direita DOUBLE NOT NULL,
    baixo DOUBLE NOT NULL,
    PRIMARY KEY (labirinto_id,ordem),
    FOREIGN KEY (labirinto_id) REFERENCES labirintos(id) ON DELETE CASCADE,
    CHECK (direita>esquerda AND baixo>topo)
) ENGINE=InnoDB;

CREATE TABLE carrinhos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    movel_id INT NOT NULL UNIQUE,
    FOREIGN KEY (movel_id) REFERENCES moveis(id_chave_movel)
) ENGINE=InnoDB;
INSERT INTO carrinhos (movel_id) SELECT id_chave_movel FROM moveis ORDER BY id_chave_movel;

CREATE TABLE objetos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(80) NOT NULL,
    perfil_fisico_id INT UNSIGNED NOT NULL,
    corpo ENUM('dinamico','estatico') NOT NULL DEFAULT 'dinamico',
    comportamento ENUM('solido','coleta','gatilho','porta','objetivo') NOT NULL DEFAULT 'solido',
    imagem VARCHAR(200) NULL,
    deformacao DOUBLE NOT NULL DEFAULT 0.12 CHECK (deformacao BETWEEN 0 AND 0.3),
    FOREIGN KEY (perfil_fisico_id) REFERENCES perfis_fisicos(id)
) ENGINE=InnoDB;
-- Published mazes own frozen definitions. Editing a global model affects future publications.
CREATE TABLE perfis_labirinto (
    labirinto_id INT UNSIGNED NOT NULL,
    perfil_origem_id INT UNSIGNED NOT NULL,
    nome VARCHAR(80) NOT NULL,
    forma ENUM('retangulo','circulo','poligono') NOT NULL,
    largura DOUBLE NOT NULL, altura DOUBLE NOT NULL, massa DOUBLE NOT NULL,
    amortecimento DOUBLE NOT NULL, atrito DOUBLE NOT NULL, elasticidade DOUBLE NOT NULL,
    rotacao TINYINT UNSIGNED NOT NULL, vertices JSON NULL,
    PRIMARY KEY (labirinto_id,perfil_origem_id),
    FOREIGN KEY (labirinto_id) REFERENCES labirintos(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE carrinhos_labirinto (
    labirinto_id INT UNSIGNED NOT NULL,
    carrinho_id INT UNSIGNED NOT NULL,
    perfil_origem_id INT UNSIGNED NOT NULL,
    nome VARCHAR(100) NOT NULL, imagem VARCHAR(200) NULL,
    x DOUBLE NOT NULL, y DOUBLE NOT NULL,
    PRIMARY KEY (labirinto_id,carrinho_id),
    FOREIGN KEY (labirinto_id,perfil_origem_id) REFERENCES perfis_labirinto(labirinto_id,perfil_origem_id) ON DELETE CASCADE,
    FOREIGN KEY (carrinho_id) REFERENCES carrinhos(id)
) ENGINE=InnoDB;
CREATE TABLE modelos_objetos_labirinto (
    labirinto_id INT UNSIGNED NOT NULL,
    objeto_id INT UNSIGNED NOT NULL,
    perfil_origem_id INT UNSIGNED NOT NULL,
    nome VARCHAR(80) NOT NULL,
    corpo ENUM('dinamico','estatico') NOT NULL,
    comportamento ENUM('solido','coleta','gatilho','porta','objetivo') NOT NULL,
    imagem VARCHAR(200) NULL, deformacao DOUBLE NOT NULL,
    PRIMARY KEY (labirinto_id,objeto_id),
    FOREIGN KEY (labirinto_id,perfil_origem_id) REFERENCES perfis_labirinto(labirinto_id,perfil_origem_id) ON DELETE CASCADE,
    FOREIGN KEY (objeto_id) REFERENCES objetos(id)
) ENGINE=InnoDB;
CREATE TABLE labirinto_objetos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    labirinto_id INT UNSIGNED NOT NULL,
    objeto_id INT UNSIGNED NOT NULL,
    x DOUBLE NOT NULL CHECK (x BETWEEN 0 AND 100),
    y DOUBLE NOT NULL CHECK (y BETWEEN 0 AND 100),
    angulo DOUBLE NOT NULL DEFAULT 0,
    UNIQUE (labirinto_id,id),
    FOREIGN KEY (labirinto_id) REFERENCES labirintos(id) ON DELETE CASCADE,
    FOREIGN KEY (objeto_id) REFERENCES objetos(id)
) ENGINE=InnoDB;
CREATE TABLE tipos_evento (
    codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    nome VARCHAR(80) NOT NULL
) ENGINE=InnoDB;
INSERT INTO tipos_evento VALUES ('abrir','Abrir objeto ou porta'),('concluir','Concluir objetivo');
CREATE TABLE eventos_labirinto (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    labirinto_id INT UNSIGNED NOT NULL,
    origem_objeto_id INT UNSIGNED NOT NULL,
    destino_objeto_id INT UNSIGNED NULL,
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    FOREIGN KEY (labirinto_id,origem_objeto_id) REFERENCES labirinto_objetos(labirinto_id,id) ON DELETE CASCADE,
    FOREIGN KEY (labirinto_id,destino_objeto_id) REFERENCES labirinto_objetos(labirinto_id,id),
    FOREIGN KEY (tipo_codigo) REFERENCES tipos_evento(codigo),
    CHECK ((tipo_codigo='abrir' AND destino_objeto_id IS NOT NULL) OR tipo_codigo='concluir')
) ENGINE=InnoDB;

CREATE TABLE programas (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    labirinto_id INT UNSIGNED NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (labirinto_id) REFERENCES labirintos(id)
) ENGINE=InnoDB;
CREATE TABLE versoes_programa (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    programa_id BIGINT UNSIGNED NOT NULL,
    autor_visitante_id BIGINT UNSIGNED NOT NULL,
    titulo VARCHAR(100) NOT NULL DEFAULT 'Meu programa',
    estado ENUM('rascunho','publicado') NOT NULL DEFAULT 'rascunho',
    numero INT UNSIGNED NULL,
    origem_id BIGINT UNSIGNED NULL,
    revisao INT UNSIGNED NOT NULL DEFAULT 1,
    ultima_operacao CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
    criada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    publicada_em DATETIME NULL,
    UNIQUE (programa_id,numero),
    FOREIGN KEY (programa_id) REFERENCES programas(id) ON DELETE CASCADE,
    FOREIGN KEY (autor_visitante_id) REFERENCES visitantes(id),
    FOREIGN KEY (origem_id) REFERENCES versoes_programa(id),
    CHECK ((estado='rascunho' AND numero IS NULL AND publicada_em IS NULL) OR (estado='publicado' AND numero IS NOT NULL AND publicada_em IS NOT NULL))
) ENGINE=InnoDB;
CREATE TABLE tipos_comando (
    codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    nome VARCHAR(80) NOT NULL,
    composto BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE=InnoDB;
INSERT INTO tipos_comando VALUES ('principal','Programação',1),('Fx','Força X',0),('Fy','Força Y',0),
 ('va_para_x','Vá para X',0),('va_para_y','Vá para Y',0),('freio','Freio',0),('delay','Espera',0),
 ('repeticao','Repete',1),('loop','Loop',1),('definir','Defina',0),('incrementar','Incremente',0);
CREATE TABLE parametros_comando (
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    nome VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    PRIMARY KEY (tipo_codigo,nome),
    FOREIGN KEY (tipo_codigo) REFERENCES tipos_comando(codigo)
) ENGINE=InnoDB;
INSERT INTO parametros_comando SELECT codigo,'valor' FROM tipos_comando WHERE codigo NOT IN ('loop','principal');
INSERT INTO parametros_comando VALUES ('definir','destino'),('incrementar','destino');
CREATE TABLE variaveis_programa (
    versao_id BIGINT UNSIGNED NOT NULL,
    chave VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    nome VARCHAR(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
    PRIMARY KEY (versao_id,chave),
    UNIQUE (versao_id,nome),
    FOREIGN KEY (versao_id) REFERENCES versoes_programa(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE comandos_programa (
    versao_id BIGINT UNSIGNED NOT NULL,
    chave INT UNSIGNED NOT NULL,
    pai_chave INT UNSIGNED NULL,
    ordem SMALLINT UNSIGNED NOT NULL,
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    PRIMARY KEY (versao_id,chave),
    UNIQUE (versao_id,pai_chave,ordem),
    UNIQUE (versao_id,chave,tipo_codigo),
    FOREIGN KEY (versao_id) REFERENCES versoes_programa(id) ON DELETE CASCADE,
    FOREIGN KEY (versao_id,pai_chave) REFERENCES comandos_programa(versao_id,chave) ON DELETE CASCADE,
    FOREIGN KEY (tipo_codigo) REFERENCES tipos_comando(codigo),
    CHECK ((chave=0 AND pai_chave IS NULL AND tipo_codigo='principal') OR (chave>0 AND pai_chave IS NOT NULL AND tipo_codigo<>'principal'))
) ENGINE=InnoDB;
CREATE TABLE argumentos_comando (
    versao_id BIGINT UNSIGNED NOT NULL,
    comando_chave INT UNSIGNED NOT NULL,
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    parametro VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    literal DOUBLE NULL,
    variavel_chave VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
    PRIMARY KEY (versao_id,comando_chave,parametro),
    FOREIGN KEY (versao_id,comando_chave,tipo_codigo) REFERENCES comandos_programa(versao_id,chave,tipo_codigo) ON DELETE CASCADE,
    FOREIGN KEY (tipo_codigo,parametro) REFERENCES parametros_comando(tipo_codigo,nome),
    FOREIGN KEY (versao_id,variavel_chave) REFERENCES variaveis_programa(versao_id,chave),
    CHECK ((literal IS NOT NULL AND variavel_chave IS NULL AND parametro='valor') OR (literal IS NULL AND variavel_chave IS NOT NULL))
) ENGINE=InnoDB;
CREATE TABLE rascunhos_atuais (
    visitante_id BIGINT UNSIGNED NOT NULL,
    labirinto_id INT UNSIGNED NOT NULL,
    versao_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (visitante_id,labirinto_id),
    FOREIGN KEY (visitante_id) REFERENCES visitantes(id),
    FOREIGN KEY (labirinto_id) REFERENCES labirintos(id),
    FOREIGN KEY (versao_id) REFERENCES versoes_programa(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE operacoes_biblioteca (
    visitante_id BIGINT UNSIGNED NOT NULL,
    chave CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    acao VARCHAR(24) NOT NULL,
    versao_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (visitante_id,chave),
    FOREIGN KEY (visitante_id) REFERENCES visitantes(id),
    FOREIGN KEY (versao_id) REFERENCES versoes_programa(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE tipos_opiniao (
    id TINYINT UNSIGNED PRIMARY KEY,
    codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    nome VARCHAR(40) NOT NULL
) ENGINE=InnoDB;
INSERT INTO tipos_opiniao VALUES (1,'funciona','Funciona'),(2,'nao_funciona','Não funciona'),(3,'funciona_em_parte','Funciona em parte');
CREATE TABLE opinioes_programa (
    versao_id BIGINT UNSIGNED NOT NULL,
    visitante_id BIGINT UNSIGNED NOT NULL,
    tipo_id TINYINT UNSIGNED NOT NULL,
    criada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (versao_id,visitante_id),
    FOREIGN KEY (versao_id) REFERENCES versoes_programa(id),
    FOREIGN KEY (visitante_id) REFERENCES visitantes(id),
    FOREIGN KEY (tipo_id) REFERENCES tipos_opiniao(id)
) ENGINE=InnoDB;

CREATE TABLE instancias_labirinto (
    id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    labirinto_id INT UNSIGNED NOT NULL,
    criada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    encerrada_em DATETIME NULL,
    FOREIGN KEY (labirinto_id) REFERENCES labirintos(id)
) ENGINE=InnoDB;
CREATE TABLE ocupacoes_instancia (
    instancia_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    carrinho_id INT UNSIGNED NOT NULL,
    visitante_id BIGINT UNSIGNED NOT NULL,
    sessao CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    reserva_ate DATETIME(3) NULL,
    PRIMARY KEY (instancia_id,carrinho_id),
    UNIQUE (instancia_id,visitante_id),
    FOREIGN KEY (instancia_id) REFERENCES instancias_labirinto(id) ON DELETE CASCADE,
    FOREIGN KEY (carrinho_id) REFERENCES carrinhos(id),
    FOREIGN KEY (visitante_id) REFERENCES visitantes(id)
) ENGINE=InnoDB;
CREATE TABLE configuracoes_partidas (
    id TINYINT UNSIGNED PRIMARY KEY CHECK (id=1),
    inatividade_segundos INT UNSIGNED NOT NULL DEFAULT 900 CHECK (inatividade_segundos BETWEEN 60 AND 86400)
) ENGINE=InnoDB;
INSERT INTO configuracoes_partidas VALUES (1,900);

-- Initial immutable map catalog (files are content checked when loaded).
INSERT INTO labirintos (nome,arquivo,sha256,publicado) VALUES ('Labirinto gigante','mapa_gigante_percentual.json','cce0a9dbdb33369de1ad0ec9f125f740ebc0e895c11116e591e8ff805110f2fa',1);
INSERT INTO labirintos (nome,arquivo,sha256,publicado) VALUES ('Labirinto Aristeu','mapa_aristeu_percentual.json','755a9d6b66857a395102c137d3cd4c5c75fb3d68003a4a467f83374c51c6cb94',1);
INSERT INTO labirintos (nome,arquivo,sha256,publicado) VALUES ('Oficina: caixas, chave e porta','mapa_oficina_percentual.json','8bb64a518de2c29e49f78e10443efe427c801612c94545666acc8f7d5ca3e9c0',1);

INSERT INTO perfis_fisicos (nome,forma,largura,altura,massa,amortecimento,atrito,elasticidade,rotacao) VALUES
 ('Oficina: caixa','retangulo',3,3,2,1.2,0.5,0.15,1),
 ('Oficina: chave','circulo',2,2,0.1,0,0,0,0),
 ('Oficina: porta','retangulo',1,10,10,0,0.5,0.1,0),
 ('Oficina: objetivo','circulo',5,5,0.1,0,0,0,0);
INSERT INTO objetos (nome,perfil_fisico_id,corpo,comportamento,deformacao) VALUES
 ('Caixa',(SELECT id FROM perfis_fisicos WHERE nome='Oficina: caixa'),'dinamico','solido',0.1),
 ('Chave',(SELECT id FROM perfis_fisicos WHERE nome='Oficina: chave'),'estatico','coleta',0),
 ('Porta',(SELECT id FROM perfis_fisicos WHERE nome='Oficina: porta'),'estatico','porta',0),
 ('Chegada',(SELECT id FROM perfis_fisicos WHERE nome='Oficina: objetivo'),'estatico','objetivo',0);
INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y) VALUES
 (3,1,25,88),(3,1,35,75),(3,2,50,80),(3,3,65.5,80),(3,4,85,80);
INSERT INTO eventos_labirinto (labirinto_id,origem_objeto_id,destino_objeto_id,tipo_codigo) VALUES (3,3,4,'abrir');

-- Geometry snapshots remain available even if an authoring file changes.
INSERT INTO paredes_labirinto (labirinto_id,ordem,esquerda,topo,direita,baixo) VALUES
(1,0,0,0,100,5),
(1,1,0,5,5,15),
(1,2,95,5,100,30),
(1,3,0,15,75,20),
(1,4,0,20,5,45),
(1,5,25,30,100,35),
(1,6,95,35,100,60),
(1,7,0,45,75,50),
(1,8,0,50,5,75),
(1,9,25,60,100,65),
(1,10,95,65,100,95),
(1,11,0,75,75,80),
(1,12,0,80,5,95),
(1,13,0,95,100,100),
(2,0,0,0,100,0.6666666666666667),
(2,1,0,0.6666666666666667,0.6,4.6),
(2,2,99.4,0.6666666666666667,100,57.233333333333334),
(2,3,0,4.6,22.03333333333333,5.266666666666667),
(2,4,35.13333333333333,4.6,89.3,5.266666666666667),
(2,5,0,5.266666666666667,0.6,36.199999999999996),
(2,6,9.533333333333333,5.266666666666667,10.133333333333333,23.033333333333335),
(2,7,21.433333333333334,5.266666666666667,22.03333333333333,15.8),
(2,8,53.56666666666666,5.266666666666667,54.166666666666664,9.866666666666667),
(2,9,88.7,5.266666666666667,89.3,9.866666666666667),
(2,10,35.13333333333333,9.866666666666667,54.166666666666664,10.533333333333333),
(2,11,81.53333333333333,13.8,82.13333333333334,26.966666666666665),
(2,12,21.433333333333334,15.8,54.166666666666664,16.466666666666665),
(2,13,21.433333333333334,16.433333333333334,22.03333333333333,20.4),
(2,14,53.56666666666666,16.433333333333334,54.166666666666664,25.666666666666664),
(2,15,21.433333333333334,25.666666666666664,54.166666666666664,26.333333333333332),
(2,16,0,36.199999999999996,22.633333333333333,36.86666666666667),
(2,17,35.699999999999996,36.199999999999996,82.73333333333333,36.86666666666667),
(2,18,0,36.833333333333336,0.6,70.39999999999999),
(2,19,22.03333333333333,36.833333333333336,22.633333333333333,47.36666666666667),
(2,20,82.13333333333334,36.833333333333336,82.73333333333333,57.233333333333334),
(2,21,22.03333333333333,47.36666666666667,54.766666666666666,48.03333333333333),
(2,22,54.166666666666664,48.03333333333333,54.766666666666666,57.233333333333334),
(2,23,22.03333333333333,57.233333333333334,54.766666666666666,57.9),
(2,24,82.13333333333334,57.233333333333334,100,57.9),
(2,25,99.4,57.9,100,99.36666666666667),
(2,26,0,70.39999999999999,23.233333333333334,71.06666666666666),
(2,27,36.3,70.39999999999999,83.33333333333334,71.06666666666666),
(2,28,0,71.06666666666666,0.6,99.36666666666667),
(2,29,22.633333333333333,71.06666666666666,23.233333333333334,81.6),
(2,30,54.766666666666666,71.06666666666666,55.36666666666667,81.6),
(2,31,82.73333333333333,71.06666666666666,83.33333333333334,92.10000000000001),
(2,32,22.633333333333333,81.56666666666666,55.36666666666667,82.23333333333333),
(2,33,54.766666666666666,82.23333333333333,55.36666666666667,91.46666666666667),
(2,34,22.633333333333333,91.43333333333334,55.36666666666667,92.10000000000001),
(2,35,0,99.33333333333333,100,100),
(3,0,65,0,66,75),
(3,1,65,85,66,100),
(3,2,30,35,52,36),
(3,3,30,35,31,60);

INSERT INTO perfis_labirinto (labirinto_id,perfil_origem_id,nome,forma,largura,altura,massa,amortecimento,atrito,elasticidade,rotacao,vertices)
 SELECT l.id,p.id,p.nome,p.forma,p.largura,p.altura,p.massa,p.amortecimento,p.atrito,p.elasticidade,p.rotacao,p.vertices FROM labirintos l CROSS JOIN perfis_fisicos p;
INSERT INTO carrinhos_labirinto (labirinto_id,carrinho_id,perfil_origem_id,nome,imagem,x,y)
 SELECT l.id,c.id,m.perfil_fisico_id,m.nome_movel,
 (SELECT f.photo_filename_fantasia FROM moveis_fantasias mf JOIN fantasias f ON f.id_chave_fantasia=mf.id_fantasia WHERE mf.id_movel=m.id_chave_movel ORDER BY mf.ordem LIMIT 1),
 m.x_inicial,m.y_inicial FROM labirintos l CROSS JOIN carrinhos c JOIN moveis m ON m.id_chave_movel=c.movel_id;
INSERT INTO modelos_objetos_labirinto (labirinto_id,objeto_id,perfil_origem_id,nome,corpo,comportamento,imagem,deformacao)
 SELECT DISTINCT lo.labirinto_id,o.id,o.perfil_fisico_id,o.nome,o.corpo,o.comportamento,o.imagem,o.deformacao FROM labirinto_objetos lo JOIN objetos o ON o.id=lo.objeto_id;
