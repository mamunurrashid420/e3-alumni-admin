// API Response Types

export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type SelfDeclarationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type PaymentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type PaymentPurpose =
  | 'ASSOCIATE_MEMBERSHIP_FEES'
  | 'GENERAL_MEMBERSHIP_FEES'
  | 'LIFETIME_MEMBERSHIP_FEES'
  | 'YEARLY_SUBSCRIPTION_ASSOCIATE_MEMBER'
  | 'YEARLY_SUBSCRIPTION_GENERAL_MEMBER'
  | 'YEARLY_SUBSCRIPTION_LIFETIME_MEMBER'
  | 'SPECIAL_YEARLY_CONTRIBUTION_EXECUTIVE'
  | 'REUNION_REGISTRATION_FEE'
  | 'PICNIC_REGISTRATION_FEE'
  | 'GET_TOGETHER_REGISTRATION_FEE'
  | 'OTHER_EVENT_FEE'
  | 'DEBATE_COMPETITION_FEE'
  | 'SPORTS_COMPETITION_FEE'
  | 'FAIR_COMPETITION_FEE'
  | 'APPLICATION_PROCESSING_FEE'
  | 'DONATIONS'
  | 'PATRON'
  | 'OTHERS';

export type MembershipType = 'GENERAL' | 'LIFETIME' | 'ASSOCIATE';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type TShirtSize = '5XL' | '4XL' | 'XXXL' | 'XXL' | 'XL' | 'L' | 'M' | 'S';

export type BloodGroup =
  | 'A+'
  | 'A-'
  | 'B+'
  | 'B-'
  | 'AB+'
  | 'AB-'
  | 'O+'
  | 'O-';

export type StudentshipProofType =
  | 'JSC'
  | 'EIGHT'
  | 'SSC'
  | 'METRIC_CERTIFICATE'
  | 'MARK_SHEET'
  | 'OTHERS';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'super_admin' | 'member';
  primary_member_type: string | null;
  secondary_member_type_id: number | null;
  member_id: string | null;
  membership_expires_at: string | null;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface MembershipApplication {
  id: number;
  membership_type: MembershipType;
  full_name: string;
  name_bangla: string | null;
  father_name: string | null;
  mother_name: string | null;
  gender: Gender;
  jsc_year: number | null;
  ssc_year: number | null;
  studentship_proof_type: StudentshipProofType | null;
  studentship_proof_file: string | null;
  highest_educational_degree: string | null;
  present_address: string | null;
  permanent_address: string | null;
  email: string | null;
  mobile_number: string | null;
  /** Lives abroad: contacted by email only, never by SMS. */
  lives_abroad?: boolean;
  foreign_phone?: string | null;
  profession: string | null;
  designation: string | null;
  institute_name: string | null;
  t_shirt_size: TShirtSize | null;
  blood_group: BloodGroup | null;
  comments: string | null;
  entry_fee: number;
  yearly_fee: number;
  payment_years: number;
  total_paid_amount: number;
  receipt_file: string | null;
  photo: string | null;
  signature: string | null;
  status: ApplicationStatus;
  approved_by: number | null;
  approved_at: string | null;
  /** Member account created from this application (single-application view, approved only). */
  member_user_id?: number | null;
  created_at: string;
  updated_at: string;
}

/** Fields sent when an admin edits a pending or rejected application. Files are only sent when replaced. */
export type UpdateApplicationPayload = Partial<
  Record<
    | 'membership_type'
    | 'full_name'
    | 'name_bangla'
    | 'father_name'
    | 'mother_name'
    | 'gender'
    | 'jsc_year'
    | 'ssc_year'
    | 'studentship_proof_type'
    | 'highest_educational_degree'
    | 'present_address'
    | 'permanent_address'
    | 'email'
    | 'mobile_number'
    | 'foreign_phone'
    | 'profession'
    | 'designation'
    | 'institute_name'
    | 't_shirt_size'
    | 'blood_group'
    | 'comments'
    | 'entry_fee'
    | 'payment_years',
    string | null
  >
> & {
  lives_abroad?: boolean;
  photo?: File;
  signature?: File;
  studentship_proof_file?: File;
  receipt_file?: File;
};

export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
}

export interface PaginationMeta {
  current_page: number;
  from: number;
  last_page: number;
  path: string;
  per_page: number;
  to: number;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  links: PaginationLinks;
  meta: PaginationMeta;
}

export interface ApplicationDetailResponse {
  data: MembershipApplication;
}

export interface ApproveApplicationResponse {
  message: string;
  application: MembershipApplication;
  user: {
    id: number;
    name: string;
    email: string;
    member_id: string;
  };
}

export interface RejectApplicationResponse {
  message: string;
  application: MembershipApplication;
  applicant_message: ApplicantMessage | null;
}

export type ApplicantMessageKind = 'INFO' | 'REJECTION';
export type MessageDeliveryStatus = 'SENT' | 'FAILED' | 'SKIPPED';

/** A message sent to a membership applicant by SMS and email. */
export interface ApplicantMessage {
  id: number;
  kind: ApplicantMessageKind;
  body: string;
  sms_status: MessageDeliveryStatus;
  email_status: MessageDeliveryStatus;
  sent_by: string | null;
  created_at: string;
}

/** Data printed on the self-declaration PDF (same page as the member downloads). */
export interface SelfDeclarationFormData {
  id: number;
  name: string;
  /** The declared post. */
  designation: string | null;
  member_no: string | null;
  committee_term: string | null;
  date: string | null;
  status: SelfDeclarationStatus | null;
  approved_at: string | null;
  /** Data URL. */
  signature: string | null;
}

/** Data printed on the membership form PDF (constitution Appendix 04). */
export interface RegistrationFormData {
  membership_no: string | null;
  status: ApplicationStatus | null;
  membership_type: MembershipType | null;
  full_name: string | null;
  name_bangla: string | null;
  father_name: string | null;
  mother_name: string | null;
  gender: Gender | null;
  jsc_year: number | null;
  ssc_year: number | null;
  studentship_proof_type: StudentshipProofType | null;
  highest_educational_degree: string | null;
  present_address: string | null;
  permanent_address: string | null;
  email: string | null;
  mobile_number: string | null;
  profession: string | null;
  designation: string | null;
  institute_name: string | null;
  t_shirt_size: string | null;
  blood_group: string | null;
  entry_fee: string | number | null;
  yearly_fee: string | number | null;
  payment_years: string | number | null;
  total_paid_amount: string | number | null;
  submitted_at: string | null;
  approved_at: string | null;
  /** Data URL. */
  photo: string | null;
  /** Data URL. */
  signature: string | null;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

export interface LogoutResponse {
  message: string;
}

export interface SecondaryMemberType {
  id: number;
  name: string;
  description: string;
}

export interface MemberProfile {
  id: number;
  name_bangla: string | null;
  father_name: string | null;
  mother_name: string | null;
  gender: string | null;
  jsc_year: number | null;
  ssc_year: number | null;
  highest_educational_degree: string | null;
  present_address: string | null;
  permanent_address: string | null;
  profession: string | null;
  designation: string | null;
  institute_name: string | null;
  t_shirt_size: string | null;
  blood_group: string | null;
  comments: string | null;
  photo: string | null;
  signature: string | null;
  created_at: string;
  updated_at: string;
}

export interface Member {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  /** Lives abroad: contacted by email only, never by SMS. */
  lives_abroad?: boolean;
  foreign_phone?: string | null;
  role: 'member';
  primary_member_type: MembershipType | null;
  secondary_member_type: SecondaryMemberType | null;
  /** Post(s) the member holds in the current committee term, serving today. */
  current_posts?: string[];
  member_id: string | null;
  membership_expires_at: string | null;
  email_verified_at: string | null;
  disabled_at: string | null;
  created_at: string;
  updated_at: string;
  profile?: MemberProfile | null;
}

export interface Payment {
  id: number;
  member_id: string | null;
  name: string;
  address: string;
  mobile_number: string;
  payment_purpose: PaymentPurpose;
  payment_purpose_details: string | null;
  payment_amount: number;
  remarks: string | null;
  payment_proof_file: string | null;
  receipt_file: string | null;
  status: PaymentStatus;
  approved_by: number | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentDetailResponse {
  data: Payment;
}

export interface ApprovePaymentResponse {
  message: string;
  payment: Payment;
}

export interface RejectPaymentResponse {
  message: string;
  payment: Payment;
}

export interface PaymentsSummaryResponse {
  total_approved_amount: string;
  years: number[];
}

export interface ApplicationsSummaryResponse {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  years: number[];
}

export interface MemberType {
  id: number;
  name: string;
  description: string | null;
}

export interface SelfDeclaration {
  id: number;
  user?: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    member_id: string | null;
  };
  committee_term?: { id: number; label: string } | null;
  name: string;
  signature_file: string | null;
  secondary_member_type?: MemberType;
  date: string;
  status: SelfDeclarationStatus;
  approved_by?: {
    id: number;
    name: string;
  };
  approved_at: string | null;
  rejected_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface SelfDeclarationDetailResponse {
  data: SelfDeclaration;
}

export interface ApproveSelfDeclarationResponse {
  message: string;
  self_declaration: SelfDeclaration;
  added_to_committee?: boolean;
}

export interface RejectSelfDeclarationResponse {
  message: string;
  self_declaration: SelfDeclaration;
}

// Scholarship types
export type ScholarshipApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Scholarship {
  id: number;
  title: string;
  description: string | null;
  category: string | null;
  is_active: boolean;
  sort_order: number;
  has_admit_card: boolean;
  exam_title: string | null;
  exam_centre: string | null;
  exam_year: number | null;
  exam_date: string | null;
  exam_subjects: string[] | null;
  exam_instructions: string | null;
  results_published_on: string | null;
  convener_name: string | null;
  /** Signature image URL; only sent to super admins. */
  convener_signature?: string | null;
  created_at: string;
  updated_at: string;
}

/** Body of create/update scholarship requests. */
export interface ScholarshipInput {
  title: string;
  description: string | null;
  category: string | null;
  is_active: boolean;
  has_admit_card: boolean;
  exam_title: string | null;
  exam_centre: string | null;
  exam_year: number | null;
  exam_date: string | null;
  exam_subjects: string[] | null;
  exam_instructions: string | null;
  results_published_on: string | null;
  convener_name: string | null;
  /** A new signature image; leave out to keep the current one. */
  convener_signature?: File;
  remove_convener_signature?: boolean;
}

export interface AdmitCardSignatory {
  name: string | null;
  /** Signature image as a data URL, or null for a blank line. */
  signature: string | null;
}

/** Who signs an admit card or scholarship certificate. */
export interface ScholarshipSignatories {
  convener: AdmitCardSignatory;
  secretary_general: AdmitCardSignatory;
  president: AdmitCardSignatory;
}

/** Everything printed on an admit card; images are data URLs. */
export interface AdmitCardData {
  roll_number: number;
  applicant_name: string;
  school_name: string | null;
  eiin: string | null;
  class_or_grade: string | null;
  father_name: string | null;
  mother_name: string | null;
  date_of_birth: string | null;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  photo: string | null;
  /** The student's uploaded signature, or null for a blank line. */
  applicant_signature: string | null;
  scholarship_name: string;
  exam_title: string | null;
  exam_centre: string | null;
  exam_year: number | null;
  exam_subjects: string[];
  exam_instructions: string | null;
  signatories: ScholarshipSignatories;
}

export type ScholarshipGender = 'MALE' | 'FEMALE' | 'OTHER';

export interface ScholarshipApplication {
  id: number;
  scholarship_id: number;
  scholarship?: Scholarship;
  applicant_name: string;
  applicant_email: string | null;
  applicant_phone: string;
  applicant_address: string | null;
  class_or_grade: string | null;
  school_name: string | null;
  parent_or_guardian_name: string | null;
  eiin: string | null;
  father_name: string | null;
  mother_name: string | null;
  date_of_birth: string | null;
  gender: ScholarshipGender | null;
  photo: string | null;
  roll_number: number | null;
  scholarship_grade: string | null;
  certificate_serial: number | null;
  academic_proof_file: string | null;
  other_document_file: string | null;
  statement: string | null;
  applicant_signature: string | null;
  user_id: number | null;
  status: ScholarshipApplicationStatus;
  approved_by: number | null;
  approved_at: string | null;
  admit_card_sms_sent_at: string | null;
  rejected_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScholarshipListResponse {
  data: Scholarship[];
}

export interface ScholarshipDetailResponse {
  data: Scholarship;
}

export interface ScholarshipApplicationDetailResponse {
  data: ScholarshipApplication;
}

export interface ApproveScholarshipApplicationResponse {
  message: string;
  /** The admit card SMS; SKIPPED when the scholarship has no exam. */
  sms_status: 'SENT' | 'FAILED' | 'SKIPPED';
  data: ScholarshipApplication;
}

export interface RejectScholarshipApplicationResponse {
  message: string;
  data: ScholarshipApplication;
}

// About Us content types
export type HonorBoardRole = 'President' | 'GeneralSecretary';

export interface ConveningCommitteeMember {
  id: number;
  name: string;
  mobile_number: string | null;
  designation: string | null;
  occupation: string | null;
  photo: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface AdvisoryBodyMember {
  id: number;
  committee_term_id: number;
  name: string;
  mobile_number: string | null;
  designation: string | null;
  occupation: string | null;
  photo: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** URL slug of one of the ten standing committees (backend enum App\Enums\SubCommittee). */
export type SubCommitteeSlug =
  | 'organising'
  | 'education-technology-research'
  | 'sports'
  | 'health-treatment'
  | 'career-employment'
  | 'member-registration'
  | 'tax-vat-bank-economic'
  | 'international'
  | 'women'
  | 'social-welfare';

export interface SubCommitteeMember {
  id: number;
  committee_term_id: number;
  committee: SubCommitteeSlug;
  name: string;
  photo: string | null;
  ssc_batch: number | null;
  village: string | null;
  designation: string | null;
  mobile_number: string | null;
  duties: string | null;
  occupation: string | null;
  /** Admin-only notes; present only for super admins. */
  remarks?: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** A teacher or staff member, every field (admin only). */
export interface Teacher {
  id: number;
  name: string;
  name_bangla: string | null;
  photo: string | null;
  post: string | null;
  class_teacher_of: string | null;
  department: string | null;
  highest_educational_degree: string | null;
  father_name: string | null;
  mother_name: string | null;
  gender: Gender | null;
  present_address: string | null;
  permanent_address: string | null;
  email: string | null;
  mobile_number: string | null;
  t_shirt_size: TShirtSize | null;
  blood_group: BloodGroup | null;
  membership_status: string | null;
  health_condition: string | null;
  /** Still serving at the school. */
  is_current: boolean;
  is_deceased: boolean;
  remarks: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TeacherFilters {
  /** current = serving and alive; former = retired or deceased (the public page's split). */
  status?: 'current' | 'former';
  alive?: 'alive' | 'deceased';
  search?: string;
}

/** Where a batch-list row comes from: a member, a typed-in ex-student, or an ex-student linked to a member. */
export type BatchRowSource = 'member' | 'ex_student' | 'linked';

/** One row of the batch-wise student list. Linked rows show the member's live details. */
export interface BatchStudentRow {
  key: string;
  source: BatchRowSource;
  ex_student_id: number | null;
  user_id: number | null;
  member_id: string | null;
  is_disabled: boolean;
  batch_year: number | null;
  name: string;
  name_bangla: string | null;
  photo: string | null;
  father_name: string | null;
  mother_name: string | null;
  gender: string | null;
  ssc_year: number | null;
  jsc_year: number | null;
  highest_educational_degree: string | null;
  present_address: string | null;
  permanent_address: string | null;
  email: string | null;
  mobile_number: string | null;
  profession: string | null;
  designation: string | null;
  institute_name: string | null;
  t_shirt_size: string | null;
  blood_group: string | null;
  /** Ex-student rows only; always empty for member rows. */
  health_condition: string | null;
  is_deceased: boolean;
  remarks: string | null;
  /** Unlinked ex-student rows only: a member who may be the same person. */
  possible_match: { user_id: number; member_id: string; name: string; reason: string } | null;
}

export interface BatchStudentFilters {
  batch?: number;
  source?: BatchRowSource;
  /** alive / deceased / ill; deceased and ill apply to ex-student rows only. */
  condition?: 'alive' | 'deceased' | 'ill';
  search?: string;
  page?: number;
  per_page?: number;
}

export interface BatchStudentPage {
  data: BatchStudentRow[];
  meta: { current_page: number; last_page: number; per_page: number; total: number; from: number; to: number };
}

/** What scanning a member's ID card shows. */
export interface MemberCheck {
  status: 'VALID' | 'EXPIRED' | 'DISABLED';
  name: string;
  member_id: string;
  membership_type: MembershipType | null;
  batch_year: number | null;
  /** Data URL. */
  photo: string | null;
  /** Null for lifetime members. */
  valid_until: string | null;
}

/** Everything printed on a member's ID card, with the member's current status. */
export interface MemberIdCardData extends MemberCheck {
  blood_group: string | null;
  /** The link in the QR. */
  verify_url: string;
  president: { name: string | null; signature: string | null };
}

/** An ex-student row exactly as typed. */
export interface ExStudent {
  id: number;
  user_id: number | null;
  linked_member: { id: number; member_id: string; name: string } | null;
  name: string;
  name_bangla: string | null;
  photo: string | null;
  father_name: string | null;
  mother_name: string | null;
  gender: Gender | null;
  ssc_year: number | null;
  jsc_year: number | null;
  highest_educational_degree: string | null;
  present_address: string | null;
  permanent_address: string | null;
  email: string | null;
  mobile_number: string | null;
  profession: string | null;
  designation: string | null;
  institute_name: string | null;
  t_shirt_size: TShirtSize | null;
  blood_group: BloodGroup | null;
  health_condition: string | null;
  is_deceased: boolean;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}

/** What uploading an Excel file to the batch-wise list would do; row numbers are the sheet's own. */
export interface StudentImportReport {
  total: number;
  ready: number;
  /** People already on the list, already members, or twice in the file: added only when asked for. */
  repeats: { row: number; name: string; reason: string }[];
  problems: { row: number; name: string | null; errors: string[] }[];
  ignored_columns: string[];
}

/** Value kind of a list-builder column; fixed once the column exists. */
export type DataListColumnType = 'text' | 'long_text' | 'number' | 'phone' | 'email' | 'date' | 'photo' | 'dropdown';

export interface DataListColumn {
  id: number;
  /** Stable storage key: row values are stored under it, so renaming a column keeps its data. */
  key: string;
  label: string;
  type: DataListColumnType;
  options: string[];
  required: boolean;
  section: string | null;
  sort_order: number;
}

/** An admin-built list (Hospitals, Library…). The slug is its address and never changes. */
export interface DataList {
  id: number;
  name: string;
  slug: string;
  /** Sidebar section, e.g. "Services" or "School". */
  group: string;
  sort_order: number;
  rows_count?: number;
  columns: DataListColumn[];
}

export interface DataListRow {
  id: number;
  /** Column key => value; photo columns hold the photo URL. */
  values: Record<string, string | number | null>;
  sort_order: number;
}

export interface DataListRowPage {
  data: DataListRow[];
  meta: { current_page: number; last_page: number; per_page: number; total: number; from: number; to: number };
}

export interface DataListColumnInput {
  label: string;
  type?: DataListColumnType;
  options?: string[];
  required: boolean;
  section: string | null;
}

export interface HonorBoardEntry {
  id: number;
  role: HonorBoardRole;
  name: string;
  member_id: string | null;
  durations: string | null;
  photo: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface BatchRepresentative {
  id: number;
  name: string;
  mobile_number: string | null;
  ssc_batch: string | null;
  photo: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface AboutListResponse<T> {
  data: T[];
}

export interface CommitteeTerm {
  id: number;
  label: string;
  starts_on: string;
  ends_on: string;
  is_current: boolean;
}

/** A committee list for one term; `term` is null when no terms exist. */
export interface TermRoster<T> {
  term: CommitteeTerm | null;
  data: T[];
}

export interface ExecutiveCommitteeEntry {
  id: number;
  committee_term_id: number;
  user_id: number | null;
  /** Display name: the typed name if filled, else the linked account's name. */
  name: string | null;
  photo: string | null;
  post: { id: number; name: string } | null;
  member_id: string | null;
  profession: string | null;
  institute: string | null;
  served_from: string;
  served_to: string;
  show_in_archive: boolean;
  sort_order: number;
  typed_name: string | null;
  typed_profession: string | null;
  typed_institute: string | null;
  typed_photo: string | null;
  signature: string | null;
}

export interface CommitteeTermInput {
  label: string;
  starts_on: string;
  ends_on: string;
  copy_from_term_id?: number;
  copy_executive?: boolean;
  copy_advisory?: boolean;
  copy_sub_committees?: boolean;
}

export type EventStatus = 'draft' | 'open' | 'closed';

export interface EventPhoto {
  id: number;
  url: string;
  sort_order: number;
}

export type EventKind =
  | 'reunion'
  | 'get_together'
  | 'picnic'
  | 'study_tour'
  | 'other_gathering'
  | 'sports'
  | 'debate'
  | 'fair'
  | 'other_competition';

export type EventFeeType = 'member' | 'guest' | 'extra';

export interface EventFee {
  id: number;
  type: EventFeeType;
  name: string;
  amount: number;
  /** This participant type must give an SSC/JSC batch (gatherings only). */
  needs_batch: boolean;
}

/** A fee row as edited in the admin form (amount kept as typed). */
export interface EventFeeInput {
  id?: number;
  type: EventFeeType;
  name: string;
  amount: string;
  needs_batch: boolean;
}

export interface Event {
  id: number;
  title: string;
  /** Short name printed on the event card; the title is used when empty. */
  card_title: string | null;
  description: string | null;
  short_description: string | null;
  location: string | null;
  event_at: string;
  registration_opens_at: string;
  registration_closes_at: string;
  status: EventStatus;
  cover_photo: string | null;
  kind: EventKind;
  kind_label: string;
  is_competition: boolean;
  /** What this event calls a team (e.g. House); null means Team. */
  team_label: string | null;
  fees: EventFee[];
  photos?: EventPhoto[];
  registration_count?: number;
  is_registered?: boolean;
  /** A photo card design is uploaded (single event only). */
  has_photo_card?: boolean;
  created_at: string;
  updated_at: string;
}

export interface EventListResponse {
  data: Event[];
}

export interface EventDetailResponse {
  data: Event;
}

export interface EventCardSignatory {
  name: string | null;
  /** Signature image as a data URL, or null for a blank line. */
  signature: string | null;
}

/** Everything printed on one registration's event card. */
export interface EventCardData {
  registration_id: number;
  registered_at: string | null;
  name: string | null;
  father_name: string | null;
  gender: string | null;
  ssc_jsc: string | null;
  /** Null for guests (registrations not linked to a member account). */
  member_id: string | null;
  participant_type: string;
  /** The photo sent with the registration, else the member's profile photo, as a data URL; null when missing. */
  photo: string | null;
  event: { id: number; heading: string; location: string | null; event_at: string };
  signatories: {
    convener: EventCardSignatory;
    secretary_general: EventCardSignatory;
    president: EventCardSignatory;
  };
}

export interface SouvenirBookPerson {
  id: number;
  name: string | null;
  father_name: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  occupation: string | null;
  workplace: string | null;
  team_name: string | null;
  institute_name: string | null;
  team_members: string[];
  photo: string | null;
}

/** Everything printed in an event's souvenir book (approved registrations only). */
export interface SouvenirBookData {
  event: { id: number; title: string; location: string | null; event_at: string };
  messages: {
    name: string | null;
    title: string | null;
    html: string;
    closing: string | null;
    photo: string | null;
    signature: string | null;
  }[];
  committees: { title: string; people: { name: string | null; post: string | null; photo: string | null }[] }[];
  /** `heading` is a batch ("SSC 2005") or what the people registered as ("Guest"). */
  groups: { heading: string; people: SouvenirBookPerson[] }[];
  photos: string[];
  pending_count: number;
}

export interface EventRegistrationFeeLine {
  name: string;
  amount: number;
  count: number;
  subtotal: number;
}

/** A person in a competition team besides the leader (the registrant). */
export interface EventTeamMember {
  name: string;
  phone: string;
  father_name: string | null;
  email: string | null;
}

export interface EventRegistration {
  id: number;
  event_id: number;
  user_id: number | null;
  status: EventRegistrationStatus;
  rejected_reason: string | null;
  reviewed_at: string | null;
  approval_sms_sent_at: string | null;
  approval_email_sent_at: string | null;
  /** What they registered as: Member, or one of the event's participant types. */
  participant_type: string;
  photo_url: string | null;
  name: string | null;
  phone: string | null;
  address: string | null;
  email: string | null;
  workplace: string | null;
  ssc_jsc: string | null;
  father_name: string | null;
  gender: string | null;
  occupation: string | null;
  team_name: string | null;
  institute_name: string | null;
  /** Everyone in the team, leader included. */
  team_member_count: number | null;
  team_members?: EventTeamMember[];
  team_photo_url: string | null;
  institute_photo_url: string | null;
  fees?: EventRegistrationFeeLine[];
  registered_at: string;
  notes: string | null;
  guest_count: number;
  guest_details: string | null;
  participant_fee: number | null;
  total_fees: number | null;
  payment_document_url: string | null;
  user: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    member_id: string | null;
  } | null;
}

export type EventRegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface EventRegistrationsPage extends PaginatedResponse<EventRegistration> {
  status_counts: Record<EventRegistrationStatus, number>;
}

/** Answer to approve, reject and send again; the message results are null when nothing was sent. */
export interface ReviewEventRegistrationResponse {
  message: string;
  sms_status: 'SENT' | 'FAILED' | 'SKIPPED' | null;
  email_status: 'SENT' | 'FAILED' | 'SKIPPED' | null;
  data: EventRegistration;
}

export interface EventRegistrationsResponse {
  data: EventRegistration[];
}

export interface Download {
  id: number;
  title: string;
  description: string | null;
  file_url: string | null;
  sort_order: number;
  created_at: string;
}

export interface GalleryPhoto {
  id: number;
  url: string | null;
  category: string;
  sort_order: number;
}

export interface NoticeItem {
  id: number;
  title: string;
  body: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface NewsItem {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  body: string | null;
  image: string | null;
  author: string | null;
  published_at: string | null;
  is_published?: boolean;
  sort_order?: number;
  created_at: string;
  updated_at: string;
}

export interface JobListing {
  id: number;
  title: string;
  description: string | null;
  company_name: string | null;
  logo: string | null;
  status: 'active' | 'expired';
  application_url: string | null;
  closes_at: string | null;
  sort_order?: number;
  created_at: string;
  updated_at: string;
}

// Site settings (GET /api/site-settings; edited by super admins)
export interface LeadershipMessage {
  name: string | null;
  title: string | null;
  closing: string | null;
  message_html: string | null;
  photo_url: string | null;
}

export interface SiteSettings {
  leadership: {
    president: LeadershipMessage;
    secretary_general: LeadershipMessage;
  };
  notice_ticker: {
    speed: number;
  };
  payment: {
    bkash_number: string | null;
    bkash_qr_url: string | null;
    bank_name: string | null;
    bank_branch: string | null;
    bank_account_name: string | null;
    bank_account_number: string | null;
  };
  footer: {
    sponsor_line: string | null;
  };
  social: {
    facebook_url: string | null;
    linkedin_url: string | null;
    youtube_url: string | null;
    twitter_url: string | null;
  };
}

export type SettingValue = string | number | null;

export interface SiteSettingChange {
  id: number;
  key: string;
  old_value: SettingValue;
  new_value: SettingValue;
  changed_by: { id: number; name: string } | null;
  created_at: string;
}

// Homepage "Our Programs" cards
export type ProgramIconKey =
  | 'graduation-cap'
  | 'a-plus'
  | 'heart'
  | 'book-open'
  | 'phone'
  | 'trophy'
  | 'users'
  | 'laptop';

export interface Program {
  id: number;
  title: string;
  description: string;
  /** Rich-text HTML for the public program page; null when the card has no page. */
  details: string | null;
  icon: ProgramIconKey;
  photo_url: string | null;
  is_visible: boolean;
  sort_order: number;
}

export interface ConstitutionPage {
  id: number;
  parent_id: number | null;
  title: string;
  slug: string;
  content: string | null;
  sort_order: number;
  is_hidden: boolean;
  children?: ConstitutionPage[];
}

export type ConstitutionPagePayload = Partial<Pick<ConstitutionPage, 'title' | 'slug' | 'parent_id' | 'content' | 'is_hidden'>>;

export interface UploadedImage {
  url: string;
  width: number;
  height: number;
}

export interface UpdateSiteSettingsResponse {
  data: SiteSettings;
  changed: string[];
}
