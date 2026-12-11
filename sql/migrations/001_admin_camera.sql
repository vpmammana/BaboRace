-- Additive and repeatable: the same DDL serves fresh installations and upgrades.
CREATE TABLE IF NOT EXISTS admin_usuarios (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    papel ENUM('admin', 'usuario') NOT NULL DEFAULT 'usuario',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    session_version INT UNSIGNED NOT NULL DEFAULT 1,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_magic_tokens (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT UNSIGNED NOT NULL,
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    expira_em DATETIME NOT NULL,
    usado_em DATETIME NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (expira_em),
    CONSTRAINT fk_admin_token_usuario FOREIGN KEY (id_usuario) REFERENCES admin_usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_limites (
    chave CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
    inicio DATETIME NOT NULL,
    tentativas INT UNSIGNED NOT NULL,
    INDEX (inicio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_eventos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT UNSIGNED NULL,
    evento VARCHAR(40) NOT NULL,
    sucesso BOOLEAN NOT NULL,
    detalhe VARCHAR(500) NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (criado_em),
    CONSTRAINT fk_admin_evento_usuario FOREIGN KEY (id_usuario) REFERENCES admin_usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS configuracoes_camera (
    id TINYINT UNSIGNED NOT NULL PRIMARY KEY CHECK (id = 1),
    movimento ENUM('acompanhar', 'margem') NOT NULL DEFAULT 'acompanhar',
    limite ENUM('labirinto', 'carrinho') NOT NULL DEFAULT 'labirinto',
    margem_x TINYINT UNSIGNED NOT NULL DEFAULT 10 CHECK (margem_x <= 40),
    margem_y TINYINT UNSIGNED NOT NULL DEFAULT 10 CHECK (margem_y <= 40),
    revisao BIGINT UNSIGNED NOT NULL DEFAULT 1,
    atualizado_por INT UNSIGNED NULL,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_camera_admin FOREIGN KEY (atualizado_por) REFERENCES admin_usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Never overwrite settings on an upgrade or a second installation run.
INSERT IGNORE INTO configuracoes_camera (id) VALUES (1);
