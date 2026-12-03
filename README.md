# Gestão de Alunos — Univassouras

Aplicação web estática para gestão de alunos, organizada por curso e conectada ao Supabase.

## Estrutura baseada no arquivo Matriculados 2026.1.xlsx

A aba `BASE` foi identificada com as colunas:
- N° Inscrição
- Nome
- Universidade
- Curso
- Situação
- Telefone
- E-mail

As abas individuais dos cursos também apresentam dados complementares, como presença, RA, curso escolhido/origem, sexo, nascimento e PCD. O formulário do sistema contempla esses campos complementares quando disponíveis.

## Recursos do modelo
- Login por e-mail e senha via Supabase Auth.
- Painel com totais e distribuição por curso.
- Listagem, pesquisa e filtros de alunos.
- Cadastro, edição e exclusão de registros.
- Registro de comparecimento.
- Importação da aba `BASE` de arquivos Excel.
- Banco de dados online com políticas RLS.
- Interface responsiva para desktop e celular.

## 1. Configurar o Supabase
O projeto está preparado para usar o projeto Supabase já utilizado anteriormente:
`https://uzxtvcageowqmjvlyhdz.supabase.co`

1. Abra o projeto no Supabase.
2. Acesse **SQL Editor**.
3. Execute o arquivo `supabase_schema.sql`.
4. Em **Project Settings > API**, copie a chave `anon`/`publishable`.
5. Cole a chave em `config.js`, no campo `SUPABASE_ANON_KEY`.
6. Não use a chave `service_role` no navegador.

As tabelas deste sistema usam o prefixo `student_` para evitar conflito com tabelas de outros projetos que compartilhem o mesmo Supabase.

## 2. Criar o primeiro administrador
1. No Supabase, acesse **Authentication > Users** e crie o usuário.
2. Copie o UUID do usuário.
3. No SQL Editor, execute, substituindo o UUID:

```sql
insert into public.student_profiles (user_id, full_name, role)
values ('UUID-DO-USUARIO', 'Administrador', 'admin');
```

O sistema não oferece cadastro público. O administrador deve criar/convidar os usuários pelo Supabase Auth e atribuir perfil `admin` ou `staff` na tabela `student_profiles`.

## 3. Importar a planilha
1. Entre no site.
2. Acesse **Importar Excel**.
3. Selecione `Matriculados 2026.1.xlsx`.
4. O sistema localizará a aba `BASE`.
5. Confira a quantidade identificada e clique em **Importar para o banco**.

A importação utiliza a inscrição como identificador único. Com a opção de atualização ativada, uma inscrição já existente será atualizada; sem ela, duplicidades serão rejeitadas pelo banco.

## 4. Publicar no GitHub Pages
1. Crie um repositório no GitHub.
2. Envie `index.html`, `styles.css`, `config.js` e `app.js`.
3. Em **Settings > Pages**, escolha a branch principal e a pasta raiz.
4. Salve e aguarde a publicação.
5. No Supabase, em **Authentication > URL Configuration**, configure a URL publicada como Site URL e inclua-a em Redirect URLs.

Não é necessário usar Supabase CLI nem criar `supabase/config.json`.

## Segurança e dados pessoais
A planilha contém dados pessoais de alunos. Mantenha o repositório privado se houver qualquer dado real no código ou nos arquivos publicados. Este projeto não inclui a planilha nem dados de alunos no pacote. Use apenas a chave pública `anon`/`publishable` no frontend e mantenha RLS habilitado. A chave `service_role` nunca deve ser exposta no navegador.

## Observações do protótipo
- O modelo inicial importa os campos da aba `BASE`.
- Campos complementares podem ser preenchidos/editados no cadastro.
- A importação das abas individuais dos cursos não está automatizada nesta primeira versão.
- O dashboard e os indicadores refletem os registros existentes no banco.
