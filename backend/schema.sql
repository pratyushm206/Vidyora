-- Vidyora's Supabase schema. Safe to run more than once; existing rows are preserved.
-- Supabase Auth owns credentials. public.users stores the app profile linked to auth.users.

CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    grade TEXT,
    academic_detail TEXT,
    subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    items_json JSONB NOT NULL,
    score INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    source TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL DEFAULT 0,
    storage_path TEXT,
    content TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Additive changes for tables that were created before Supabase Auth/storage integration.
ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS grade TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS academic_detail TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subjects JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.documents
    ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT NOT NULL DEFAULT 0;
ALTER TABLE public.documents
    ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE public.documents
    ADD COLUMN IF NOT EXISTS content TEXT;

-- Durable, per-user RAG index (MiniLM embeddings have 384 dimensions).
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;
CREATE TABLE IF NOT EXISTS public.document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    source TEXT NOT NULL,
    content TEXT NOT NULL,
    embedding extensions.vector(384) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.document_chunks
    ADD COLUMN IF NOT EXISTS document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS public.study_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    messages_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_quizzes_user_created ON public.quizzes(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_user_created ON public.documents(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_auth_user_id ON public.users(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_user_source ON public.document_chunks(user_id, source);
CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id ON public.document_chunks(document_id);
CREATE INDEX IF NOT EXISTS idx_study_conversations_user_updated ON public.study_conversations(user_id, updated_at DESC);

-- Create/update a profile whenever Supabase Auth creates an account. Legacy profile rows
-- are linked by email without deleting or replacing their existing IDs/data.
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.users (id, email, name, grade, academic_detail, subjects, auth_user_id)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
        NEW.raw_user_meta_data ->> 'grade',
        NEW.raw_user_meta_data ->> 'academic_detail',
        COALESCE(NEW.raw_user_meta_data -> 'subjects', '[]'::jsonb),
        NEW.id
    )
    ON CONFLICT (email) DO UPDATE
    SET auth_user_id = EXCLUDED.auth_user_id,
        name = COALESCE(NULLIF(public.users.name, ''), EXCLUDED.name),
        grade = COALESCE(public.users.grade, EXCLUDED.grade),
        academic_detail = COALESCE(public.users.academic_detail, EXCLUDED.academic_detail),
        subjects = CASE WHEN public.users.subjects = '[]'::jsonb THEN EXCLUDED.subjects ELSE public.users.subjects END;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_vidyora ON auth.users;
CREATE TRIGGER on_auth_user_created_vidyora
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_conversations ENABLE ROW LEVEL SECURITY;

-- Remove the permissive development policies previously attached to these tables.
DROP POLICY IF EXISTS "Allow all access to users" ON public.users;
DROP POLICY IF EXISTS "Allow all access to quizzes" ON public.quizzes;
DROP POLICY IF EXISTS "Allow all access to documents" ON public.documents;
DROP POLICY IF EXISTS "Allow all access to document_chunks" ON public.document_chunks;
DROP POLICY IF EXISTS "Allow all access to study_conversations" ON public.study_conversations;

DROP POLICY IF EXISTS "Vidyora users can read own profile" ON public.users;
CREATE POLICY "Vidyora users can read own profile" ON public.users
    FOR SELECT TO authenticated USING (auth_user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Vidyora users can update own profile" ON public.users;
CREATE POLICY "Vidyora users can update own profile" ON public.users
    FOR UPDATE TO authenticated
    USING (auth_user_id = (SELECT auth.uid()))
    WITH CHECK (auth_user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Vidyora users can read own quizzes" ON public.quizzes;
CREATE POLICY "Vidyora users can read own quizzes" ON public.quizzes
    FOR SELECT TO authenticated
    USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Vidyora users can insert own quizzes" ON public.quizzes;
CREATE POLICY "Vidyora users can insert own quizzes" ON public.quizzes
    FOR INSERT TO authenticated
    WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Vidyora users can delete own quizzes" ON public.quizzes;
CREATE POLICY "Vidyora users can delete own quizzes" ON public.quizzes
    FOR DELETE TO authenticated
    USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Vidyora users can read own documents" ON public.documents;
CREATE POLICY "Vidyora users can read own documents" ON public.documents
    FOR SELECT TO authenticated
    USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Vidyora users can insert own documents" ON public.documents;
CREATE POLICY "Vidyora users can insert own documents" ON public.documents
    FOR INSERT TO authenticated
    WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Vidyora users can update own documents" ON public.documents;
CREATE POLICY "Vidyora users can update own documents" ON public.documents
    FOR UPDATE TO authenticated
    USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())))
    WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Vidyora users can delete own documents" ON public.documents;
CREATE POLICY "Vidyora users can delete own documents" ON public.documents
    FOR DELETE TO authenticated
    USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Vidyora users can read own document chunks" ON public.document_chunks;
CREATE POLICY "Vidyora users can read own document chunks" ON public.document_chunks
    FOR SELECT TO authenticated
    USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Vidyora users can insert own document chunks" ON public.document_chunks;
CREATE POLICY "Vidyora users can insert own document chunks" ON public.document_chunks
    FOR INSERT TO authenticated
    WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));
DROP POLICY IF EXISTS "Vidyora users can delete own document chunks" ON public.document_chunks;
CREATE POLICY "Vidyora users can delete own document chunks" ON public.document_chunks
    FOR DELETE TO authenticated
    USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Vidyora users can manage own conversations" ON public.study_conversations;
CREATE POLICY "Vidyora users can manage own conversations" ON public.study_conversations
    FOR ALL TO authenticated
    USING (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())))
    WITH CHECK (user_id IN (SELECT id FROM public.users WHERE auth_user_id = (SELECT auth.uid())));
