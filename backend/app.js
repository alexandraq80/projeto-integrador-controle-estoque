const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json({limit:'1mb'}));
const db = new Database(path.join(__dirname,'estoque.db'));
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS fornecedores (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, cnpj TEXT NOT NULL UNIQUE, endereco TEXT NOT NULL, telefone TEXT NOT NULL, email TEXT NOT NULL, contato TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS produtos (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, codigo TEXT UNIQUE, descricao TEXT NOT NULL, quantidade INTEGER NOT NULL DEFAULT 0 CHECK(quantidade >= 0), categoria TEXT NOT NULL, validade TEXT, imagem TEXT, preco REAL NOT NULL DEFAULT 0 CHECK(preco >= 0));
CREATE TABLE IF NOT EXISTS associacoes (produto_id INTEGER NOT NULL REFERENCES produtos(id) ON DELETE CASCADE, fornecedor_id INTEGER NOT NULL REFERENCES fornecedores(id) ON DELETE CASCADE, PRIMARY KEY(produto_id, fornecedor_id));`);
const sendError=(res,message,status=400,fields={})=>res.status(status).json({error:message,fields});
const digits=v=>String(v??'').replace(/\D/g,'');
function validCnpj(v){const n=digits(v);if(n.length!==14||/^(\d)\1+$/.test(n))return false;const check=len=>{let sum=0,weight=len-7;for(let i=0;i<len;i++){sum+=Number(n[i])*weight--;if(weight<2)weight=9;}const r=sum%11;return r<2?0:11-r;};return check(12)===Number(n[12])&&check(13)===Number(n[13]);}
const text=v=>typeof v==='string'?v.trim():'';
function fornecedorData(body){const v={nome:text(body.nome),cnpj:digits(body.cnpj),endereco:text(body.endereco),telefone:text(body.telefone),email:text(body.email),contato:text(body.contato)};const e={};for(const k of ['nome','endereco','telefone','email','contato'])if(!v[k])e[k]='Campo obrigatório';if(!validCnpj(v.cnpj))e.cnpj='Informe um CNPJ válido';if(v.telefone&&digits(v.telefone).length<10)e.telefone='Telefone inválido';if(v.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))e.email='E-mail inválido';return {v,e};}
function produtoData(body){const v={nome:text(body.nome),codigo:digits(body.codigo)||null,descricao:text(body.descricao),quantidade:Number(body.quantidade??0),categoria:text(body.categoria),validade:text(body.validade)||null,imagem:text(body.imagem)||null,preco:Number(body.preco??0)};const e={};for(const k of ['nome','descricao','categoria'])if(!v[k])e[k]='Campo obrigatório';if(!Number.isSafeInteger(v.quantidade)||v.quantidade<0)e.quantidade='Informe uma quantidade inteira não negativa';if(!Number.isFinite(v.preco)||v.preco<0)e.preco='Informe um preço válido';if(v.codigo&&v.codigo.length>30)e.codigo='Código muito longo';if(v.validade&&!/^\d{4}-\d{2}-\d{2}$/.test(v.validade))e.validade='Data inválida';if(v.imagem&&!/^https?:\/\//i.test(v.imagem))e.imagem='Use uma URL http(s)';return {v,e};}
const exists=(table,id)=>db.prepare(`SELECT id FROM ${table} WHERE id=?`).get(id);
const idOf=v=>Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):0;
app.get('/api/health',(req,res)=>res.json({status:'ok'}));
function crud(route,table,fields,validate,duplicateField,duplicateMessage,successMessage){
 app.get('/api/'+route,(req,res)=>res.json(db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all()));
 app.get('/api/'+route+'/:id',(req,res)=>{const row=db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(idOf(req.params.id));return row?res.json(row):sendError(res,'Registro não encontrado',404);});
 const save=(isUpdate)=>(req,res)=>{const id=idOf(req.params.id);if(isUpdate&&!exists(table,id))return sendError(res,'Registro não encontrado',404);const {v,e}=validate(req.body||{});if(Object.keys(e).length)return sendError(res,'Verifique os campos informados',400,e);if(v[duplicateField]&&db.prepare(`SELECT id FROM ${table} WHERE ${duplicateField}=? AND id<>?`).get(v[duplicateField],isUpdate?id:0))return sendError(res,duplicateMessage,409,{[duplicateField]:duplicateMessage});const values=fields.map(k=>v[k]);try{if(isUpdate){db.prepare(`UPDATE ${table} SET ${fields.map(k=>k+'=?').join(',')} WHERE id=?`).run(...values,id);return res.json({message:'Registro atualizado com sucesso!',item:db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(id)});}const result=db.prepare(`INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(()=>'?').join(',')})`).run(...values);return res.status(201).json({message:successMessage,item:db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(result.lastInsertRowid)});}catch(err){console.error(err);return sendError(res,'Não foi possível salvar o registro',500);}};
 app.post('/api/'+route,save(false));app.put('/api/'+route+'/:id',save(true));
 app.delete('/api/'+route+'/:id',(req,res)=>{const result=db.prepare(`DELETE FROM ${table} WHERE id=?`).run(idOf(req.params.id));return result.changes?res.json({message:'Registro excluído com sucesso!'}):sendError(res,'Registro não encontrado',404);});
}
crud('fornecedores','fornecedores',['nome','cnpj','endereco','telefone','email','contato'],fornecedorData,'cnpj','Fornecedor com esse CNPJ já está cadastrado!','Fornecedor cadastrado com sucesso!');
crud('produtos','produtos',['nome','codigo','descricao','quantidade','categoria','validade','imagem','preco'],produtoData,'codigo','Produto com este código de barras já está cadastrado!','Produto cadastrado com sucesso!');
app.get('/api/produtos/:id/fornecedores',(req,res)=>{const id=idOf(req.params.id);if(!exists('produtos',id))return sendError(res,'Produto não encontrado',404);res.json(db.prepare('SELECT f.* FROM fornecedores f JOIN associacoes a ON a.fornecedor_id=f.id WHERE a.produto_id=? ORDER BY f.nome').all(id));});
app.get('/api/fornecedores/:id/produtos',(req,res)=>{const id=idOf(req.params.id);if(!exists('fornecedores',id))return sendError(res,'Fornecedor não encontrado',404);res.json(db.prepare('SELECT p.* FROM produtos p JOIN associacoes a ON a.produto_id=p.id WHERE a.fornecedor_id=? ORDER BY p.nome').all(id));});
app.post('/api/produtos/:id/fornecedores',(req,res)=>{const p=idOf(req.params.id),f=idOf(req.body?.fornecedorId);if(!exists('produtos',p)||!exists('fornecedores',f))return sendError(res,'Produto ou fornecedor não encontrado',404);if(db.prepare('SELECT 1 FROM associacoes WHERE produto_id=? AND fornecedor_id=?').get(p,f))return sendError(res,'Fornecedor já está associado a este produto!',409);db.prepare('INSERT INTO associacoes (produto_id,fornecedor_id) VALUES (?,?)').run(p,f);res.status(201).json({message:'Fornecedor associado com sucesso ao produto!'});});
app.delete('/api/produtos/:id/fornecedores/:fornecedorId',(req,res)=>{const result=db.prepare('DELETE FROM associacoes WHERE produto_id=? AND fornecedor_id=?').run(idOf(req.params.id),idOf(req.params.fornecedorId));return result.changes?res.json({message:'Fornecedor desassociado com sucesso!'}):sendError(res,'Associação não encontrada',404);});
app.use((err,req,res,next)=>{console.error(err);sendError(res,'Erro interno',500);});
app.listen(3000,()=>console.log('API disponível em http://localhost:3000'));
