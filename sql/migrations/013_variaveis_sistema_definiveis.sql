-- Capability belongs to the system-variable catalog, not to a program or client.
-- Current runtime values remain exclusively in the car's physics state.
ALTER TABLE variaveis_sistema
    ADD COLUMN IF NOT EXISTS definivel BOOLEAN NOT NULL DEFAULT FALSE,
    ADD UNIQUE INDEX IF NOT EXISTS uq_variavel_sistema_definivel (codigo,definivel);
UPDATE variaveis_sistema SET definivel=TRUE WHERE codigo='batidas_parede';
ALTER TABLE variaveis_sistema
    DROP CONSTRAINT IF EXISTS ck_variavel_sistema_definivel,
    ADD CONSTRAINT ck_variavel_sistema_definivel CHECK (definivel IN (FALSE,TRUE));

-- The generated discriminator lets a FK enforce the catalog's capability only
-- for writes. Reads still accept every system variable. Clients cannot spoof it.
ALTER TABLE argumentos_comando
    ADD COLUMN IF NOT EXISTS exige_definivel BOOLEAN
        GENERATED ALWAYS AS (CASE WHEN parametro='destino' AND sistema_codigo IS NOT NULL THEN TRUE ELSE NULL END) STORED;
ALTER TABLE argumentos_comando DROP FOREIGN KEY IF EXISTS fk_destino_sistema_definivel;
ALTER TABLE argumentos_comando
    ADD CONSTRAINT fk_destino_sistema_definivel FOREIGN KEY (sistema_codigo,exige_definivel)
        REFERENCES variaveis_sistema(codigo,definivel),
    DROP CONSTRAINT IF EXISTS ck_argumento_valor,
    ADD CONSTRAINT ck_argumento_valor CHECK (
        (literal IS NOT NULL AND variavel_chave IS NULL AND sistema_codigo IS NULL AND parametro IN ('valor','esquerda','direita'))
        OR (literal IS NULL AND variavel_chave IS NOT NULL AND sistema_codigo IS NULL)
        OR (literal IS NULL AND variavel_chave IS NULL AND sistema_codigo IS NOT NULL
            AND (parametro IN ('valor','esquerda','direita') OR (parametro='destino' AND tipo_codigo='definir')))
    );
