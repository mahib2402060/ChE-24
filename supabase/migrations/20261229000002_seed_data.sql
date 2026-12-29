-- Starter editable sample data for ClassHub CR

INSERT INTO public.class_settings (id, app_name, class_name, department, semester, cr_name, cr_contact)
VALUES (1, 'ClassHub CR', 'Batch 22 · Section A', 'Department of CSE', 'Spring 2027', 'Class Representative', 'cr@classhub.app')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.notices (title, body, category, course_code, is_pinned, posted_by) VALUES
  ('Welcome to ClassHub CR — All Updates Live Here', 'Bookmark this app or tap "Add to Home Screen" on Android/iOS. Notices, class routine changes, CT updates, resources, and deadlines posted by CR sync here in real time.', 'urgent', NULL, true, 'CR'),
  ('CSE-201 CT-1 Rescheduled to Next Week', 'Due to lab maintenance on Sunday, CT-1 for Data Structures has been moved two days later. Syllabus remains Stacks, Queues, and Linked Lists. Room updated to 304.', 'exam', 'CSE-201', false, 'CR'),
  ('Algorithm Lab Report 02 Submission Guideline', 'Submit your single PDF (cover page + code + complexity analysis + output screenshots) on Google Classroom before the deadline. Naming format: ID_Lab02.pdf.', 'academic', 'CSE-204', false, 'CR'),
  ('Class Representative Meeting Summary', 'Department seminar is scheduled for Thursday at 2:30 PM in the Auditorium. Attendance counts toward co-curricular points. Dress neatly and bring student ID cards.', 'event', NULL, false, 'CR');

INSERT INTO public.class_routine (day_of_week, start_time, end_time, course_code, course_title, instructor, room, class_type, status, note) VALUES
  (0, '09:00', '10:30', 'CSE-201', 'Data Structures', 'Dr. Rahman', 'Room 302', 'lecture', 'scheduled', NULL),
  (0, '10:45', '12:15', 'MAT-203', 'Linear Algebra', 'Ms. Chowdhury', 'Room 204', 'lecture', 'scheduled', NULL),
  (1, '09:30', '12:00', 'CSE-204', 'Algorithms Lab', 'Mr. Karim', 'Lab 02', 'lab', 'scheduled', 'Bring laptop with C++/Python compiler ready'),
  (2, '08:30', '10:00', 'CSE-205', 'Database Systems', 'Dr. Sultana', 'Room 301', 'lecture', 'rescheduled', 'Moved from 11:00 AM slot this week'),
  (2, '10:15', '11:45', 'CSE-201', 'Data Structures', 'Dr. Rahman', 'Room 302', 'tutorial', 'scheduled', NULL),
  (3, '09:00', '10:30', 'EEE-207', 'Digital Logic Design', 'Mr. Hossain', 'Room 405', 'lecture', 'scheduled', NULL),
  (4, '10:00', '11:30', 'MAT-203', 'Linear Algebra', 'Ms. Chowdhury', 'Room 204', 'lecture', 'scheduled', NULL);

INSERT INTO public.ct_routine (course_code, course_title, ct_label, exam_date, exam_time, room, syllabus, marks, status, update_note) VALUES
  ('CSE-201', 'Data Structures', 'CT-1', (CURRENT_DATE + 3), '10:00 AM', 'Room 304', 'Linked Lists, Stacks, Queues & Applications', 20, 'updated', 'Room changed from 302 → 304 and moved 1 hour later.'),
  ('MAT-203', 'Linear Algebra', 'CT-1', (CURRENT_DATE + 6), '09:30 AM', 'Room 204', 'Eigenvalues, Eigenvectors & Matrix Diagonalization', 15, 'scheduled', NULL),
  ('CSE-205', 'Database Systems', 'CT-1', (CURRENT_DATE + 10), '11:00 AM', 'Room 301', 'ER Diagrams, Relational Algebra & Normalization (1NF–3NF)', 20, 'scheduled', NULL);

INSERT INTO public.resources (course_code, title, description, resource_type, url, uploaded_by) VALUES
  ('CSE-201', 'Stacks & Queues Lecture Slides (Week 1–4)', 'Complete slide deck covering array/linked implementations and infix-to-postfix conversion.', 'slides', 'https://drive.google.com', 'CR'),
  ('CSE-201', 'Data Structures Hand-Written Notes', 'Clean summarized notes with dry-run examples for CT-1 prep.', 'notes', 'https://drive.google.com', 'CR'),
  ('CSE-204', 'Sorting Algorithms Visual Starter Code', 'Reference implementations for Merge Sort, Quick Sort, and Heap Sort.', 'code', 'https://github.com', 'CR'),
  ('MAT-203', 'Eigenvalues Solved Problem Set (PDF)', '15 worked past-paper problems with step-by-step solutions.', 'pdf', 'https://drive.google.com', 'CR'),
  ('CSE-205', 'SQL & Normalization Crash Course', 'Short recommended lecture series covering joins and 3NF/BCNF decomposition.', 'video', 'https://www.youtube.com', 'CR');

INSERT INTO public.assignments (course_code, title, description, due_at, submission_url, submission_mode, priority) VALUES
  ('CSE-204', 'Lab Report 02: Merge Sort vs Quick Sort', 'Benchmark runtime on 1k, 10k, and 100k inputs. Include chart and PDF report.', now() + interval '2 days', 'https://classroom.google.com', 'Google Classroom', 'high'),
  ('CSE-205', 'ER Diagram for Library System', 'Draw complete ER schema with cardinalities, weak entities, and primary keys.', now() + interval '5 days', 'https://classroom.google.com', 'Google Classroom', 'normal'),
  ('MAT-203', 'Problem Sheet 03 (Exercises 1–10)', 'Hand-written submission to class representative before 9:00 AM class.', now() + interval '8 days', NULL, 'Hard Copy (Submit to CR)', 'low');

INSERT INTO public.faculty (course_code, course_title, credits, teacher_name, designation, email, phone, room, office_hours) VALUES
  ('CSE-201', 'Data Structures', 3.0, 'Dr. Tariq Rahman', 'Associate Professor', 't.rahman@university.edu', '+8801700000101', 'Room 512 (CSE Bldg)', 'Sun & Tue · 12:30–2:00 PM'),
  ('MAT-203', 'Linear Algebra', 3.0, 'Ms. Nadia Chowdhury', 'Assistant Professor', 'n.chowdhury@university.edu', '+8801700000102', 'Room 218 (Science Bldg)', 'Mon & Wed · 11:00–1:00 PM'),
  ('CSE-205', 'Database Systems', 3.0, 'Dr. Farhana Sultana', 'Professor', 'f.sultana@university.edu', '+8801700000103', 'Room 508 (CSE Bldg)', 'Tue & Thu · 2:00–3:30 PM'),
  ('CSE-204', 'Algorithms Lab', 1.5, 'Mr. Tanvir Karim', 'Lecturer', 't.karim@university.edu', '+8801700000104', 'Lab Office 02', 'Sun & Wed · 2:00–4:00 PM');

INSERT INTO public.quick_links (title, url, category, description, sort_order) VALUES
  ('Class Drive Folder', 'https://drive.google.com', 'drive', 'All slides, past questions, lab manuals & shared notes', 1),
  ('Google Classroom Hub', 'https://classroom.google.com', 'classroom', 'Official assignment submissions & announcements', 2),
  ('Batch WhatsApp / Messenger', 'https://chat.whatsapp.com', 'group', 'Unofficial class chat for quick discussions', 3),
  ('University Student Portal', 'https://portal.example.edu', 'portal', 'Registration, grades, fees & academic calendar', 4);

WITH new_poll AS (
  INSERT INTO public.polls (question, is_active, closes_at)
  VALUES ('When should we schedule the extra CSE-201 CT-1 review session?', true, now() + interval '4 days')
  RETURNING id
)
INSERT INTO public.poll_options (poll_id, label, sort_order)
SELECT id, opt.label, opt.ord
FROM new_poll
CROSS JOIN (VALUES
  ('Tomorrow at 2:00 PM (Room 302)', 1),
  ('Thursday after class (11:45 AM)', 2),
  ('Online Zoom session (8:30 PM)', 3)
) AS opt(label, ord);
