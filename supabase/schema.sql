-- SCHEMA PARA SISTEMA ODONTO (MULTI-TENANT)
-- Este script cria as tabelas necessárias no Supabase para suportar múltiplas clínicas e controle de acesso por papéis.

-- Habilitar a extensão para UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 0. GERENCIAMENTO DE CLÍNICAS E USUÁRIOS
-- ==========================================

-- Tabela de Clínicas (Tenants)
CREATE TABLE IF NOT EXISTS public.clinicas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome TEXT NOT NULL,
    logo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enum para Roles de Acesso
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('Administrador', 'Operador');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Tabela de Perfis de Usuário (Estende auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    clinica_id UUID REFERENCES public.clinicas(id) ON DELETE CASCADE,
    role user_role DEFAULT 'Operador',
    nome TEXT,
    apelido TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 1. MÓDULO DE PACIENTES
-- ==========================================

CREATE TABLE IF NOT EXISTS public.pacientes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinica_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    email TEXT,
    telefone TEXT,
    idade INTEGER,
    data_nascimento DATE,
    tipo_sanguineo TEXT,
    endereco TEXT,
    ultima_visita TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prontuário Evolutivo (Histórico)
CREATE TABLE IF NOT EXISTS public.historico_clinico (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinica_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    paciente_id UUID REFERENCES public.pacientes(id) ON DELETE CASCADE,
    data TIMESTAMPTZ DEFAULT NOW(),
    titulo TEXT NOT NULL,
    descricao TEXT,
    status TEXT, -- Ex: 'Finalizado', 'Em Andamento', 'Revisão'
    tipo TEXT,   -- Ex: 'Presencial', 'Telemetria', 'Emergência'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 2. MÓDULO DE AGENDA
-- ==========================================

CREATE TABLE IF NOT EXISTS public.agendamentos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinica_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    paciente_id UUID REFERENCES public.pacientes(id) ON DELETE CASCADE,
    tipo_consulta TEXT NOT NULL,
    data DATE NOT NULL,
    horario TIME NOT NULL,
    duracao TEXT,
    notas TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 3. MÓDULO DE SERVIÇOS E CATÁLOGO
-- ==========================================

CREATE TABLE IF NOT EXISTS public.servicos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinica_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    categoria TEXT NOT NULL,
    nome TEXT NOT NULL,
    descricao TEXT,
    preco NUMERIC(15, 2),
    duracao TEXT,
    tag TEXT,
    featured BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 4. MÓDULO FINANCEIRO
-- ==========================================

CREATE TABLE IF NOT EXISTS public.financeiro (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinica_id UUID NOT NULL REFERENCES public.clinicas(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    valor NUMERIC(15, 2),
    status TEXT,
    tipo TEXT, -- 'Ganhos', 'Custos', 'Fluxo Mensal', etc.
    data TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 5. SEGURANÇA (ROW LEVEL SECURITY)
-- ==========================================

ALTER TABLE public.clinicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pacientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_clinico ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financeiro ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS

-- Clínicas: Usuários veem apenas sua própria clínica
CREATE POLICY "Usuários veem sua clínica" ON public.clinicas
    FOR SELECT USING (id IN (SELECT clinica_id FROM public.profiles WHERE id = auth.uid()));

-- Perfis: Visualização por clínica, Edição apenas por Admins
CREATE POLICY "Usuários veem seu próprio perfil" ON public.profiles
    FOR SELECT USING (id = auth.uid());

CREATE POLICY "Visualização por clínica" ON public.profiles
    FOR SELECT USING (
        clinica_id IN (
            SELECT p.clinica_id 
            FROM public.profiles p 
            WHERE p.id = auth.uid()
        )
    );

CREATE POLICY "Admins gerenciam perfis" ON public.profiles
    FOR ALL USING (
        clinica_id IN (
            SELECT p.clinica_id 
            FROM public.profiles p 
            WHERE p.id = auth.uid()
        ) AND
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Administrador'
    );

-- Pacientes: Isolamento por clínica
CREATE POLICY "Pacientes por clínica" ON public.pacientes
    FOR ALL USING (clinica_id IN (SELECT clinica_id FROM public.profiles WHERE id = auth.uid()));

-- Histórico: Isolamento por clínica
CREATE POLICY "Histórico por clínica" ON public.historico_clinico
    FOR ALL USING (clinica_id IN (SELECT clinica_id FROM public.profiles WHERE id = auth.uid()));

-- Agenda: Isolamento por clínica
CREATE POLICY "Agenda por clínica" ON public.agendamentos
    FOR ALL USING (clinica_id IN (SELECT clinica_id FROM public.profiles WHERE id = auth.uid()));

-- Serviços: Isolamento por clínica (Todos os funcionários veem/editam o catálogo)
CREATE POLICY "Serviços por clínica" ON public.servicos
    FOR ALL USING (clinica_id IN (SELECT clinica_id FROM public.profiles WHERE id = auth.uid()));

-- Financeiro: Restrito a Administradores da clínica
CREATE POLICY "Financeiro restrito a Admins" ON public.financeiro
    FOR ALL USING (
        clinica_id IN (SELECT clinica_id FROM public.profiles WHERE id = auth.uid()) AND
        (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'Administrador'
    );

-- ==========================================
-- 6. TRIGGERS E FUNÇÕES AUXILIARES
-- ==========================================

-- Função para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ language 'plpgsql';

-- Aplicação de Triggers de tempo
CREATE TRIGGER update_clinicas_updated_at BEFORE UPDATE ON public.clinicas FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_pacientes_updated_at BEFORE UPDATE ON public.pacientes FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_agendamentos_updated_at BEFORE UPDATE ON public.agendamentos FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- LOG DE CRIAÇÃO: Script formatado e verificado para Supabase SQL Editor.
