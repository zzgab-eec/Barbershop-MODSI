-- Executar na base existente, uma vez, antes de usar esta versão.
-- O histórico de marcações, diários e faturação é preservado.
ALTER TABLE barbearia ADD COLUMN removido_em DATETIME NULL DEFAULT NULL;
ALTER TABLE barbeiro ADD COLUMN removido_em DATETIME NULL DEFAULT NULL;
