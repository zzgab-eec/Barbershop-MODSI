-- Executar na base selecionada no phpMyAdmin. Não apaga dados existentes.
CREATE TABLE IF NOT EXISTS ficheiro_upload (
  nome VARCHAR(150) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  conteudo MEDIUMBLOB NOT NULL
) ENGINE=InnoDB;
