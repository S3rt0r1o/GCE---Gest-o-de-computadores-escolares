# GCE Backend - API Express + PostgreSQL

## Setup Local

### 1. Instalar dependências
```bash
cd backend
npm install
```

### 2. Configurar banco de dados

#### PostgreSQL local:
```bash
# Criar banco de dados
sudo -u postgres psql
CREATE DATABASE gce_db;
\c gce_db
```

Depois rodar o arquivo `database.sql`:
```bash
sudo -u postgres psql gce_db < database.sql
```

### 3. Configurar variáveis de ambiente

Copie `.env.example` para `.env` e configure:
```bash
cp .env.example .env
```

Edite `.env` com suas credenciais PostgreSQL:
```
DB_USER=seu_usuario
DB_PASSWORD=sua_senha
DB_HOST=localhost
DB_PORT=5432
DB_NAME=gce_db
JWT_SECRET=sua_chave_secreta_aqui
PORT=3000
```

### 4. Rodar servidor

**Desenvolvimento (com auto-reload):**
```bash
npm run dev
```

**Produção:**
```bash
npm start
```

Você verá:
```
✅ Servidor rodando em porta 3000
📍 URL: http://localhost:3000
```

## Endpoints da API

### Autenticação
- `POST /api/login` - Fazer login
- `POST /api/users` - Registrar novo usuário

### Usuários (requer token)
- `GET /api/users` - Listar todos os usuários
- `PUT /api/users/:id` - Atualizar usuário
- `DELETE /api/users/:id` - Deletar usuário

### Empréstimos (requer token)
- `POST /api/loans` - Criar novo empréstimo
- `GET /api/loans` - Listar todos os empréstimos
- `GET /api/loans/user/:user_id` - Empréstimos de um usuário
- `PUT /api/loans/:id/return` - Marcar como devolvido

### Inventário
- `GET /api/inventory` - Ver disponibilidade por modelo

### Health
- `GET /api/health` - Verificar status da API

## Deploy no Render

Veja instruções em `DEPLOY.md`
