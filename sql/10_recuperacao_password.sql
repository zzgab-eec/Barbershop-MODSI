USE barberflow;
CREATE TABLE IF NOT EXISTS recuperacao_password (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  id_utilizador INT NOT NULL,
  expira_em DATETIME NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recuperacao_utilizador FOREIGN KEY (id_utilizador) REFERENCES utilizador(id_utilizador) ON DELETE CASCADE,
  INDEX idx_recuperacao_utilizador (id_utilizador),
  INDEX idx_recuperacao_expira (expira_em)
) ENGINE=InnoDB;
