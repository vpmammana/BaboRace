-- Runtime time/text belongs to the simulation, never to saved program values.
INSERT IGNORE INTO variaveis_sistema (codigo,nome,definivel) VALUES ('cronometro','cronômetro (s)',TRUE);
UPDATE variaveis_sistema SET definivel=TRUE WHERE codigo='cronometro';
INSERT IGNORE INTO tipos_comando (codigo,nome,composto) VALUES ('mostrar_texto','Mostre texto',FALSE);

-- Text is a typed literal, separate from numeric operands and references.
CREATE TABLE IF NOT EXISTS textos_comando (
    versao_id BIGINT UNSIGNED NOT NULL,
    comando_chave INT UNSIGNED NOT NULL,
    tipo_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'mostrar_texto',
    texto VARCHAR(120) NOT NULL,
    PRIMARY KEY (versao_id,comando_chave),
    CONSTRAINT fk_texto_comando FOREIGN KEY (versao_id,comando_chave,tipo_codigo)
        REFERENCES comandos_programa(versao_id,chave,tipo_codigo) ON DELETE CASCADE,
    CONSTRAINT ck_texto_tipo CHECK (tipo_codigo='mostrar_texto')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
