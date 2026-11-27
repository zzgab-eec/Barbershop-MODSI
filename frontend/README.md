# Frontend — Next.js + React

As páginas pedem os dados à API por AJAX (`fetch`), sempre em JSON.
Em desenvolvimento, o Next reencaminha `/api/*` para a API em `http://localhost:4000`.

## Estrutura

- `app/` — páginas (App Router) e estilos globais
- `components/` — componentes reutilizáveis (cabeçalho, listas, seletor de idioma)
- `lib/` — `api.js` (pedidos à API), `useApi.js`, `i18n.js` (PT/EN)
- `locales/` — textos em `pt.json` e `en.json`

## Correr

Com a API já ligada (pasta `backend`):

```
npm install
npm run dev
```

Abrir http://localhost:3000
