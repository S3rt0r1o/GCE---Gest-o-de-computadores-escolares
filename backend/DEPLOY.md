# Deploy no Render.com

## Passo 1: Preparar GitHub

1. Faça push do código para GitHub:
```bash
git add .
git commit -m "Add backend setup"
git push origin backend-setup
```

2. Crie um Pull Request ou merge para `main`

## Passo 2: Criar Conta no Render

1. Acesse https://render.com
2. Clique em "Sign up"
3. Use sua conta GitHub
4. Autorize o Render a acessar seus repositórios

## Passo 3: Criar Database PostgreSQL

1. No dashboard do Render, clique em "+ New"
2. Selecione "PostgreSQL"
3. Configure:
   - **Name:** `gce-db`
   - **Database:** `gce_db`
   - **User:** `postgres`
   - **Region:** São Paulo (ou mais próximo)
   - **Plan:** Free (0.07 USD/dia)
4. Clique em "Create Database"
5. **IMPORTANTE:** Copie a "Internal Database URL"

Exemplo:
```
postgres://user:password@dpg-xxx.render.internal:5432/gce_db
```

## Passo 4: Executar SQL no Banco

1. Clique no banco de dados criado
2. Vá para "Connect" > "External Database URL"
3. Use uma ferramenta como DBeaver ou psql:
```bash
psql "postgresql://user:password@xxx.render.com:5432/gce_db" < backend/database.sql
```

Ou copie o conteúdo de `database.sql` no Render Console.

## Passo 5: Criar Web Service

1. No dashboard, clique em "+ New"
2. Selecione "Web Service"
3. Conecte seu repositório GitHub
4. Configure:
   - **Name:** `gce-api`
   - **Branch:** `main`
   - **Runtime:** Node
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Plan:** Free
5. Clique em "Advanced" e adicione variáveis de ambiente:

```
DB_USER=postgres
DB_PASSWORD=<sua_senha_do_postgres>
DB_HOST=<seu_database_render_host>
DB_PORT=5432
DB_NAME=gce_db
JWT_SECRET=sua_chave_secreta_super_segura_2024
PORT=3000
NODE_ENV=production
```

6. Clique em "Create Web Service"

## Passo 6: Aguardar Deploy

- Espere 2-3 minutos
- Você verá uma URL como: `https://gce-api.render.com`
- Teste: `https://gce-api.render.com/api/health`

## Passo 7: Atualizar Frontend

No seu `app.js`, mude:

```javascript
// De:
const API_URL = 'http://localhost:3000';

// Para:
const API_URL = 'https://gce-api.render.com';
```

Ou melhor ainda, use uma variável de ambiente:

```javascript
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';
```

## Troubleshooting

### Erro: "FATAL: password authentication failed"
- Verifique se `DB_PASSWORD` está correto no Render
- Confirme que a Database URL está copiada corretamente

### API não conecta ao banco
- Verifique se o banco está ativo (status "Available")
- Confirme todas as variáveis de ambiente no Web Service

### "Database connection timeout"
- Use a URL do banco sem `sslmode=require` primeiro
- Se precisar SSL, adicione ao final: `?sslmode=require`

### Deploy não inicia
- Veja os logs no Render dashboard
- Confirme que `npm start` existe em `package.json`

## Próximos Passos

1. Deploy do Frontend no Vercel ou Netlify
2. Configurar domínio customizado
3. Adicionar variáveis de ambiente no Frontend
4. Migrar dados do localStorage para a API
