-- Existing signed literals/publications keep their original AST and behavior.
-- An omitted sign means addition; only explicit subtraction needs a new row.
CREATE TABLE IF NOT EXISTS sinais_incremento_comando (
    versao_id BIGINT UNSIGNED NOT NULL,
    comando_chave INT UNSIGNED NOT NULL,
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'incrementar',
    sinal CHAR(1) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '+',
    PRIMARY KEY (versao_id,comando_chave),
    CONSTRAINT fk_sinal_incremento_comando FOREIGN KEY (versao_id,comando_chave,tipo_codigo)
        REFERENCES comandos_programa(versao_id,chave,tipo_codigo) ON DELETE CASCADE,
    CONSTRAINT ck_sinal_incremento_tipo CHECK (tipo_codigo='incrementar'),
    CONSTRAINT ck_sinal_incremento_valor CHECK (sinal IN ('+','-'))
) ENGINE=InnoDB;

INSERT IGNORE INTO tipos_comando (codigo,nome,composto) VALUES ('distancia_parede','Distância da parede',FALSE);
INSERT IGNORE INTO parametros_comando (tipo_codigo,nome) VALUES ('distancia_parede','destino');
CREATE TABLE IF NOT EXISTS distancias_parede_comando (
    versao_id BIGINT UNSIGNED NOT NULL,
    comando_chave INT UNSIGNED NOT NULL,
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'distancia_parede',
    direcao VARCHAR(8) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    PRIMARY KEY (versao_id,comando_chave),
    CONSTRAINT fk_distancia_parede_comando FOREIGN KEY (versao_id,comando_chave,tipo_codigo)
        REFERENCES comandos_programa(versao_id,chave,tipo_codigo) ON DELETE CASCADE,
    CONSTRAINT ck_distancia_parede_tipo CHECK (tipo_codigo='distancia_parede'),
    CONSTRAINT ck_distancia_parede_direcao CHECK (direcao IN ('direita','esquerda','acima','abaixo'))
) ENGINE=InnoDB;
