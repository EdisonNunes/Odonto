-- DADOS FICTÍCIOS PARA SISTEMA ODONTO (SEED)
-- Este arquivo foi corrigido para bater exatamente com os nomes de colunas do schema.sql

-- 1. Inserir Clínica de Exemplo
INSERT INTO public.clinicas (id, nome, logo_url)
VALUES ('d290f1ee-6c54-4b01-90e6-d701748f0851', 'Odonto Luxo & Saúde', 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=400')
ON CONFLICT (id) DO NOTHING;

-- 2. Inserir Serviços
INSERT INTO public.servicos (clinica_id, categoria, nome, descricao, preco, duracao, tag, featured)
VALUES 
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'geral', 'Limpeza Profilática', 'Remoção de tártaro e polimento profundo.', 250.00, '45 min', 'Essencial', false),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'orto', 'Invisalign Full', 'Sistema de alinhadores transparentes avançados.', 15000.00, 'Variável', 'Premium', true),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'estetica', 'Clareamento a Laser', 'Resultados imediatos em apenas uma sessão.', 1200.00, '90 min', 'Estético', false),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'geral', 'Restauração em Resina', 'Tratamento de cáries com material estético.', 380.00, '60 min', 'Clínico', false)
ON CONFLICT DO NOTHING;

-- 3. Inserir Pacientes
INSERT INTO public.pacientes (id, clinica_id, nome, email, telefone, idade, data_nascimento, tipo_sanguineo, endereco, ultima_visita)
VALUES 
('a1b2c3d4-e5f6-4a5b-bc6d-7e8f9a10b11c', 'd290f1ee-6c54-4b01-90e6-d701748f0851', 'Eleanor Vance', 'e.vance@clinic.com', '(11) 91234-5678', 28, '1998-04-18', 'O+', 'Rua Estética, 42, NY', NOW() - INTERVAL '12 days'),
('b2c3d4e5-f6a7-4b6c-cd7e-8f9a10b11c12', 'd290f1ee-6c54-4b01-90e6-d701748f0851', 'Julian Smith', 'j.smith@email.com', '(11) 98765-4321', 34, '1992-04-18', 'A+', 'Av. Paulista, 1000, SP', NOW() - INTERVAL '5 days'),
('c3d4e5f6-a7b8-4c9d-de0f-1a2b3c4d5e6f', 'd290f1ee-6c54-4b01-90e6-d701748f0851', 'Marina Silva', 'marina.s@site.com', '(21) 99999-8888', 22, '2004-04-18', 'AB-', 'Rua das Flores, 123, RJ', NOW() - INTERVAL '20 days')
ON CONFLICT DO NOTHING;

-- 4. Inserir Histórico Clínico
INSERT INTO public.historico_clinico (clinica_id, paciente_id, titulo, descricao, status, tipo, data)
VALUES 
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'a1b2c3d4-e5f6-4a5b-bc6d-7e8f9a10b11c', 'Consulta Inicial e Raios-X', 'Exame radiográfico panorâmico e sessão de planejamento.', 'Finalizado', 'Presencial', NOW() - INTERVAL '60 days'),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'a1b2c3d4-e5f6-4a5b-bc6d-7e8f9a10b11c', 'Limpeza Profilática e Flúor', 'Limpeza profunda e remoção de tártaro.', 'Finalizado', 'Presencial', NOW() - INTERVAL '30 days'),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'b2c3d4e5-f6a7-4b6c-cd7e-8f9a10b11c12', 'Extração de Siso', 'Procedimento cirúrgico realizado sem intercorrências.', 'Finalizado', 'Presencial', NOW() - INTERVAL '5 days')
ON CONFLICT DO NOTHING;

-- 5. Inserir Agendamentos
INSERT INTO public.agendamentos (clinica_id, paciente_id, tipo_consulta, data, horario, duracao, notas)
VALUES 
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'a1b2c3d4-e5f6-4a5b-bc6d-7e8f9a10b11c', 'Revisão', CURRENT_DATE + interval '5 days', '10:00:00', '30 min', 'Verificar cicatrização.'),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'b2c3d4e5-f6a7-4b6c-cd7e-8f9a10b11c12', 'Limpeza', CURRENT_DATE + interval '2 days', '14:00:00', '45 min', 'Paciente prefere bochecho suave.'),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'c3d4e5f6-a7b8-4c9d-de0f-1a2b3c4d5e6f', 'Consulta', CURRENT_DATE + interval '1 days', '09:00:00', '60 min', 'Avaliação para Invisalign.')
ON CONFLICT DO NOTHING;

-- 6. Inserir Financeiro
INSERT INTO public.financeiro (clinica_id, titulo, valor, status, tipo, data)
VALUES 
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'Receita Mensal - Abril', 142850.00, 'Auditado', 'Ganhos', NOW()),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'Gastos Operacionais - Abril', 58210.00, 'Auditado', 'Custos', NOW()),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'Compra de Insumos Ortodônticos', 12400.00, 'Revisão', 'Custos', NOW() - INTERVAL '2 hours'),
('d290f1ee-6c54-4b01-90e6-d701748f0851', 'Manutenção de Equipamento', 4250.00, 'Auditado', 'Custos', NOW() - INTERVAL '1 day')
ON CONFLICT DO NOTHING;
