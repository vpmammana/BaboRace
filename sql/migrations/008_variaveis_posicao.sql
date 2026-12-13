-- Automatic read-only variables belong to the game, not to an editable program.
-- Keep their identity normalized; live positions remain in the physics world.
CREATE TABLE IF NOT EXISTS variaveis_sistema (
    codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    nome VARCHAR(30) NOT NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO variaveis_sistema (codigo,nome) VALUES ('posicao_x','posição X'),('posicao_y','posição Y');
ALTER TABLE argumentos_comando
    ADD COLUMN IF NOT EXISTS sistema_codigo VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NULL;
-- MariaDB needs separate statements when replacing an existing named FK.
-- This also permits resuming after an interrupted migration before its checksum.
ALTER TABLE argumentos_comando DROP FOREIGN KEY IF EXISTS fk_argumento_sistema;
ALTER TABLE argumentos_comando
    ADD CONSTRAINT fk_argumento_sistema FOREIGN KEY (sistema_codigo) REFERENCES variaveis_sistema(codigo),
    DROP CONSTRAINT IF EXISTS ck_argumento_valor,
    ADD CONSTRAINT ck_argumento_valor CHECK (
        (literal IS NOT NULL AND variavel_chave IS NULL AND sistema_codigo IS NULL AND parametro IN ('valor','esquerda','direita'))
        OR (literal IS NULL AND variavel_chave IS NOT NULL AND sistema_codigo IS NULL)
        OR (literal IS NULL AND variavel_chave IS NULL AND sistema_codigo IS NOT NULL AND parametro IN ('valor','esquerda','direita'))
    );
