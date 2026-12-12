CREATE TABLE configuracoes_fisica (
    id TINYINT UNSIGNED PRIMARY KEY,
    modo ENUM('local', 'servidor') NOT NULL DEFAULT 'local',
    revisao BIGINT UNSIGNED NOT NULL DEFAULT 1,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CHECK (id = 1)
) ENGINE=InnoDB;
INSERT INTO configuracoes_fisica (id) VALUES (1);

CREATE TABLE perfis_fisicos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(80) NOT NULL UNIQUE,
    forma ENUM('retangulo', 'circulo', 'poligono') NOT NULL DEFAULT 'retangulo',
    largura DOUBLE NOT NULL DEFAULT 4,
    altura DOUBLE NOT NULL DEFAULT 1.5,
    massa DOUBLE NOT NULL DEFAULT 0.5,
    amortecimento DOUBLE NOT NULL DEFAULT 1.2,
    atrito DOUBLE NOT NULL DEFAULT 0.1,
    elasticidade DOUBLE NOT NULL DEFAULT 0.9,
    rotacao TINYINT UNSIGNED NOT NULL DEFAULT 0,
    vertices JSON NULL,
    CHECK (largura BETWEEN 0.2 AND 15 AND altura BETWEEN 0.2 AND 15),
    CHECK (massa BETWEEN 0.1 AND 50 AND amortecimento BETWEEN 0 AND 10),
    CHECK (atrito BETWEEN 0 AND 1 AND elasticidade BETWEEN 0 AND 1 AND rotacao IN (0, 1))
) ENGINE=InnoDB;
INSERT INTO perfis_fisicos (nome, forma, largura, altura, massa) VALUES
    ('Carrinho', 'retangulo', 4, 1.5, 0.5),
    ('Bola', 'circulo', 2, 2, 0.5),
    ('Caminhão', 'retangulo', 6, 2.2, 2);
ALTER TABLE moveis ADD COLUMN perfil_fisico_id INT UNSIGNED NULL,
    ADD CONSTRAINT fk_movel_perfil_fisico FOREIGN KEY (perfil_fisico_id) REFERENCES perfis_fisicos(id);
UPDATE moveis SET perfil_fisico_id = (SELECT id FROM perfis_fisicos WHERE nome = 'Carrinho');
