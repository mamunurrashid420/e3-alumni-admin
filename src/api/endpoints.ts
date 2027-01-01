// API Endpoint Constants

const API_BASE = '/api';

export const endpoints = {
  // Authentication
  login: `${API_BASE}/login`,
  logout: `${API_BASE}/logout`,
  currentUser: `${API_BASE}/user`,

  // Membership Applications
  applications: `${API_BASE}/membership-applications`,
  application: (id: number) => `${API_BASE}/membership-applications/${id}`,
  approveApplication: (id: number) =>
    `${API_BASE}/membership-applications/${id}/approve`,
  rejectApplication: (id: number) =>
    `${API_BASE}/membership-applications/${id}/reject`,
  applicationMessages: (id: number) =>
    `${API_BASE}/membership-applications/${id}/messages`,
  applicationRegistrationForm: (id: number) =>
    `${API_BASE}/membership-applications/${id}/registration-form`,

  // Members
  members: `${API_BASE}/members`,
  memberBatchYears: `${API_BASE}/about/members/batch-years`,
  member: (id: number) => `${API_BASE}/members/${id}`,
  updateMember: (id: number) => `${API_BASE}/members/${id}`,
  memberProfile: (id: number) => `${API_BASE}/members/${id}/profile`,
  resendSms: (id: number) => `${API_BASE}/members/${id}/resend-sms`,
  memberRegistrationForm: (id: number) => `${API_BASE}/members/${id}/registration-form`,
  memberIdCard: (id: number) => `${API_BASE}/members/${id}/id-card`,
  memberIdCardNewCode: (id: number) => `${API_BASE}/members/${id}/id-card/new-code`,
  renewMembership: (id: number) => `${API_BASE}/members/${id}/renew-membership`,
  disableMember: (id: number) => `${API_BASE}/members/${id}/disable`,
  enableMember: (id: number) => `${API_BASE}/members/${id}/enable`,
  deleteMember: (id: number) => `${API_BASE}/members/${id}`,

  // Payments
  payments: `${API_BASE}/payments`,
  paymentsSummary: `${API_BASE}/payments/summary`,
  applicationsSummary: `${API_BASE}/membership-applications/summary`,
  payment: (id: number) => `${API_BASE}/payments/${id}`,
  approvePayment: (id: number) => `${API_BASE}/payments/${id}/approve`,
  rejectPayment: (id: number) => `${API_BASE}/payments/${id}/reject`,

  // Self Declarations
  selfDeclarations: `${API_BASE}/self-declarations`,
  selfDeclaration: (id: number) => `${API_BASE}/self-declarations/${id}`,
  selfDeclarationForm: (id: number) => `${API_BASE}/self-declarations/${id}/form`,
  approveSelfDeclaration: (id: number) =>
    `${API_BASE}/self-declarations/${id}/approve`,
  rejectSelfDeclaration: (id: number) =>
    `${API_BASE}/self-declarations/${id}/reject`,

  // About Us content
  conveningCommittee: `${API_BASE}/about/convening-committee`,
  conveningCommitteeMember: (id: number) =>
    `${API_BASE}/about/convening-committee/${id}`,
  advisoryBody: `${API_BASE}/about/advisory-body`,
  committeeTerms: `${API_BASE}/committee-terms`,
  committeeTerm: (id: number) => `${API_BASE}/committee-terms/${id}`,
  executiveCommittee: `${API_BASE}/executive-committee`,
  executiveCommitteeMember: (id: number) => `${API_BASE}/executive-committee/${id}`,
  memberTypes: `${API_BASE}/member-types`,
  advisoryBodyMember: (id: number) => `${API_BASE}/about/advisory-body/${id}`,
  honorBoard: `${API_BASE}/about/honor-board`,
  honorBoardEntry: (id: number) => `${API_BASE}/about/honor-board/${id}`,
  batchRepresentatives: `${API_BASE}/about/batch-representatives`,
  batchRepresentative: (id: number) =>
    `${API_BASE}/about/batch-representatives/${id}`,

  // Downloads
  downloads: `${API_BASE}/downloads`,
  download: (id: number) => `${API_BASE}/downloads/${id}`,

  // Events
  events: `${API_BASE}/events`,
  event: (id: number) => `${API_BASE}/events/${id}`,
  eventRegistrations: (id: number) => `${API_BASE}/events/${id}/registrations`,
  eventSouvenirBook: (eventId: number) => `${API_BASE}/events/${eventId}/souvenir-book`,
  eventRegistrationCard: (eventId: number, registrationId: number) =>
    `${API_BASE}/events/${eventId}/registrations/${registrationId}/card`,
  reviewEventRegistration: (eventId: number, registrationId: number, action: 'approve' | 'reject' | 'message') =>
    `${API_BASE}/events/${eventId}/registrations/${registrationId}/${action}`,
  eventPhotoCardDesign: (eventId: number) => `${API_BASE}/events/${eventId}/photo-card-design`,
  eventPhoto: (eventId: number, photoId: number) =>
    `${API_BASE}/events/${eventId}/photos/${photoId}`,

  // Scholarships
  scholarships: `${API_BASE}/scholarships`,
  scholarship: (id: number) => `${API_BASE}/scholarships/${id}`,
  scholarshipApplications: `${API_BASE}/scholarship-applications`,
  scholarshipApplication: (id: number) =>
    `${API_BASE}/scholarship-applications/${id}`,
  approveScholarshipApplication: (id: number) =>
    `${API_BASE}/scholarship-applications/${id}/approve`,
  rejectScholarshipApplication: (id: number) =>
    `${API_BASE}/scholarship-applications/${id}/reject`,
  scholarshipAdmitCard: (id: number) =>
    `${API_BASE}/scholarship-applications/${id}/admit-card`,
  scholarshipAdmitCardSms: (id: number) =>
    `${API_BASE}/scholarship-applications/${id}/admit-card-sms`,
  scholarshipApplicationWinner: (id: number) =>
    `${API_BASE}/scholarship-applications/${id}/winner`,
  scholarshipCertificateSignatories: (id: number) =>
    `${API_BASE}/scholarship-applications/${id}/certificate-signatories`,
  scholarshipGrades: `${API_BASE}/scholarship-grades`,

  // Homepage content
  galleryPhotos: `${API_BASE}/gallery-photos`,
  galleryPhoto: (id: number) => `${API_BASE}/gallery-photos/${id}`,
  notices: `${API_BASE}/notices`,
  notice: (id: number) => `${API_BASE}/notices/${id}`,
  news: `${API_BASE}/news`,
  newsItem: (id: number) => `${API_BASE}/news/${id}`,
  jobs: `${API_BASE}/jobs`,
  siteSettings: `${API_BASE}/site-settings`,
  siteSettingChanges: `${API_BASE}/site-settings/changes`,
  programs: `${API_BASE}/programs`,
  program: (id: number) => `${API_BASE}/programs/${id}`,
  programsReorder: `${API_BASE}/programs/reorder`,
  constitutionPages: `${API_BASE}/constitution-pages`,
  constitutionPage: (id: number) => `${API_BASE}/constitution-pages/${id}`,
  constitutionPagesReorder: `${API_BASE}/constitution-pages/reorder`,
  constitutionPageImages: `${API_BASE}/constitution-pages/images`,
  subCommittees: `${API_BASE}/sub-committees`,
  subCommitteeMember: (id: number) => `${API_BASE}/sub-committees/${id}`,
  subCommitteesReorder: `${API_BASE}/sub-committees/reorder`,
  teachers: `${API_BASE}/teachers`,
  teacher: (id: number) => `${API_BASE}/teachers/${id}`,
  teachersReorder: `${API_BASE}/teachers/reorder`,
  batchStudents: `${API_BASE}/batch-students`,
  batchStudentYears: `${API_BASE}/batch-students/batch-years`,
  studentImport: `${API_BASE}/batch-students/import`,
  studentImportTemplate: `${API_BASE}/batch-students/import/template`,
  studentImportCheck: `${API_BASE}/batch-students/import/check`,
  studentImportProblems: `${API_BASE}/batch-students/import/problems`,
  exStudents: `${API_BASE}/ex-students`,
  exStudent: (id: number) => `${API_BASE}/ex-students/${id}`,
  exStudentLink: (id: number) => `${API_BASE}/ex-students/${id}/link`,
  dataLists: `${API_BASE}/data-lists`,
  dataList: (slug: string) => `${API_BASE}/data-lists/${slug}`,
  dataListColumns: (slug: string) => `${API_BASE}/data-lists/${slug}/columns`,
  dataListColumn: (slug: string, id: number) => `${API_BASE}/data-lists/${slug}/columns/${id}`,
  dataListColumnsReorder: (slug: string) => `${API_BASE}/data-lists/${slug}/columns/reorder`,
  dataListRows: (slug: string) => `${API_BASE}/data-lists/${slug}/rows`,
  dataListRow: (slug: string, id: number) => `${API_BASE}/data-lists/${slug}/rows/${id}`,
  dataListRowMove: (slug: string, id: number) => `${API_BASE}/data-lists/${slug}/rows/${id}/move`,
  job: (id: number) => `${API_BASE}/jobs/${id}`,

  // Excel exports (super admin)
  exports: {
    applications: `${API_BASE}/membership-applications/export`,
    members: `${API_BASE}/members/export`,
    payments: `${API_BASE}/payments/export`,
    selfDeclarations: `${API_BASE}/self-declarations/export`,
    scholarships: `${API_BASE}/scholarships/export`,
    scholarshipApplications: `${API_BASE}/scholarship-applications/export`,
    downloads: `${API_BASE}/downloads/export`,
    gallery: `${API_BASE}/gallery-photos/export`,
    notices: `${API_BASE}/notices/export`,
    news: `${API_BASE}/news/export`,
    jobs: `${API_BASE}/jobs/export`,
    events: `${API_BASE}/events/export`,
    eventRegistrations: (eventId: number) => `${API_BASE}/events/${eventId}/registrations/export`,
    eventSouvenir: (eventId: number) => `${API_BASE}/events/${eventId}/registrations/souvenir-export`,
    conveningCommittee: `${API_BASE}/about/convening-committee/export`,
    advisoryBody: `${API_BASE}/about/advisory-body/export`,
    executiveCommittee: `${API_BASE}/executive-committee/export`,
    honorBoard: `${API_BASE}/about/honor-board/export`,
    batchRepresentatives: `${API_BASE}/about/batch-representatives/export`,
    subCommittees: `${API_BASE}/sub-committees/export`,
    teachers: `${API_BASE}/teachers/export`,
    batchStudents: `${API_BASE}/batch-students/export`,
    dataListRows: (slug: string) => `${API_BASE}/data-lists/${slug}/rows/export`,
  },
} as const;
