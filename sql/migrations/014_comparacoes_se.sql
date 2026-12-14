CREATE TABLE IF NOT EXISTS operadores_comparacao (
    simbolo CHAR(1) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    nome VARCHAR(24) NOT NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO operadores_comparacao (simbolo,nome) VALUES ('=','igual a'),('>','maior que'),('<','menor que');

CREATE TABLE IF NOT EXISTS comparacoes_comando (
    versao_id BIGINT UNSIGNED NOT NULL,
    comando_chave INT UNSIGNED NOT NULL,
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'se',
    operador CHAR(1) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '=',
    PRIMARY KEY (versao_id,comando_chave),
    CONSTRAINT fk_comparacao_comando FOREIGN KEY (versao_id,comando_chave,tipo_codigo)
        REFERENCES comandos_programa(versao_id,chave,tipo_codigo) ON DELETE CASCADE,
    CONSTRAINT fk_comparacao_operador FOREIGN KEY (operador) REFERENCES operadores_comparacao(simbolo),
    CONSTRAINT ck_comparacao_tipo CHECK (tipo_codigo='se')
) ENGINE=InnoDB;
-- Historical Se commands used equality, including immutable publications.
INSERT IGNORE INTO comparacoes_comando (versao_id,comando_chave,operador)
    SELECT versao_id,chave,'=' FROM comandos_programa WHERE tipo_codigo='se';
