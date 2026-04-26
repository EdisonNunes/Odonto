const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://postgres:RZIWi1KRM5gA3OzH@db.guyfmzfaykcnxvbplztv.supabase.co:5432/postgres' });
const sql = `
CREATE TABLE IF NOT EXISTS public.paciente_fotos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  paciente_id uuid REFERENCES public.pacientes(id) ON DELETE CASCADE,
  url text NOT NULL,
  descricao text,
  file_path text,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.paciente_fotos ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
      SELECT 1 FROM pg_policies WHERE tablename = 'paciente_fotos' AND policyname = 'Allow all actions for authenticated users'
  ) THEN
      CREATE POLICY "Allow all actions for authenticated users" ON public.paciente_fotos
          FOR ALL TO authenticated
          USING (true)
          WITH CHECK (true);
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES ('fotos_pacientes', 'fotos_pacientes', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Public Access fotos') THEN
    CREATE POLICY "Public Access fotos" ON storage.objects FOR SELECT TO public USING (bucket_id = 'fotos_pacientes');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Auth Insert fotos') THEN
    CREATE POLICY "Auth Insert fotos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'fotos_pacientes');
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Auth Delete fotos') THEN
    CREATE POLICY "Auth Delete fotos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'fotos_pacientes');
  END IF;
END $$;
`;

client.connect()
  .then(() => client.query(sql))
  .then(() => console.log('Banco de dados configurado com sucesso!'))
  .catch(err => console.error('Erro:', err))
  .finally(() => client.end());
