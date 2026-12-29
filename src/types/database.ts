export type NoticeCategory = 'urgent' | 'academic' | 'exam' | 'event' | 'general';
export type ClassType = 'lecture' | 'lab' | 'tutorial';
export type ClassStatus = 'scheduled' | 'rescheduled' | 'cancelled';
export type CTStatus = 'scheduled' | 'updated' | 'postponed' | 'completed';
export type ResourceType = 'slides' | 'notes' | 'pdf' | 'book' | 'video' | 'drive' | 'code';
export type AssignmentPriority = 'high' | 'normal' | 'low';
export type LinkCategory = 'group' | 'drive' | 'classroom' | 'portal' | 'other';
export type EditAction = 'created' | 'updated' | 'deleted';
export type Subsection = 'ALL' | 'A1' | 'A2';

export interface ClassSettings {
  id: number;
  app_name: string;
  class_name: string;
  department: string;
  semester: string;
  cr_name: string;
  cr_contact: string;
  updated_at: string;
  updated_by: string;
}

export interface Notice {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  course_code: string | null;
  is_pinned: boolean;
  posted_by: string;
  created_at: string;
  updated_at: string;
  updated_by: string;
}

export interface ClassRoutineSlot {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  course_code: string;
  course_title: string;
  instructor: string;
  room: string;
  class_type: ClassType;
  status: ClassStatus;
  subsection: Subsection;
  note: string | null;
  updated_at: string;
  updated_by: string;
}

export interface CTExam {
  id: string;
  course_code: string;
  course_title: string;
  ct_label: string;
  exam_date: string;
  exam_time: string;
  room: string;
  syllabus: string;
  marks: number | null;
  status: CTStatus;
  subsection: Subsection;
  update_note: string | null;
  updated_at: string;
  updated_by: string;
}

export interface ResourceItem {
  id: string;
  course_code: string;
  title: string;
  description: string | null;
  resource_type: ResourceType;
  url: string;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
  updated_by: string;
}

export interface AssignmentItem {
  id: string;
  course_code: string;
  title: string;
  description: string | null;
  due_at: string;
  submission_url: string | null;
  submission_mode: string;
  priority: AssignmentPriority;
  created_at: string;
  updated_at: string;
  updated_by: string;
}

export interface FacultyMember {
  id: string;
  course_code: string;
  course_title: string;
  credits: number;
  teacher_name: string;
  designation: string;
  email: string | null;
  phone: string | null;
  room: string | null;
  office_hours: string | null;
  created_at: string;
  updated_at: string;
  updated_by: string;
}

export interface QuickLink {
  id: string;
  title: string;
  url: string;
  category: LinkCategory;
  description: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
  updated_by: string;
}

export interface Poll {
  id: string;
  question: string;
  is_active: boolean;
  closes_at: string | null;
  created_at: string;
  updated_at: string;
  updated_by: string;
}

export interface PollOption {
  id: string;
  poll_id: string;
  label: string;
  sort_order: number;
}

export interface PollVote {
  id: string;
  poll_id: string;
  option_id: string;
  voter_token: string;
  created_at: string;
}

export interface EditHistoryEntry {
  id: string;
  section: string;
  action: EditAction;
  item_title: string;
  edited_by: string;
  edited_at: string;
}

export type AppTab = 'home' | 'notices' | 'routine' | 'resources' | 'more';
export type MoreSection = 'menu' | 'assignments' | 'faculty' | 'polls' | 'admin';
