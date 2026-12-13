-- An omitted identity keeps the original category-wide meaning. Object targets
-- reference placements, so two boxes of the same model remain distinct.
ALTER TABLE alvos_contato_comando
    ADD COLUMN IF NOT EXISTS objeto_colocacao_id INT UNSIGNED NULL,
    ADD COLUMN IF NOT EXISTS carrinho_id INT UNSIGNED NULL;
ALTER TABLE alvos_contato_comando DROP FOREIGN KEY IF EXISTS fk_alvo_objeto;
ALTER TABLE alvos_contato_comando DROP FOREIGN KEY IF EXISTS fk_alvo_carrinho;
ALTER TABLE alvos_contato_comando
    ADD CONSTRAINT fk_alvo_objeto FOREIGN KEY (objeto_colocacao_id) REFERENCES labirinto_objetos(id),
    ADD CONSTRAINT fk_alvo_carrinho FOREIGN KEY (carrinho_id) REFERENCES carrinhos(id),
    DROP CONSTRAINT IF EXISTS ck_alvo_identidade,
    ADD CONSTRAINT ck_alvo_identidade CHECK (
        (filtro='qualquer' AND objeto_colocacao_id IS NULL AND carrinho_id IS NULL)
        OR (filtro='objeto' AND carrinho_id IS NULL)
        OR (filtro='carrinho' AND objeto_colocacao_id IS NULL)
    );
