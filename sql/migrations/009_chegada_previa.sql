-- Appearance belongs to the model; each placement can own its dimensions.
-- Published snapshots keep their previous appearance, shape and dimensions.
ALTER TABLE objetos ADD COLUMN IF NOT EXISTS aparencia ENUM('padrao','chegada') NOT NULL DEFAULT 'padrao';
ALTER TABLE modelos_objetos_labirinto ADD COLUMN IF NOT EXISTS aparencia ENUM('padrao','chegada') NOT NULL DEFAULT 'padrao';
ALTER TABLE labirinto_objetos
    ADD COLUMN IF NOT EXISTS largura DOUBLE NULL,
    ADD COLUMN IF NOT EXISTS altura DOUBLE NULL;
ALTER TABLE labirinto_objetos
    DROP CONSTRAINT IF EXISTS ck_colocacao_dimensoes,
    ADD CONSTRAINT ck_colocacao_dimensoes CHECK (
        (largura IS NULL AND altura IS NULL) OR
        (largura IS NOT NULL AND altura IS NOT NULL AND largura BETWEEN 0.2 AND 15 AND altura BETWEEN 0.2 AND 15)
    );

INSERT IGNORE INTO perfis_fisicos (nome,forma,largura,altura,massa,amortecimento,atrito,elasticidade,rotacao)
    VALUES ('Chegada: faixa quadriculada','retangulo',8,2,0.1,0,0,0,0);
-- Upgrade only the original catalog model, never an immutable published copy.
UPDATE objetos o JOIN perfis_fisicos antigo ON antigo.id=o.perfil_fisico_id
    JOIN perfis_fisicos novo ON novo.nome='Chegada: faixa quadriculada'
    SET o.perfil_fisico_id=novo.id,o.aparencia='chegada',o.deformacao=0
    WHERE o.nome='Chegada' AND antigo.nome='Oficina: objetivo'
        AND o.comportamento='objetivo' AND o.corpo='estatico' AND o.imagem IS NULL;
INSERT INTO objetos (nome,perfil_fisico_id,corpo,comportamento,aparencia,deformacao)
    SELECT 'Chegada',p.id,'estatico','objetivo','chegada',0 FROM perfis_fisicos p
    WHERE p.nome='Chegada: faixa quadriculada'
        AND NOT EXISTS (SELECT 1 FROM objetos WHERE aparencia='chegada');
