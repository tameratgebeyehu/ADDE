CREATE TABLE IF NOT EXISTS public.desktop_sessions (
    session_token UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'authenticated', 'expired')),
    authenticated_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    refresh_token TEXT,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '5 minutes'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.desktop_sessions ENABLE ROW LEVEL SECURITY;

-- Allow anonymous and authenticated users to insert pending sessions
CREATE POLICY "Anyone can insert desktop sessions"
ON public.desktop_sessions
FOR INSERT
WITH CHECK (true);

-- Allow anyone to read their own session token (by token)
CREATE POLICY "Anyone can read their own session"
ON public.desktop_sessions
FOR SELECT
USING (true);

-- Allow authenticated users to update their session (mobile app scanning)
CREATE POLICY "Authenticated users can update sessions"
ON public.desktop_sessions
FOR UPDATE
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.desktop_sessions;
