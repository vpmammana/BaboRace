-- Only the reference is persisted in programs. The live counter belongs to
-- each car's physics state and is never copied into a library publication.
INSERT IGNORE INTO variaveis_sistema (codigo,nome) VALUES ('batidas_parede','batidas na parede');
