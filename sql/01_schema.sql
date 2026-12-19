DROP DATABASE IF EXISTS barberflow;
CREATE DATABASE barberflow
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE barberflow;
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE utilizador (
  id_utilizador  INT AUTO_INCREMENT PRIMARY KEY,
  nome           VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  password_hash  VARCHAR(255) NULL,
  google_id      VARCHAR(64)  NULL,
  telefone       VARCHAR(20)  NULL,
  perfil         ENUM('cliente','barbeiro','gestor','admin') NOT NULL DEFAULT 'cliente',
  idioma         ENUM('pt','en') NOT NULL DEFAULT 'pt',
  ativo          BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  telefone_unico VARCHAR(20) GENERATED ALWAYS AS (CASE WHEN CHAR_LENGTH(REPLACE(REPLACE(telefone, ' ', ''), '+', '')) = 9 THEN CONCAT('351', REPLACE(REPLACE(telefone, ' ', ''), '+', '')) WHEN LEFT(REPLACE(REPLACE(telefone, ' ', ''), '+', ''), 2) = '00' THEN SUBSTRING(REPLACE(REPLACE(telefone, ' ', ''), '+', ''), 3) ELSE NULLIF(REPLACE(REPLACE(telefone, ' ', ''), '+', ''), '') END) STORED,
  CONSTRAINT uq_utilizador_telefone UNIQUE (telefone_unico),
  CONSTRAINT uq_utilizador_email     UNIQUE (email),
  CONSTRAINT uq_utilizador_google_id UNIQUE (google_id),
  CONSTRAINT chk_utilizador_login    CHECK (password_hash IS NOT NULL OR google_id IS NOT NULL),
  INDEX idx_utilizador_perfil (perfil, ativo)
) ENGINE=InnoDB;

CREATE TABLE barbearia (
  id_barbearia   INT AUTO_INCREMENT PRIMARY KEY,
  nome           VARCHAR(100) NOT NULL,
  morada         VARCHAR(200) NULL,
  telefone       VARCHAR(20)  NULL,
  hora_abertura  TIME NOT NULL DEFAULT '09:00:00',
  hora_fecho     TIME NOT NULL DEFAULT '19:00:00',
  id_gestor      INT NOT NULL,
  ativa          BOOLEAN NOT NULL DEFAULT TRUE,
  removido_em    DATETIME NULL DEFAULT NULL,
  CONSTRAINT fk_barbearia_gestor FOREIGN KEY (id_gestor) REFERENCES utilizador(id_utilizador),
  CONSTRAINT chk_barbearia_horario CHECK (hora_fecho > hora_abertura)
) ENGINE=InnoDB;

CREATE TABLE barbeiro (
  id_barbeiro    INT AUTO_INCREMENT PRIMARY KEY,
  id_utilizador  INT NOT NULL,
  id_barbearia   INT NOT NULL,
  especialidade  VARCHAR(100) NULL,
  foto           VARCHAR(255) NULL,
  ativo          BOOLEAN NOT NULL DEFAULT TRUE,
  removido_em    DATETIME NULL DEFAULT NULL,
  CONSTRAINT uq_barbeiro_utilizador UNIQUE (id_utilizador),
  CONSTRAINT fk_barbeiro_utilizador FOREIGN KEY (id_utilizador) REFERENCES utilizador(id_utilizador),
  CONSTRAINT fk_barbeiro_barbearia  FOREIGN KEY (id_barbearia)  REFERENCES barbearia(id_barbearia)
) ENGINE=InnoDB;

CREATE TABLE servico (
  foto VARCHAR(255) NULL,
  id_servico        INT AUTO_INCREMENT PRIMARY KEY,
  id_barbearia      INT NOT NULL,
  nome_pt           VARCHAR(80)  NOT NULL,
  nome_en           VARCHAR(80)  NOT NULL,
  descricao_pt      VARCHAR(255) NULL,
  descricao_en      VARCHAR(255) NULL,
  duracao_base_min  SMALLINT NOT NULL,
  preco             DECIMAL(6,2) NOT NULL,
  ativo             BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_servico_barbearia FOREIGN KEY (id_barbearia) REFERENCES barbearia(id_barbearia),
  CONSTRAINT chk_servico_duracao  CHECK (duracao_base_min BETWEEN 10 AND 180),
  CONSTRAINT chk_servico_preco    CHECK (preco >= 0)
) ENGINE=InnoDB;

CREATE TABLE horario_barbeiro (
  id_horario     INT AUTO_INCREMENT PRIMARY KEY,
  id_barbeiro    INT NOT NULL,
  dia_semana     TINYINT NOT NULL,
  hora_inicio    TIME NOT NULL,
  hora_fim       TIME NOT NULL,
  CONSTRAINT fk_horario_barbeiro FOREIGN KEY (id_barbeiro) REFERENCES barbeiro(id_barbeiro) ON DELETE CASCADE,
  CONSTRAINT chk_horario_dia     CHECK (dia_semana BETWEEN 1 AND 7),
  CONSTRAINT chk_horario_bloco   CHECK (hora_fim > hora_inicio),
  CONSTRAINT uq_horario_bloco    UNIQUE (id_barbeiro, dia_semana, hora_inicio)
) ENGINE=InnoDB;

CREATE TABLE ausencia (
  id_ausencia    INT AUTO_INCREMENT PRIMARY KEY,
  id_barbeiro    INT NOT NULL,
  inicio         DATETIME NOT NULL,
  fim            DATETIME NOT NULL,
  motivo         VARCHAR(150) NULL,
  CONSTRAINT fk_ausencia_barbeiro  FOREIGN KEY (id_barbeiro) REFERENCES barbeiro(id_barbeiro) ON DELETE CASCADE,
  CONSTRAINT chk_ausencia_intervalo CHECK (fim > inicio),
  INDEX idx_ausencia_agenda (id_barbeiro, inicio)
) ENGINE=InnoDB;

CREATE TABLE duracao_cliente (
  id_barbeiro    INT NOT NULL,
  id_cliente     INT NOT NULL,
  id_servico     INT NOT NULL,
  duracao_min    SMALLINT NOT NULL,
  atualizado_em  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_barbeiro, id_cliente, id_servico),
  CONSTRAINT fk_dur_barbeiro FOREIGN KEY (id_barbeiro) REFERENCES barbeiro(id_barbeiro) ON DELETE CASCADE,
  CONSTRAINT fk_dur_cliente  FOREIGN KEY (id_cliente)  REFERENCES utilizador(id_utilizador) ON DELETE CASCADE,
  CONSTRAINT fk_dur_servico  FOREIGN KEY (id_servico)  REFERENCES servico(id_servico) ON DELETE CASCADE,
  CONSTRAINT chk_dur_minutos CHECK (duracao_min BETWEEN 10 AND 180)
) ENGINE=InnoDB;

CREATE TABLE marcacao (
  id_marcacao    INT AUTO_INCREMENT PRIMARY KEY,
  id_cliente     INT NOT NULL,
  id_barbeiro    INT NOT NULL,
  id_servico     INT NOT NULL,
  inicio         DATETIME NOT NULL,
  fim            DATETIME NOT NULL,
  duracao_min    SMALLINT NOT NULL,
  preco          DECIMAL(6,2) NOT NULL,
  estado         ENUM('confirmada','concluida','cancelada','falta') NOT NULL DEFAULT 'confirmada',
  notas_cliente  VARCHAR(255) NULL,
  criada_em      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_marc_cliente    FOREIGN KEY (id_cliente)  REFERENCES utilizador(id_utilizador),
  CONSTRAINT fk_marc_barbeiro   FOREIGN KEY (id_barbeiro) REFERENCES barbeiro(id_barbeiro),
  CONSTRAINT fk_marc_servico    FOREIGN KEY (id_servico)  REFERENCES servico(id_servico),
  CONSTRAINT chk_marc_duracao   CHECK (duracao_min BETWEEN 10 AND 180),
  CONSTRAINT chk_marc_intervalo CHECK (fim > inicio),
  INDEX idx_marcacao_agenda  (id_barbeiro, inicio),
  INDEX idx_marcacao_cliente (id_cliente, inicio),
  INDEX idx_marcacao_inicio  (inicio)
) ENGINE=InnoDB;

CREATE TABLE diario_atendimento (
  id_registo      INT AUTO_INCREMENT PRIMARY KEY,
  id_marcacao     INT NOT NULL,
  descricao       VARCHAR(500) NOT NULL,
  produtos_usados VARCHAR(255) NULL,
  observacoes     VARCHAR(500) NULL,
  criado_em       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_diario_marcacao UNIQUE (id_marcacao),
  CONSTRAINT fk_diario_marcacao FOREIGN KEY (id_marcacao) REFERENCES marcacao(id_marcacao) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE avaliacao (
  id_avaliacao   INT AUTO_INCREMENT PRIMARY KEY,
  id_marcacao    INT NOT NULL,
  classificacao  TINYINT NOT NULL,
  comentario     VARCHAR(500) NULL,
  criada_em      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_avaliacao_marcacao UNIQUE (id_marcacao),
  CONSTRAINT fk_avaliacao_marcacao FOREIGN KEY (id_marcacao) REFERENCES marcacao(id_marcacao) ON DELETE CASCADE,
  CONSTRAINT chk_avaliacao_escala  CHECK (classificacao BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE log_atividade (
  id_log         INT AUTO_INCREMENT PRIMARY KEY,
  id_utilizador  INT NULL,
  acao           VARCHAR(50)  NOT NULL,
  detalhe        VARCHAR(255) NULL,
  ip             VARCHAR(45)  NULL,
  data           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_log_utilizador FOREIGN KEY (id_utilizador) REFERENCES utilizador(id_utilizador) ON DELETE SET NULL,
  INDEX idx_log_data (data),
  INDEX idx_log_acao (acao, data)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  session_id     VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
  expires        INT UNSIGNED NOT NULL,
  data           MEDIUMTEXT COLLATE utf8mb4_bin,
  PRIMARY KEY (session_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS recuperacao_password (
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  id_utilizador INT NOT NULL,
  expira_em DATETIME NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recuperacao_utilizador FOREIGN KEY (id_utilizador) REFERENCES utilizador(id_utilizador) ON DELETE CASCADE,
  INDEX idx_recuperacao_utilizador (id_utilizador),
  INDEX idx_recuperacao_expira (expira_em)
) ENGINE=InnoDB;
