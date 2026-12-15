USE barberflow;
START TRANSACTION;
UPDATE utilizador SET email = 'tiago.martins@barberflow.test' WHERE id_utilizador = 3 AND perfil = 'barbeiro';
UPDATE barbeiro SET ativo = FALSE WHERE id_barbeiro = 3 AND id_utilizador = 5;
UPDATE utilizador SET ativo = FALSE WHERE id_utilizador = 5 AND perfil = 'barbeiro';
COMMIT;