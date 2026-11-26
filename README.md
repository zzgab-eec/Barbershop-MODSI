# BarberFlow — Barbershop-MODSI

Sistema de gestão para barbearias pequenas e independentes (1 a 5 barbeiros),
desenvolvido para a unidade curricular de MODSI 2026/2027 (ISEP).

Inclui marcações online com duração ajustada a cada cliente, agenda e diário do
barbeiro, painel do gestor com estatísticas e back-office de administração.

## Perfis

| Perfil | O que faz |
| --- | --- |
| Visitante | Consulta serviços, barbeiros e horários livres; cria conta |
| Cliente | Marca, cancela e reagenda; consulta o histórico |
| Barbeiro | Agenda, duração por cliente, diário de atendimento, ausências |
| Gestor | Serviços, barbeiros e horários, marcações, painel com gráficos |
| Admin | Utilizadores, barbearias e registo de atividade (back-office) |

## Tecnologias

- **Frontend:** Next.js + React, CSS próprio, gráficos em SVG
- **Backend:** Node.js + Express, organizado em MVC
- **Base de dados:** MySQL 8 (InnoDB), acesso com `mysql2` e queries parametrizadas
- **Autenticação:** local (bcrypt + sessão) e Google Identity Services
- **Idiomas:** português e inglês

## Estrutura

```text
barberflow/
├── backend/      API Node.js + Express (models, controllers, routes, middlewares)
├── frontend/     Next.js + React (páginas por perfil)
├── sql/          01_schema.sql, 02_views.sql, 03_seed.sql
└── .env.example  modelo das variáveis de ambiente
```

## Como correr (em construção)

1. Instalar Node.js 20+ e MySQL Server 8.
2. Importar os scripts de `sql/` por ordem no MySQL Workbench.
3. Copiar `.env.example` para `.env` e preencher.
4. `cd backend && npm install && npm run dev` → API em http://localhost:4000
5. `cd frontend && npm install && npm run dev` → site em http://localhost:3000
