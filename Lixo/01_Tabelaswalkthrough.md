# Finalização do Banco de Dados Supabase (Odonto)

Concluí a análise do seu aplicativo e a construção do esquema SQL otimizado para as suas necessidades de múltiplas clínicas e controle de acesso.

## O Que Foi Implementado

Criei um script SQL robusto que organiza o seu banco de dados da seguinte forma:

- **Isolamento por Clínica (Multi-tenant)**: Todas as tabelas agora possuem uma coluna `clinica_id`. Isso permite que você gerencie múltiplas clínicas no mesmo banco, garantindo que os dados nunca se misturem.
- **Níveis de Acesso (Roles)**:
  - `Administrador`: Acesso total, incluindo gestão financeira e de usuários.
  - `Operador`: Acesso operacional (agenda, pacientes, histórico), mas sem acesso ao módulo financeiro.
- **Segurança (RLS)**: As políticas de Row Level Security foram configuradas para que o Supabase filtre automaticamente os dados com base no usuário logado.

## Localização do Arquivo

O script final foi salvo no seu projeto em:
[schema.sql](file:///d:/_Programas/Odonto/supabase/schema.sql)

---

## Como Aplicar no Supabase

Siga estes passos para colocar o banco de dados em funcionamento:

1.  **Acesse o Painel do Supabase**: Vá para o seu projeto no portal do Supabase.
2.  **Abra o SQL Editor**: No menu lateral esquerdo, clique no ícone do console SQL.
3.  **Crie uma New Query**: Clique em "New Query".
4.  **Cole o Conteúdo**: Copie todo o conteúdo do arquivo `supabase/schema.sql` e cole no editor.
5.  **Execute**: Clique no botão "Run".

> [!IMPORTANT]
> **Primeiros Passos após a execução:**
> 1. Você precisará criar a primeira clínica na tabela `clinicas`.
> 2. Ao criar usuários no Supabase Auth, você deve inserir o `id` (UUID) dele na tabela `profiles`, vinculando-o ao `clinica_id` da clínica criada e definindo o `role`.

---

## Estrutura das Tabelas Criadas

| Tabela | Descrição | Restrição de Role |
| :--- | :--- | :--- |
| `clinicas` | Cadastro das clínicas do sistema. | Admin |
| `profiles` | Perfis de usuários com Role e Clínica. | Admin |
| `pacientes` | Cadastro central de pacientes. | Todos |
| `agendamentos` | Agenda de consultas e procedimentos. | Todos |
| `servicos` | Catálogo de preços e durações. | Todos |
| `financeiro` | Orçamentos e fluxos de caixa. | **Somente Admin** |
| `historico` | Prontuários e evolução clínica. | Todos |

> [!TIP]
> O campo de preço em `servicos` agora é do tipo `numeric`, o que permitirá que você faça somas e relatórios financeiros precisos no futuro através do código.

---

**Com o banco de dados configurado, o próximo passo seria integrar essas tabelas ao código do seu frontend. Se precisar de ajuda para configurar as queries ou o cliente do Supabase, estou à disposição!**
