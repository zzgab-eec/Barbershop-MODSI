# Backend — API Node.js + Express

Organização MVC:

- `server.js` — arranque do Express, segurança base (helmet) e montagem das rotas
- `config/` — ligação ao MySQL (pool `mysql2`)
- `routes/` — definição dos endpoints `/api/*`
- `controllers/` — regras de negócio e validação de cada pedido
- `models/` — únicas peças que falam com a base de dados (SQL parametrizado)
- `middlewares/` — tratamento de erros (e, a seguir, sessão, perfil e CSRF)

## Correr

1. Ter a base de dados criada (pasta `sql/`).
2. Na raiz do projeto, copiar `.env.example` para `.env` e preencher `DB_USER` e `DB_PASSWORD`.
3. Nesta pasta:

```
npm install
npm run dev
```

## Endpoints disponíveis

| Método | Endpoint | Devolve |
| --- | --- | --- |
| GET | `/api/saude` | Estado da API e da ligação ao MySQL |
| GET | `/api/servicos?lang=pt\|en` | Serviços ativos, no idioma pedido |
| GET | `/api/barbeiros` | Barbeiros ativos |
| GET | `/api/barbeiros/:id/agenda?data=AAAA-MM-DD&lang=pt\|en` | Marcações do barbeiro nesse dia (provisório, sem sessão) |
