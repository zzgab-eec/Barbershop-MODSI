# Backend — API Node.js + Express

Organização MVC:

- `config/` — ligação ao MySQL (pool `mysql2`) e configuração das sessões
- `routes/` — definição dos endpoints `/api/*`
- `controllers/` — regras de negócio e validação de cada pedido
- `models/` — únicas peças que falam com a base de dados (SQL parametrizado)
- `middlewares/` — sessão, controlo de perfil, CSRF e registo de atividade
