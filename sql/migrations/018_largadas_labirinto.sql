-- Optional starting slots belong to the maze, never to the global car model.
-- Existing mazes retain their global starts (drafts) or frozen starts (published).
CREATE TABLE IF NOT EXISTS largadas_labirinto (
    labirinto_id INT UNSIGNED NOT NULL,
    ordem SMALLINT UNSIGNED NOT NULL CHECK (ordem BETWEEN 0 AND 127),
    x DOUBLE NOT NULL CHECK (x BETWEEN 0 AND 100),
    y DOUBLE NOT NULL CHECK (y BETWEEN 0 AND 100),
    PRIMARY KEY (labirinto_id,ordem),
    FOREIGN KEY (labirinto_id) REFERENCES labirintos(id) ON DELETE CASCADE
) ENGINE=InnoDB;
