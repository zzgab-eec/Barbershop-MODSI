# Base de dados MySQL

Correr por esta ordem (no MySQL Workbench: File > Open SQL Script > executar):

1. `01_schema.sql` — cria a base de dados `barberflow` e as 11 tabelas
2. `02_views.sql` — cria as 4 vistas usadas na agenda e no painel do gestor
3. `03_seed.sql` — insere dados de demonstração (todos inventados)
4. `04_queries.sql` — queries da aplicação e as 3 transações, para testar
   (as transações terminam em ROLLBACK, por isso não alteram os dados)

## Contas de teste

Palavra-passe de todas: `BarberFlow2026!`

| Perfil | Email |
| --- | --- |
| Admin | admin@barberflow.test |
| Gestor | gestor@barberflow.test |
| Barbeiro | barbeiro@barberflow.test |
| Cliente | cliente@barberflow.test |

## Dados de demonstração

- 1 barbearia ativa (e 1 desativada), 3 barbeiros, 5 serviços ativos
- cerca de 900 marcações entre setembro e dezembro de 2026
- entradas de diário, avaliações, ausências e durações por cliente
