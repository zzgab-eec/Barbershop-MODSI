# Publicação do BarberFlow

Site: https://barberflow-modsi.netlify.app

Painel Netlify: https://app.netlify.com/projects/barberflow-modsi

## Dados e fotografias

A publicação usa o frontend Next.js e a API Express no Netlify. A base de dados é a instância MySQL-compatible `barberflow-modsi` do TiDB Cloud Starter, na região Frankfurt, com limite de gastos definido em 0 €/mês e sem cartão associado na configuração efetuada.

A migração de 19/12/2026 copiou as 14 tabelas e 4 vistas da base local, incluindo 926 marcações, 24 utilizadores e 21 fotografias. O conteúdo de todas as tabelas foi comparado por SHA-256 após a migração. As contas, palavras-passe guardadas como hashes, relações, histórico e dados técnicos foram preservados.

As fotografias novas são guardadas na tabela `ficheiro_upload` e servidas por `/api/fotos/`. O vídeo otimizado é publicado a partir de `frontend/public/videos`.

As alterações feitas no site público ficam no TiDB. A base MySQL local e a cópia importada na escola não recebem essas alterações automaticamente. O site público funciona sem o computador local e sem utilizar a base do ISEP.

## Configuração da API

A API é publicada por `netlify/functions/api.js`; as rotas `/api/*` são encaminhadas para essa função. O frontend e a API usam a mesma origem HTTPS e cookies de sessão seguros.

A conta técnica da API tem apenas `SELECT`, `INSERT`, `UPDATE` e `DELETE` na base `barberflow`. A estrutura e a tabela de sessões são criadas durante a preparação da base, não pela conta da aplicação.

Variáveis de produção no Netlify:

| Variável | Utilização |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_NAME` | Ligação à instância TiDB |
| `DB_SSL=true` | TLS com validação do certificado |
| `DB_PASSWORD` | Segredo da conta técnica |
| `SESSION_SECRET` | Segredo aleatório que assina as sessões |
| `FRONTEND_URL` | `https://barberflow-modsi.netlify.app` |
| `NODE_ENV` | `production` |
| `GOOGLE_CLIENT_ID` | ID público do cliente Google existente |

`DB_PASSWORD` e `SESSION_SECRET` foram marcados como valores secretos, no contexto de produção. Não colocar esses valores no código, em ficheiros públicos, em dumps enviados para o site, nem no GitHub. A configuração gratuita permite os âmbitos suportados pelo Secrets Controller, excluindo o pós-processamento.

## Google

A origem `https://barberflow-modsi.netlify.app` foi adicionada ao cliente OAuth existente do projeto Barberflow. A origem local `http://localhost:3000` foi mantida. A consola Google avisa que a atualização pode demorar alguns minutos a algumas horas a produzir efeito.

## Validação efetuada

- Compilação de produção no Netlify concluída.
- API pública e ligação TLS ao TiDB verificadas.
- Login local, sessão, gestão, estatísticas e proteção da administração verificados no endereço público.
- Disponibilidade por barbeiro verificada com TiDB e MySQL local.
- As 21 imagens foram descarregadas pelo endereço público e comparadas com os bytes guardados na base.
- Upload e leitura de uma fotografia temporária testados; a fotografia de teste foi removida.
- Troca de barbearia, equipa, localização, carregamento das fotos e reprodução do vídeo confirmados no navegador.

## Próximas publicações

O ficheiro `netlify.toml` define a instalação e compilação. Esta publicação foi enviada a partir de uma cópia de código verificada, sem `.env`, dumps ou backups privados. Os ficheiros `.netlify/` e `.env` ficam excluídos do Git.

As alterações locais de código ainda devem ser guardadas no repositório partilhado pelo fluxo habitual. Alterar o código no computador não muda automaticamente esta publicação manual. Alterar serviços, preços, fotos e outros dados no admin do site guarda diretamente na base online.

Os planos gratuitos têm quotas; ao atingir os limites pode haver suspensão ou limitação do serviço. Não existe garantia de disponibilidade contínua própria de um plano pago. A recuperação por email depende de configurar um serviço de envio e um remetente verificado.
