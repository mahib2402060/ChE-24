-- ClassHub CR Initial Schema
-- Strict RLS, explicit GRANTs, indexes, and Realtime publication

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. CR Admins table (links to Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.cr_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  role text NOT NULL DEFAULT 'cr' CHECK (role IN ('cr', 'co_cr')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Single-row Class Settings
CREATE TABLE IF NOT EXISTS public.class_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  app_name text NOT NULL DEFAULT 'ClassHub CR',
  class_name text NOT NULL DEFAULT 'Batch 22 · Section A',
  department text NOT NULL DEFAULT 'Department of CSE',
  semester text NOT NULL DEFAULT 'Spring 2027',
  cr_name text NOT NULL DEFAULT 'Class Representative',
  cr_contact text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Notices Arena
CREATE TABLE IF NOT EXISTS public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  category text NOT NULL DEFAULT 'general' CHECK (category IN ('urgent', 'academic', 'exam', 'event', 'general')),
  course_code text,
  is_pinned boolean NOT NULL DEFAULT false,
  posted_by text NOT NULL DEFAULT 'CR',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Class Routine
CREATE TABLE IF NOT EXISTS public.class_routine (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  course_code text NOT NULL,
  course_title text NOT NULL,
  instructor text NOT NULL DEFAULT '',
  room text NOT NULL DEFAULT '',
  class_type text NOT NULL DEFAULT 'lecture' CHECK (class_type IN ('lecture', 'lab', 'tutorial')),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'rescheduled', 'cancelled')),
  note text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. CT Routine / Updates
CREATE TABLE IF NOT EXISTS public.ct_routine (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_code text NOT NULL,
  course_title text NOT NULL,
  ct_label text NOT NULL DEFAULT 'CT-1',
  exam_date date NOT NULL,
  exam_time text NOT NULL DEFAULT '10:00 AM',
  room text NOT NULL DEFAULT '',
  syllabus text NOT NULL DEFAULT '',
  marks integer,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'updated', 'postponed', 'completed')),
  update_note text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Resource Arena
CREATE TABLE IF NOT EXISTS public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_code text NOT NULL,
  title text NOT NULL,
  description text,
  resource_type text NOT NULL DEFAULT 'notes' CHECK (resource_type IN ('slides', 'notes', 'pdf', 'book', 'video', 'drive', 'code')),
  url text NOT NULL,
  uploaded_by text NOT NULL DEFAULT 'CR',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Assignments & Deadlines
CREATE TABLE IF NOT EXISTS public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_code text NOT NULL,
  title text NOT NULL,
  description text,
  due_at timestamptz NOT NULL,
  submission_url text,
  submission_mode text NOT NULL DEFAULT 'Google Classroom',
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('high', 'normal', 'low')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Faculty & Course Directory
CREATE TABLE IF NOT EXISTS public.faculty (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_code text NOT NULL,
  course_title text NOT NULL,
  credits numeric(3,1) NOT NULL DEFAULT 3.0,
  teacher_name text NOT NULL,
  designation text NOT NULL DEFAULT 'Faculty',
  email text,
  phone text,
  room text,
  office_hours text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Quick Links
CREATE TABLE IF NOT EXISTS public.quick_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  url text NOT NULL,
  category text NOT NULL DEFAULT 'other' CHECK (category IN ('group', 'drive', 'classroom', 'portal', 'other')),
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Class Polls
CREATE TABLE IF NOT EXISTS public.polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  closes_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.poll_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES public.poll_options(id) ON DELETE CASCADE,
  voter_token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (poll_id, voter_token)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_notices_pinned_created ON public.notices (is_pinned DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_class_routine_day_time ON public.class_routine (day_of_week, start_time);
CREATE INDEX IF NOT EXISTS idx_ct_routine_date ON public.ct_routine (exam_date ASC);
CREATE INDEX IF NOT EXISTS idx_resources_course_created ON public.resources (course_code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assignments_due ON public.assignments (due_at ASC);
CREATE INDEX IF NOT EXISTS idx_quick_links_sort ON public.quick_links (sort_order ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_poll_options_poll ON public.poll_options (poll_id, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_poll_votes_poll ON public.poll_votes (poll_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_option ON public.poll_votes (option_id);

-- Updated_at trigger helper (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_class_settings_updated_at ON public.class_settings;
CREATE TRIGGER trg_class_settings_updated_at
  BEFORE UPDATE ON public.class_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_notices_updated_at ON public.notices;
CREATE TRIGGER trg_notices_updated_at
  BEFORE UPDATE ON public.notices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_class_routine_updated_at ON public.class_routine;
CREATE TRIGGER trg_class_routine_updated_at
  BEFORE UPDATE ON public.class_routine
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ct_routine_updated_at ON public.ct_routine;
CREATE TRIGGER trg_ct_routine_updated_at
  BEFORE UPDATE ON public.ct_routine
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_assignments_updated_at ON public.assignments;
CREATE TRIGGER trg_assignments_updated_at
  BEFORE UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS on all tables
ALTER TABLE public.cr_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_routine ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ct_routine ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;

-- Explicit GRANTs for Data API exposure
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.cr_admins TO authenticated;
REVOKE ALL ON public.cr_admins FROM anon;

GRANT SELECT ON public.class_settings, public.notices, public.class_routine,
  public.ct_routine, public.resources, public.assignments, public.faculty,
  public.quick_links, public.polls, public.poll_options, public.poll_votes
  TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.class_settings, public.notices,
  public.class_routine, public.ct_routine, public.resources, public.assignments,
  public.faculty, public.quick_links, public.polls, public.poll_options
  TO authenticated;

GRANT INSERT ON public.poll_votes TO anon, authenticated;
GRANT DELETE ON public.poll_votes TO authenticated;

-- RLS Policies: cr_admins
CREATE POLICY "cr_admins_select_self" ON public.cr_admins
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- RLS Policies: class_settings
CREATE POLICY "class_settings_select_all" ON public.class_settings
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "class_settings_insert_cr" ON public.class_settings
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "class_settings_update_cr" ON public.class_settings
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "class_settings_delete_cr" ON public.class_settings
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: notices
CREATE POLICY "notices_select_all" ON public.notices
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "notices_insert_cr" ON public.notices
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "notices_update_cr" ON public.notices
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "notices_delete_cr" ON public.notices
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: class_routine
CREATE POLICY "class_routine_select_all" ON public.class_routine
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "class_routine_insert_cr" ON public.class_routine
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "class_routine_update_cr" ON public.class_routine
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "class_routine_delete_cr" ON public.class_routine
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: ct_routine
CREATE POLICY "ct_routine_select_all" ON public.ct_routine
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "ct_routine_insert_cr" ON public.ct_routine
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "ct_routine_update_cr" ON public.ct_routine
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "ct_routine_delete_cr" ON public.ct_routine
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: resources
CREATE POLICY "resources_select_all" ON public.resources
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "resources_insert_cr" ON public.resources
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "resources_update_cr" ON public.resources
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "resources_delete_cr" ON public.resources
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: assignments
CREATE POLICY "assignments_select_all" ON public.assignments
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "assignments_insert_cr" ON public.assignments
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "assignments_update_cr" ON public.assignments
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "assignments_delete_cr" ON public.assignments
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: faculty
CREATE POLICY "faculty_select_all" ON public.faculty
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "faculty_insert_cr" ON public.faculty
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "faculty_update_cr" ON public.faculty
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "faculty_delete_cr" ON public.faculty
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: quick_links
CREATE POLICY "quick_links_select_all" ON public.quick_links
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "quick_links_insert_cr" ON public.quick_links
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "quick_links_update_cr" ON public.quick_links
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "quick_links_delete_cr" ON public.quick_links
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: polls
CREATE POLICY "polls_select_all" ON public.polls
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "polls_insert_cr" ON public.polls
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "polls_update_cr" ON public.polls
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "polls_delete_cr" ON public.polls
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: poll_options
CREATE POLICY "poll_options_select_all" ON public.poll_options
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "poll_options_insert_cr" ON public.poll_options
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "poll_options_update_cr" ON public.poll_options
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));
CREATE POLICY "poll_options_delete_cr" ON public.poll_options
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- RLS Policies: poll_votes
CREATE POLICY "poll_votes_select_all" ON public.poll_votes
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "poll_votes_insert_vote" ON public.poll_votes
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    length(voter_token) >= 16
    AND EXISTS (
      SELECT 1 FROM public.polls p
      WHERE p.id = poll_id AND p.is_active = true
    )
    AND EXISTS (
      SELECT 1 FROM public.poll_options o
      WHERE o.id = option_id AND o.poll_id = poll_votes.poll_id
    )
  );
CREATE POLICY "poll_votes_delete_cr" ON public.poll_votes
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

-- Enable Supabase Realtime on content tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'class_settings',
    'notices',
    'class_routine',
    'ct_routine',
    'resources',
    'assignments',
    'faculty',
    'quick_links',
    'polls',
    'poll_options',
    'poll_votes'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;
