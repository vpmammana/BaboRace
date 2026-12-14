-- No operands or runtime history are stored: the command only clears the
-- executing car's remembered touches, preserving contacts that are still active.
INSERT IGNORE INTO tipos_comando (codigo,nome,composto) VALUES ('limpar_eventos','Limpar eventos',FALSE);
