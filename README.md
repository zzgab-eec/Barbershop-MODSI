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

## Como correr localmente

1. Instalar Node.js 20+ e MySQL Server 8.
2. Para uma base nova, executar apenas: sql/01_schema.sql, sql/02_views.sql, sql/03_seed.sql e sql/11_fotografias.sql, por esta ordem. O esquema inicial já inclui as colunas e tabelas adicionadas durante o desenvolvimento. Os scripts 05 a 10 e 12 são migrações para instalações antigas: não os repetir numa instalação nova. O script 04 contém exemplos de consultas.
3. Copiar .env.example para .env, preencher os dados MySQL e definir SESSION_SECRET com pelo menos 32 caracteres aleatórios. O .env não faz parte do repositório.
4. No PowerShell, abrir dois terminais:

Frontend:

~~~powershell
cd frontend
npm ci
npm run dev
~~~

API:

~~~powershell
cd backend
npm ci
npm run dev
~~~

Site: http://localhost:3000 — API: http://localhost:4000/api/saude

## Fotografias e vídeo

As fotografias carregadas estão em backend/uploads/barbeiros (inclui as fotos de serviços). São públicas e estão incluídas no projeto. O script sql/11_fotografias.sql restaura as associações atuais por ID. O vídeo otimizado e a imagem inicial estão em frontend/public/videos.

Para migrar uma instalação existente, preservar também a sua base de dados. Este pacote contém o esquema e os dados de demonstração; não contém uma cópia das contas e marcações atuais. Não executar 01_schema.sql numa base com dados que se pretendem manter: esse script recria a base.

## Acessos à aplicação — base de dados atual

| Perfil | Nome | Email de acesso | Palavra-passe |
| --- | --- | --- | --- |
| Administrador | Ana Ribeiro | admin@barberflow.test | BarberFlow2026! |
| Barbeiro | Gabriel Couto | gabriel@barberflow.test | BarberFlow2026! |
| Barbeiro | Carlos Azevedo | carlos@barberflow.test | BarberFlow2026! |
| Barbeiro | David Leite | david@barberflow.test | BarberFlow2026! |
| Barbeiro | Diogo Ferreira | df@barberflow.test | BarberFlow2026! |

São acessos ao site, não a caixas de correio. Estes acessos e a fotografia do novo barbeiro pertencem ao snapshot atual em backup-privado. Uma instalação limpa com o seed usa os dados originais de demonstração.

## Login Google

Definir GOOGLE_CLIENT_ID no .env com o ID OAuth da aplicação Web e autorizar http://localhost e http://localhost:3000 no Google Cloud. Reiniciar frontend e API após alterar a configuração. Quando houver um endereço online, adicioná-lo também às origens autorizadas.

## Recuperação de palavra-passe

A página de entrada inclui a opção de recuperação. Em desenvolvimento, sem serviço de email configurado, as mensagens ficam em backend/outbox: abrir o ficheiro .eml com um editor e copiar o link. Os links duram 30 minutos, são de utilização única e invalidam as sessões anteriores. A pasta outbox não entra no Git.

Para envio real, configurar RESEND_API_KEY e EMAIL_FROM no .env. Documentação do serviço: https://resend.com/docs/api-reference/emails/send-email . O envio real não é necessário para a demonstração local.

## Testes

Os testes antigos em backend/testes/fumo.js foram preservados a pedido. Algumas expectativas e contas nesses testes ainda correspondem à versão anterior. Não representam uma validação atual completa do projeto.

## Várias barbearias

A página principal permite escolher a barbearia ativa. O Admin pode importar os serviços de outra barbearia e transferir barbeiros. A transferência mantém conta, foto e diário, exige resolver marcações futuras confirmadas e limita o horário à abertura da barbearia de destino. Rever o horário depois de transferir. A faturação histórica permanece na barbearia do serviço original.
