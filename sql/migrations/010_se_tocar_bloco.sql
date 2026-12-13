-- Additive command catalog and normalized contact targets. No old program changes.
INSERT IGNORE INTO tipos_comando (codigo,nome,composto) VALUES
    ('bloco','Bloco',1),('se_tocar','Se tocar',1);

CREATE TABLE IF NOT EXISTS alvos_contato_comando (
    versao_id BIGINT UNSIGNED NOT NULL,
    comando_chave INT UNSIGNED NOT NULL,
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'se_tocar',
    filtro ENUM('qualquer','objeto','carrinho') NOT NULL,
    PRIMARY KEY (versao_id,comando_chave),
    CONSTRAINT fk_alvo_comando FOREIGN KEY (versao_id,comando_chave,tipo_codigo)
        REFERENCES comandos_programa(versao_id,chave,tipo_codigo) ON DELETE CASCADE,
    CONSTRAINT ck_alvo_tipo CHECK (tipo_codigo='se_tocar')
) ENGINE=InnoDB;
