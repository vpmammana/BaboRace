-- Preserve saved choices and allow independent framing of each viewport axis.
ALTER TABLE configuracoes_camera
    MODIFY limite ENUM('labirinto', 'carrinho', 'adaptativo') NOT NULL DEFAULT 'labirinto';
