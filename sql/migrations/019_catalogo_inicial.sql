-- Rename catalog labels without changing published geometry, programs or IDs.
-- Seed the two ready-to-play maps when absent, including on a clean install.
-- Only newly inserted maps receive snapshots. Safe to replay after a commit.
START TRANSACTION;

UPDATE labirintos SET nome='Labirinto gigante (Em elaboração)'
 WHERE publicado=1 AND origem_id IS NULL AND nome='Labirinto gigante' AND arquivo='mapa_gigante_percentual.json';
UPDATE labirintos SET nome='Labirinto Aristeu (Em elaboração)'
 WHERE publicado=1 AND nome='Labirinto Aristeu' AND arquivo='mapa_aristeu_percentual.json';
UPDATE labirintos SET nome='Oficina: caixas, chave e porta (Em elaboração)'
 WHERE publicado=1 AND nome='Oficina: caixas, chave e porta' AND arquivo='mapa_oficina_percentual.json';
UPDATE labirintos SET nome='Labirinto simples (pronto para jogar)'
 WHERE publicado=1 AND nome='Labirinto gigante — cópia' AND arquivo='mapa_gigante_percentual.json'
 AND EXISTS (SELECT 1 FROM labirinto_objetos lo JOIN modelos_objetos_labirinto o ON o.labirinto_id=lo.labirinto_id AND o.objeto_id=lo.objeto_id WHERE lo.labirinto_id=labirintos.id AND o.aparencia='chegada');
UPDATE labirintos SET nome='Biaxial Isonômico (pronto para jogar)'
 WHERE publicado=1 AND nome='Biaxial isonômico' AND arquivo='mapa_bi_axial.json';

SET @catalogo_origem=(SELECT MIN(id) FROM labirintos WHERE origem_id IS NULL AND arquivo='mapa_gigante_percentual.json' AND sha256='cce0a9dbdb33369de1ad0ec9f125f740ebc0e895c11116e591e8ff805110f2fa' AND publicado=1);
SET @catalogo_simples=(SELECT MIN(id) FROM labirintos WHERE nome='Labirinto simples (pronto para jogar)' AND arquivo='mapa_gigante_percentual.json' AND publicado=1);
SET @catalogo_novo_simples=(@catalogo_simples IS NULL);
INSERT INTO labirintos (nome,arquivo,sha256,origem_id)
 SELECT 'Labirinto simples (pronto para jogar)','mapa_gigante_percentual.json','cce0a9dbdb33369de1ad0ec9f125f740ebc0e895c11116e591e8ff805110f2fa',@catalogo_origem WHERE @catalogo_novo_simples;
SET @catalogo_simples=IF(@catalogo_novo_simples,LAST_INSERT_ID(),@catalogo_simples);

SET @catalogo_biaxial=(SELECT MIN(id) FROM labirintos WHERE nome='Biaxial Isonômico (pronto para jogar)' AND arquivo='mapa_bi_axial.json' AND publicado=1);
SET @catalogo_novo_biaxial=(@catalogo_biaxial IS NULL);
INSERT INTO labirintos (nome,arquivo,sha256)
 SELECT 'Biaxial Isonômico (pronto para jogar)','mapa_bi_axial.json','6137adb587d10aea48af991180a0d0b6f08984f0fb93a9b36c230ee89b4954b5' WHERE @catalogo_novo_biaxial;
SET @catalogo_biaxial=IF(@catalogo_novo_biaxial,LAST_INSERT_ID(),@catalogo_biaxial);

-- Geometry is versioned in this migration, not dependent on mutable runtime files.
INSERT INTO paredes_labirinto (labirinto_id,ordem,esquerda,topo,direita,baixo)
SELECT @catalogo_simples,0,0,0,100,5 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,1,0,5,5,15 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,2,95,5,100,30 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,3,0,15,75,20 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,4,0,20,5,45 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,5,25,30,100,35 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,6,95,35,100,60 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,7,0,45,75,50 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,8,0,50,5,75 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,9,25,60,100,65 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,10,95,65,100,95 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,11,0,75,75,80 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,12,0,80,5,95 WHERE @catalogo_novo_simples UNION ALL
SELECT @catalogo_simples,13,0,95,100,100 WHERE @catalogo_novo_simples;

INSERT INTO paredes_labirinto (labirinto_id,ordem,esquerda,topo,direita,baixo)
SELECT @catalogo_biaxial,0,0,0,100,1 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,1,0,99,100,100 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,2,0,1,1,99 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,3,99,1,100,99 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,4,49,1,51,3.5 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,5,49,15.5,51,99 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,6,1,49,19,51 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,7,31,49,49,51 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,8,51,49,69,51 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,9,81,49,99,51 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,10,1,80,37,82 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,11,63,80,99,82 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,12,1,18,37,20 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,13,63,18,99,20 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,14,13,64,49,66 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,15,51,64,87,66 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,16,13,34,49,36 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,17,51,34,87,36 WHERE @catalogo_novo_biaxial;

INSERT INTO largadas_labirinto (labirinto_id,ordem,x,y)
SELECT @catalogo_biaxial,0,13.5,83.5 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,1,15.5,85.5 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,2,17.5,87.5 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,3,19.5,89.5 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,4,21.5,91.5 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,5,23.5,93.5 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,6,25.5,95.5 WHERE @catalogo_novo_biaxial UNION ALL
SELECT @catalogo_biaxial,7,27.5,97.5 WHERE @catalogo_novo_biaxial;

-- The model installed by migration 009 provides the checkered finish profile.
SET @catalogo_chegada=(SELECT MIN(o.id) FROM objetos o JOIN perfis_fisicos p ON p.id=o.perfil_fisico_id WHERE o.aparencia='chegada' AND o.corpo='estatico' AND o.comportamento='objetivo' AND p.forma='retangulo');
INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo,largura,altura)
 SELECT @catalogo_simples,@catalogo_chegada,7.7,9.8,0,3.75,7.5 WHERE @catalogo_novo_simples;
INSERT INTO labirinto_objetos (labirinto_id,objeto_id,x,y,angulo,largura,altura)
 SELECT @catalogo_biaxial,@catalogo_chegada,57,94,0,12,2 WHERE @catalogo_novo_biaxial;
INSERT INTO eventos_labirinto (labirinto_id,origem_objeto_id,tipo_codigo)
 SELECT @catalogo_biaxial,LAST_INSERT_ID(),'concluir' WHERE @catalogo_novo_biaxial;

INSERT INTO perfis_labirinto (labirinto_id,perfil_origem_id,nome,forma,largura,altura,massa,amortecimento,atrito,elasticidade,rotacao,vertices)
 SELECT l.id,p.id,p.nome,p.forma,p.largura,p.altura,p.massa,p.amortecimento,p.atrito,p.elasticidade,p.rotacao,p.vertices
 FROM labirintos l CROSS JOIN perfis_fisicos p
 WHERE (l.id=@catalogo_simples AND @catalogo_novo_simples) OR (l.id=@catalogo_biaxial AND @catalogo_novo_biaxial);
INSERT INTO carrinhos_labirinto (labirinto_id,carrinho_id,perfil_origem_id,nome,imagem,x,y)
 SELECT l.id,c.id,m.perfil_fisico_id,m.nome_movel,
 (SELECT f.photo_filename_fantasia FROM moveis_fantasias mf JOIN fantasias f ON f.id_chave_fantasia=mf.id_fantasia WHERE mf.id_movel=m.id_chave_movel ORDER BY mf.ordem LIMIT 1),
 COALESCE(s.x,m.x_inicial),COALESCE(s.y,m.y_inicial)
 FROM labirintos l CROSS JOIN carrinhos c JOIN moveis m ON m.id_chave_movel=c.movel_id
 LEFT JOIN largadas_labirinto s ON s.labirinto_id=l.id AND s.ordem=(SELECT COUNT(*) FROM carrinhos anterior WHERE anterior.id<c.id)
 WHERE (l.id=@catalogo_simples AND @catalogo_novo_simples) OR (l.id=@catalogo_biaxial AND @catalogo_novo_biaxial AND s.ordem IS NOT NULL);
INSERT INTO modelos_objetos_labirinto (labirinto_id,objeto_id,perfil_origem_id,nome,corpo,comportamento,imagem,deformacao,aparencia)
 SELECT lo.labirinto_id,o.id,o.perfil_fisico_id,o.nome,o.corpo,o.comportamento,o.imagem,o.deformacao,o.aparencia
 FROM labirinto_objetos lo JOIN objetos o ON o.id=lo.objeto_id
 WHERE (lo.labirinto_id=@catalogo_simples AND @catalogo_novo_simples) OR (lo.labirinto_id=@catalogo_biaxial AND @catalogo_novo_biaxial);
UPDATE labirintos SET publicado=1
 WHERE (id=@catalogo_simples AND @catalogo_novo_simples) OR (id=@catalogo_biaxial AND @catalogo_novo_biaxial);
COMMIT;
