-- Truncate a literal or variable into a declared destination variable.
-- Existing programs, publications and variable values are preserved.
INSERT IGNORE INTO tipos_comando (codigo,nome,composto) VALUES ('inteiro','Inteiro',FALSE);
INSERT IGNORE INTO parametros_comando (tipo_codigo,nome) VALUES ('inteiro','valor'),('inteiro','destino');
