CREATE TABLE configuracoes_editor (
    id TINYINT UNSIGNED NOT NULL PRIMARY KEY CHECK (id = 1),
    cor_da_instancia_do_comando BOOLEAN NOT NULL DEFAULT TRUE CHECK (cor_da_instancia_do_comando IN (0, 1)),
    revisao BIGINT UNSIGNED NOT NULL DEFAULT 1,
    atualizado_por INT UNSIGNED NULL,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_editor_admin FOREIGN KEY (atualizado_por) REFERENCES admin_usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO configuracoes_editor (id) VALUES (1);
