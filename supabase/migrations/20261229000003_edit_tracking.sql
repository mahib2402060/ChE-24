-- Add edit attribution columns, auto-stamping triggers, and edit_history table

ALTER TABLE public.class_settings ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';
ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';
ALTER TABLE public.class_routine ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';
ALTER TABLE public.ct_routine ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';
ALTER TABLE public.resources ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.resources ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';
ALTER TABLE public.assignments ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';
ALTER TABLE public.faculty ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.faculty ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';
ALTER TABLE public.quick_links ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.quick_links ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';
ALTER TABLE public.polls ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.polls ADD COLUMN IF NOT EXISTS updated_by text NOT NULL DEFAULT 'CR 1';

-- Normalize existing seed author labels to CR 1
UPDATE public.notices SET posted_by = 'CR 1', updated_by = 'CR 1' WHERE posted_by IN ('CR', 'Class Representative');
UPDATE public.resources SET uploaded_by = 'CR 1', updated_by = 'CR 1' WHERE uploaded_by IN ('CR', 'Class Representative');

-- Ensure updated_at triggers exist on newly tracked tables
DROP TRIGGER IF EXISTS trg_resources_updated_at ON public.resources;
CREATE TRIGGER trg_resources_updated_at BEFORE UPDATE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_faculty_updated_at ON public.faculty;
CREATE TRIGGER trg_faculty_updated_at BEFORE UPDATE ON public.faculty FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_quick_links_updated_at ON public.quick_links;
CREATE TRIGGER trg_quick_links_updated_at BEFORE UPDATE ON public.quick_links FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_polls_updated_at ON public.polls;
CREATE TRIGGER trg_polls_updated_at BEFORE UPDATE ON public.polls FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Allow each CR to update their own display_name only
GRANT UPDATE (display_name) ON public.cr_admins TO authenticated;
DROP POLICY IF EXISTS "cr_admins_update_self" ON public.cr_admins;
CREATE POLICY "cr_admins_update_self" ON public.cr_admins
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Auto-stamp updated_by from authenticated CR's display_name (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.stamp_cr_editor()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  editor_name text;
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL THEN
    SELECT display_name INTO editor_name
    FROM public.cr_admins
    WHERE user_id = (SELECT auth.uid());
    IF editor_name IS NOT NULL THEN
      NEW.updated_by := editor_name;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.stamp_notice_author()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  editor_name text;
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL THEN
    SELECT display_name INTO editor_name
    FROM public.cr_admins
    WHERE user_id = (SELECT auth.uid());
    IF editor_name IS NOT NULL THEN
      NEW.posted_by := editor_name;
      NEW.updated_by := editor_name;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.stamp_resource_uploader()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  editor_name text;
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL THEN
    SELECT display_name INTO editor_name
    FROM public.cr_admins
    WHERE user_id = (SELECT auth.uid());
    IF editor_name IS NOT NULL THEN
      NEW.uploaded_by := editor_name;
      NEW.updated_by := editor_name;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_class_settings_editor ON public.class_settings;
CREATE TRIGGER trg_class_settings_editor BEFORE INSERT OR UPDATE ON public.class_settings FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();
DROP TRIGGER IF EXISTS trg_notices_editor ON public.notices;
CREATE TRIGGER trg_notices_editor BEFORE INSERT OR UPDATE ON public.notices FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();
DROP TRIGGER IF EXISTS trg_notices_author ON public.notices;
CREATE TRIGGER trg_notices_author BEFORE INSERT ON public.notices FOR EACH ROW EXECUTE FUNCTION public.stamp_notice_author();
DROP TRIGGER IF EXISTS trg_class_routine_editor ON public.class_routine;
CREATE TRIGGER trg_class_routine_editor BEFORE INSERT OR UPDATE ON public.class_routine FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();
DROP TRIGGER IF EXISTS trg_ct_routine_editor ON public.ct_routine;
CREATE TRIGGER trg_ct_routine_editor BEFORE INSERT OR UPDATE ON public.ct_routine FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();
DROP TRIGGER IF EXISTS trg_resources_editor ON public.resources;
CREATE TRIGGER trg_resources_editor BEFORE INSERT OR UPDATE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();
DROP TRIGGER IF EXISTS trg_resources_uploader ON public.resources;
CREATE TRIGGER trg_resources_uploader BEFORE INSERT ON public.resources FOR EACH ROW EXECUTE FUNCTION public.stamp_resource_uploader();
DROP TRIGGER IF EXISTS trg_assignments_editor ON public.assignments;
CREATE TRIGGER trg_assignments_editor BEFORE INSERT OR UPDATE ON public.assignments FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();
DROP TRIGGER IF EXISTS trg_faculty_editor ON public.faculty;
CREATE TRIGGER trg_faculty_editor BEFORE INSERT OR UPDATE ON public.faculty FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();
DROP TRIGGER IF EXISTS trg_quick_links_editor ON public.quick_links;
CREATE TRIGGER trg_quick_links_editor BEFORE INSERT OR UPDATE ON public.quick_links FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();
DROP TRIGGER IF EXISTS trg_polls_editor ON public.polls;
CREATE TRIGGER trg_polls_editor BEFORE INSERT OR UPDATE ON public.polls FOR EACH ROW EXECUTE FUNCTION public.stamp_cr_editor();

-- Edit History audit log (CR-only)
CREATE TABLE IF NOT EXISTS public.edit_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section text NOT NULL,
  action text NOT NULL CHECK (action IN ('created', 'updated', 'deleted')),
  item_title text NOT NULL,
  edited_by text NOT NULL,
  edited_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_edit_history_edited_at ON public.edit_history (edited_at DESC);

CREATE OR REPLACE FUNCTION public.stamp_history_editor()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  editor_name text;
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL THEN
    SELECT display_name INTO editor_name
    FROM public.cr_admins
    WHERE user_id = (SELECT auth.uid());
    IF editor_name IS NOT NULL THEN
      NEW.edited_by := editor_name;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_edit_history_editor ON public.edit_history;
CREATE TRIGGER trg_edit_history_editor BEFORE INSERT ON public.edit_history FOR EACH ROW EXECUTE FUNCTION public.stamp_history_editor();

ALTER TABLE public.edit_history ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.edit_history TO authenticated;
REVOKE ALL ON public.edit_history FROM anon;

DROP POLICY IF EXISTS "edit_history_select_cr" ON public.edit_history;
CREATE POLICY "edit_history_select_cr" ON public.edit_history
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "edit_history_insert_cr" ON public.edit_history;
CREATE POLICY "edit_history_insert_cr" ON public.edit_history
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "edit_history_delete_cr" ON public.edit_history;
CREATE POLICY "edit_history_delete_cr" ON public.edit_history
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cr_admins WHERE user_id = (SELECT auth.uid())));

DO $$
BEGIN
  EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.edit_history';
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
