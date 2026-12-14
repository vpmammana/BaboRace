-- Metadata belongs to a program version, just like its title and command tree.
-- Existing publications retain their title/content and receive an empty comment.
ALTER TABLE versoes_programa
    ADD COLUMN IF NOT EXISTS comentario VARCHAR(1000) NOT NULL DEFAULT '' AFTER titulo;
