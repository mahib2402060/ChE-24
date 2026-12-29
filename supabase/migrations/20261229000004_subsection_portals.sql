-- Separate A1 / A2 routine portals + ChE L-2/T-2 (A) July 2026 routine

ALTER TABLE public.class_routine
  ADD COLUMN IF NOT EXISTS subsection text NOT NULL DEFAULT 'ALL'
  CHECK (subsection IN ('ALL', 'A1', 'A2'));

ALTER TABLE public.ct_routine
  ADD COLUMN IF NOT EXISTS subsection text NOT NULL DEFAULT 'ALL'
  CHECK (subsection IN ('ALL', 'A1', 'A2'));

CREATE INDEX IF NOT EXISTS idx_class_routine_subsection_day
  ON public.class_routine (subsection, day_of_week, start_time);

-- Replace placeholder routine with official L-2/T-2 (A) timetable (28 slots)
DELETE FROM public.class_routine;

INSERT INTO public.class_routine (day_of_week, start_time, end_time, course_code, course_title, instructor, room, class_type, status, note, subsection, updated_by) VALUES
  -- Saturday (6)
  (6, '09:00', '09:55', 'Hum 303', 'Accounting', '', 'R-256', 'lecture', 'scheduled', 'Elective (Accounting)', 'ALL', 'CR 1'),
  (6, '09:00', '09:55', 'Hum 203', 'Government', '', 'DChE Computer Room', 'lecture', 'scheduled', 'Elective (Government)', 'ALL', 'CR 1'),
  (6, '09:00', '09:55', 'Hum 201', 'Sociology', '', 'R-255', 'lecture', 'scheduled', 'Elective (Sociology)', 'ALL', 'CR 1'),
  (6, '11:00', '12:55', 'Chem 222', 'Chemistry Sessional', '', '', 'lab', 'scheduled', 'A1 Lab (Periods 4–5)', 'A1', 'CR 1'),
  (6, '14:00', '14:55', 'Math 227', 'Mathematics', '', 'R-255', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),

  -- Sunday (0)
  (0, '08:00', '08:55', 'Hum 303', 'Accounting', '', 'R-254', 'lecture', 'scheduled', 'Elective (Accounting)', 'ALL', 'CR 1'),
  (0, '08:00', '08:55', 'Hum 203', 'Government', '', 'R-255', 'lecture', 'scheduled', 'Elective (Government)', 'ALL', 'CR 1'),
  (0, '08:00', '08:55', 'Hum 201', 'Sociology', '', 'R-249', 'lecture', 'scheduled', 'Elective (Sociology)', 'ALL', 'CR 1'),
  (0, '09:00', '09:55', 'Math 227', 'Mathematics', '', 'R-256', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (0, '10:00', '10:55', 'ME 251', 'Mechanical Engineering', '', 'R-256', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (0, '11:00', '12:55', 'Chem 222', 'Chemistry Sessional', '', '', 'lab', 'scheduled', 'A2 Lab (Periods 4–5)', 'A2', 'CR 1'),

  -- Monday (1)
  (1, '09:00', '09:55', 'ME 251', 'Mechanical Engineering', '', 'R-255', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (1, '10:00', '10:55', 'ChE 205', 'Chemical Engineering (ChE 205)', 'NM', 'R-255', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (1, '11:00', '11:55', 'Chem 221', 'Chemistry', '', 'R-255', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (1, '12:00', '12:55', 'Math 227', 'Mathematics', '', 'R-255', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (1, '14:00', '16:55', 'ChE 202', 'ChE 202 Sessional', 'IAK / KB', 'R-249', 'lab', 'scheduled', 'A1 Sessional (Periods 6–8)', 'A1', 'CR 1'),
  (1, '14:00', '16:55', 'ChE 202', 'ChE 202 Sessional', 'MKH / PT1', 'R-254', 'lab', 'scheduled', 'A2 Sessional (Periods 6–8)', 'A2', 'CR 1'),

  -- Tuesday (2)
  (2, '08:00', '08:55', 'Hum 303', 'Accounting', '', 'R-249', 'lecture', 'scheduled', 'Elective (Accounting)', 'ALL', 'CR 1'),
  (2, '08:00', '08:55', 'Hum 203', 'Government', '', 'R-255', 'lecture', 'scheduled', 'Elective (Government)', 'ALL', 'CR 1'),
  (2, '08:00', '08:55', 'Hum 201', 'Sociology', '', 'R-254', 'lecture', 'scheduled', 'Elective (Sociology)', 'ALL', 'CR 1'),
  (2, '09:00', '09:55', 'ME 251', 'Mechanical Engineering', '', 'R-256', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (2, '10:00', '10:55', 'Math 227', 'Mathematics', '', 'R-256', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (2, '11:00', '11:55', 'Chem 221', 'Chemistry', '', 'R-256', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (2, '12:00', '12:55', 'ChE 205', 'Chemical Engineering (ChE 205)', 'NM', 'R-256', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (2, '14:00', '16:55', 'ChE 206', 'ChE 206 Sessional', 'IQH / KB / FAM / MKH / PT2', '', 'lab', 'scheduled', 'A1 Sessional (Periods 6–8)', 'A1', 'CR 1'),

  -- Wednesday (3)
  (3, '09:00', '09:55', 'ChE 205', 'Chemical Engineering (ChE 205)', 'NM', 'R-255', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (3, '10:00', '10:55', 'Chem 221', 'Chemistry', '', 'R-255', 'lecture', 'scheduled', NULL, 'ALL', 'CR 1'),
  (3, '11:00', '12:55', 'ChE 206', 'ChE 206 Sessional', 'IQH / FAM / MKH / PT1 / PT2', '', 'lab', 'scheduled', 'A2 Sessional (Periods 4–5)', 'A2', 'CR 1');
