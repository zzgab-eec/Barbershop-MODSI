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
| GET | `/api/barbeiros/:id/clientes` | Clientes do barbeiro, com visitas, faltas, última visita e próxima marcação |
| GET | `/api/barbeiros/:id/clientes/:idCliente?lang=pt\|en` | Ficha do cliente: dados, histórico com diário e durações por serviço |
| PUT | `/api/barbeiros/:id/clientes/:idCliente/duracoes/:idServico` | Define a duração personalizada. Corpo: `{ "duracao_min": 10–180, múltiplo de 5 }`, ou `null` para voltar à duração base |
| POST | `/api/marcacoes/:id/concluir` | Conclui a marcação e grava o diário numa só transação. Corpo opcional: `{ "descricao", "produtos_usados", "observacoes" }` |
| POST | `/api/marcacoes/:id/falta` | Marca a falta do cliente |

Erros devolvem `{ "erro": "codigo" }`: 400 dados inválidos, 404 marcação, cliente ou serviço inexistente, 409 marcação já fechada ou ainda não começou.
