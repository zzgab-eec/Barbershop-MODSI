# Recuperação de palavra-passe

1. No Resend, adicionar e verificar o domínio `barberflow.pt`, configurando os registos DNS indicados pelo serviço.
2. Criar uma chave API com permissão de envio para esse domínio.
3. No `.env` da instalação que está a correr, preencher:

```dotenv
EMAIL_TRANSPORT=resend
EMAIL_FROM="BarberFlow <password@barberflow.pt>"
RESEND_API_KEY=preencher_com_a_chave_do_Resend
FRONTEND_URL=http://localhost:3000
```

4. Reiniciar o backend. Na página de login, escolher **Esqueci-me da palavra-passe** e indicar o email de uma conta ativa.
5. Abrir o email e definir/confirmar a nova palavra-passe. O link expira ao fim de 30 minutos, só pode ser usado uma vez e termina as sessões anteriores.

O endereço indicado tem de pertencer a uma conta do BarberFlow. Contas inexistentes ou inativas recebem a mesma resposta genérica. Se o envio falhar, é possível tentar novamente sem esperar pelo cooldown de um envio bem sucedido.

Para testes locais, pode usar-se explicitamente `EMAIL_TRANSPORT=file` em desenvolvimento: os emails ficam em `backend/outbox` e não são enviados. Esse modo não é permitido em produção.

Ao colocar o site online, atualizar `FRONTEND_URL` para o URL público HTTPS. Não publicar o `.env`, chaves API ou ficheiros de `backend/outbox` no GitHub.

Testes de integração (conta temporária, transporte Resend simulado): `node backend/testes/recuperacao.js`, a partir da raiz do projeto. É necessário o MySQL em execução e o esquema importado.

Documentação: https://resend.com/docs/dashboard/domains/introduction e https://resend.com/docs/dashboard/api-keys/introduction.
