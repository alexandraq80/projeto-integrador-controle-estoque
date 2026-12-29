# FACULDADE GRAN
## Projeto Disciplina Projeto Integrador - Full Stack
Sistema de controle de estoque com Node.js, Express, SQLite e React.

## Requisitos
Node.js 22.13+ e npm.

## Executar
Abra dois terminais na pasta descompactada:

**Terminal 1**
```bash
cd backend
npm install
npm start
```
API: http://localhost:3000/api/health

**Terminal 2**
```bash
cd frontend
npm install
npm run dev
```
Abra o endereço exibido pelo Vite (normalmente http://localhost:5173).
O banco SQLite é criado automaticamente em `backend/estoque.db`.

## Funcionalidades
- CRUD de produtos e fornecedores
- CNPJ validado e único; código de barras único
- Mensagens de validação e erros
- Associação muitos-para-muitos entre produtos e fornecedores
- Consulta e desassociação de fornecedores
- Imagem opcional por URL (não há upload físico de arquivos nesta versão)

## API para testar no Insomnia
GET /api/health
GET, POST /api/fornecedores
GET, PUT, DELETE /api/fornecedores/:id
GET, POST /api/produtos
GET, PUT, DELETE /api/produtos/:id
GET /api/produtos/:id/fornecedores
POST /api/produtos/:id/fornecedores  JSON: {"fornecedorId":1}
DELETE /api/produtos/:id/fornecedores/:fornecedorId
GET /api/fornecedores/:id/produtos

## Testes manuais sugeridos
1. Cadastre fornecedor com CNPJ válido; repita o CNPJ e confira o erro.
2. Deixe campos obrigatórios vazios e confira as mensagens.
3. Cadastre produto com código de barras; repita o código.
4. Associe fornecedor e produto; repita associação e verifique o bloqueio.
5. Desassocie e confira a lista atualizada.
6. Edite e exclua cadastros e confira o resultado.

## Observações
Projeto acadêmico demonstrativo. Não inclui autenticação ou implantação em produção.
O código de barras é opcional no formulário, mas deve ser único quando informado.
O campo preço foi incluído porque a Fase 2 menciona preço.
