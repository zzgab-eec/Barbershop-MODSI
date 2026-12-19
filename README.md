# BarberFlow — Barbershop-MODSI

Aplicação de gestão de barbearias desenvolvida para a unidade curricular de **MODSI, ISEP, 2026/2027**. Permite gerir vários espaços e acompanhar o percurso de uma marcação, desde a escolha do serviço até ao registo do atendimento.

**[Aceder ao site](https://barberflow-modsi.netlify.app)**

## Funcionalidades

- Escolha da barbearia, com serviços, preços, equipa, fotografias, localização e horários próprios.
- Criação de conta e entrada por email ou Google, com telemóvel obrigatório e emails e números sem duplicados.
- Marcações com horários disponíveis por barbeiro, considerando duração do serviço, ausências e marcações existentes.
- Cancelamento, reagendamento e consulta do histórico pelo cliente.
- Agenda individual do barbeiro, gestão de horários e ausências, diário de atendimento e duração personalizada por cliente.
- Gestão de serviços, preços, durações e fotografias no painel de gestão.
- Administração de utilizadores, barbearias e barbeiros, incluindo acessos, emails e fotografias.
- Importação de serviços entre barbearias e transferência de barbeiros, preservando o histórico.
- Remoção de barbeiros e barbearias com verificações de marcações futuras e preservação dos dados históricos.
- Estatísticas de faturação por mês, ano, serviço e barbeiro, e registo de atividade.
- Interface adaptada a computador e telemóvel, em português e inglês.

## Perfis de acesso

| Perfil | Acesso |
| --- | --- |
| Visitante | Serviços, equipa, localização e disponibilidade |
| Cliente | Marcações e histórico pessoal |
| Barbeiro | A sua agenda, clientes, diário, horários e ausências |
| Gestor | Gestão da barbearia, serviços, equipa, marcações e estatísticas |
| Administrador | Gestão global de utilizadores e barbearias, estatísticas e atividade |

## Acessos de demonstração

| Perfil | Nome | Email |
| --- | --- | --- |
| Administrador | Ana Ribeiro | admin@barberflow.test |
| Barbeiro | Carlos Azevedo | carlos@barberflow.test |
| Barbeiro | David Leite | david@barberflow.test |
| Barbeiro | Diogo Ferreira | df@barberflow.test |
| Barbeiro | Gabriel Couto | gabriel@barberflow.test |

**Palavra-passe destas contas:** `BarberFlow2026!`

São contas de demonstração da aplicação, não caixas de correio. A conta de administrador permite explorar a gestão na apresentação do trabalho.

## Tecnologias e publicação

| Camada | Tecnologia |
| --- | --- |
| Interface | Next.js, React, CSS e gráficos em SVG |
| API | Node.js e Express, com organização MVC |
| Base de dados online | TiDB Cloud Starter, compatível com MySQL |
| Acesso aos dados | mysql2 e consultas parametrizadas |
| Autenticação | bcrypt, sessões com cookies seguros e Google Identity Services |
| Alojamento | Netlify, para o frontend e a API |

## Base de dados e ficheiros

A base online contém **14 tabelas e 4 vistas**, com relações entre utilizadores, barbearias, barbeiros, serviços, horários, marcações, avaliações e diários de atendimento.

As alterações feitas no admin do site ficam guardadas no TiDB. As fotografias são persistidas na tabela `ficheiro_upload`; o projeto inclui também as imagens públicas e o vídeo de fundo otimizado. O site funciona sem depender do computador de desenvolvimento ou do servidor do ISEP.

O dump completo e atualizado é entregue separadamente em formato `.sql`. Representa os dados no momento da exportação. Credenciais da infraestrutura, sessões exportadas e backups privados ficam fora do repositório.

## Organização do projeto

```text
backend/    API, modelos, controladores, rotas, testes e fotografias
frontend/   Páginas, componentes, estilos, traduções e vídeo
sql/        Esquema, vistas, dados de demonstração e migrações
netlify/    Função que disponibiliza a API online
```

Os testes existentes foram preservados. A publicação foi verificada com testes de login, permissões, disponibilidade, gestão, estatísticas e persistência de fotografias. A recuperação de palavra-passe por email depende da configuração de um serviço de envio.
