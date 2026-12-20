# Base de dados MySQL

Correr por esta ordem (no MySQL Workbench: File > Open SQL Script > executar):

1. `01_schema.sql` — cria a base de dados `barberflow` e as 11 tabelas
2. `02_views.sql` — cria as 4 vistas usadas na agenda e no painel do gestor
3. `03_seed.sql` — insere dados de demonstração (todos inventados)
4. `04_queries.sql` — queries da aplicação e as 3 transações, para testar
   (as transações terminam em ROLLBACK, por isso não alteram os dados)

## Contas de teste

Os acessos de demonstração são fornecidos separadamente para a apresentação do trabalho.

| Perfil | Email |
| --- | --- |
| Admin | admin@barberflow.test |
| Gestor | gestor@barberflow.test |
| Barbeiro — Tiago Martins | tiago.martins@barberflow.test |
| Barbeiro — Bruno Costa | bruno.costa@barberflow.test |
| Cliente | cliente@barberflow.test |

## Dados de demonstração

- 1 barbearia ativa (e 1 desativada), 2 barbeiros ativos, 5 serviços ativos
- cerca de 900 marcações entre setembro e dezembro de 2026
- entradas de diário, avaliações, ausências e durações por cliente

## Atualizar uma instalação existente

Executar 05_dois_barbeiros.sql para manter Tiago e Bruno ativos e desativar Hugo, preservando o seu histórico de marcações.

Executar 06_localizacao.sql para atualizar a morada e o contacto da barbearia. A página principal consulta os horários atuais dos barbeiros ativos.

Executar 07_fotos_servicos.sql uma vez nas instalações existentes para adicionar fotografias aos serviços. As novas instalações já incluem a coluna no esquema.

Executar 08_corrigir_ocupacao.sql nas instalações existentes para corrigir a vista de ocupação no MySQL com ONLY_FULL_GROUP_BY ativo.

Executar 09_telefone_unico.sql para impedir números de telefone repetidos entre contas, incluindo variantes com espaços e o indicativo +351/00351. Antes de aplicar numa base existente, resolver eventuais duplicados. O telefone continua opcional; contas sem número não entram nesta restrição.

Executar 10_recuperacao_password.sql para criar os tokens de recuperação de palavra-passe. Em desenvolvimento, os emails são guardados em backend/outbox quando não há serviço de email configurado.

Executar `13_remover_registos.sql` uma vez nas instalações existentes, na base em uso. A remoção no admin arquiva barbearias e barbeiros sem apagar o histórico. Marcações futuras ou em curso impedem a remoção; antes de remover uma barbearia, transferir ou remover a sua equipa.
