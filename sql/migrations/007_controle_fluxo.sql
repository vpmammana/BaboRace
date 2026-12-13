-- Extend the catalog and normalized operands, preserving all existing programs.
-- Both sides of equality accept a literal or a declared variable. Destinations
-- still require a variable. The parameter catalog restricts each command type.
ALTER TABLE argumentos_comando
    DROP CONSTRAINT IF EXISTS CONSTRAINT_1,
    DROP CONSTRAINT IF EXISTS ck_argumento_valor,
    ADD CONSTRAINT ck_argumento_valor CHECK (
        (literal IS NOT NULL AND variavel_chave IS NULL AND parametro IN ('valor','esquerda','direita'))
        OR (literal IS NULL AND variavel_chave IS NOT NULL)
    );
INSERT IGNORE INTO tipos_comando (codigo,nome,composto) VALUES
    ('se','Se',1),('sair_laco','Saia do laço',0),('parar','Pare o programa',0);
INSERT IGNORE INTO parametros_comando (tipo_codigo,nome) VALUES ('se','esquerda'),('se','direita');
