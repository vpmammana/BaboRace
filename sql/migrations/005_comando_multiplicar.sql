-- Extend the command catalog without rewriting existing programs or migrations.
INSERT INTO tipos_comando (codigo,nome,composto) VALUES ('multiplicar','Multiplique',0);
INSERT INTO parametros_comando (tipo_codigo,nome) VALUES ('multiplicar','valor'),('multiplicar','destino');
