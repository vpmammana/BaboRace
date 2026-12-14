-- Post-test loop: execute its body once, then repeat until its condition is true.
-- Reuse normalized operands/operators without rewriting existing Se commands.
INSERT IGNORE INTO tipos_comando (codigo,nome,composto) VALUES ('repita_ate','Repita até',TRUE);
INSERT IGNORE INTO parametros_comando (tipo_codigo,nome) VALUES ('repita_ate','esquerda'),('repita_ate','direita');
ALTER TABLE comparacoes_comando
    DROP CONSTRAINT IF EXISTS ck_comparacao_tipo,
    ADD CONSTRAINT ck_comparacao_tipo CHECK (tipo_codigo IN ('se','repita_ate'));
