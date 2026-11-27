import type {
  ApplicationStatus,
  PaymentStatus,
  PaymentPurpose,
  MembershipType,
  Gender,
  TShirtSize,
  BloodGroup,
  StudentshipProofType,
  SelfDeclarationStatus,
  EventKind,
} from '@/types/api';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
];

export const MEMBERSHIP_TYPES: MembershipType[] = [
  'GENERAL',
  'LIFETIME',
  'ASSOCIATE',
];

export const GENDERS: Gender[] = ['MALE', 'FEMALE', 'OTHER'];

export const T_SHIRT_SIZES: TShirtSize[] = ['5XL', '4XL', 'XXXL', 'XXL', 'XL', 'L', 'M', 'S'];

export const BLOOD_GROUPS: BloodGroup[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
];

export const STUDENTSHIP_PROOF_TYPES: StudentshipProofType[] = [
  'JSC',
  'EIGHT',
  'SSC',
  'METRIC_CERTIFICATE',
  'MARK_SHEET',
  'OTHERS',
];

export const STUDENTSHIP_PROOF_TYPE_LABELS: Record<StudentshipProofType, string> = {
  JSC: 'JSC',
  EIGHT: 'Eight',
  SSC: 'SSC',
  METRIC_CERTIFICATE: 'Metric Certificate',
  MARK_SHEET: 'Marksheet',
  OTHERS: 'Others',
};

/** Year choices on the public membership form (LIFETIME applications store "lifetime"). */
export const PAYMENT_YEAR_OPTIONS = ['1', '2', '3', '4', '5', '10', '15', '20'];

// Display labels
export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export const MEMBERSHIP_TYPE_LABELS: Record<MembershipType, string> = {
  GENERAL: 'General',
  LIFETIME: 'Lifetime',
  ASSOCIATE: 'Associate',
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Male',
  FEMALE: 'Female',
  OTHER: 'Other',
};

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
];

/** Purposes a payer can choose. YEARLY_SUBSCRIPTION_LIFETIME_MEMBER is retired (label kept for old payments). */
export const PAYMENT_PURPOSES: PaymentPurpose[] = [
  'ASSOCIATE_MEMBERSHIP_FEES',
  'GENERAL_MEMBERSHIP_FEES',
  'LIFETIME_MEMBERSHIP_FEES',
  'YEARLY_SUBSCRIPTION_ASSOCIATE_MEMBER',
  'YEARLY_SUBSCRIPTION_GENERAL_MEMBER',
  'SPECIAL_YEARLY_CONTRIBUTION_EXECUTIVE',
  'REUNION_REGISTRATION_FEE',
  'PICNIC_REGISTRATION_FEE',
  'GET_TOGETHER_REGISTRATION_FEE',
  'OTHER_EVENT_FEE',
  'DEBATE_COMPETITION_FEE',
  'SPORTS_COMPETITION_FEE',
  'FAIR_COMPETITION_FEE',
  'APPLICATION_PROCESSING_FEE',
  'DONATIONS',
  'PATRON',
  'OTHERS',
];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export const PAYMENT_PURPOSE_LABELS: Record<PaymentPurpose, string> = {
  ASSOCIATE_MEMBERSHIP_FEES: 'Associate Membership Fees',
  GENERAL_MEMBERSHIP_FEES: 'General Membership Fees',
  LIFETIME_MEMBERSHIP_FEES: 'Lifetime Membership Fees',
  YEARLY_SUBSCRIPTION_ASSOCIATE_MEMBER: 'Yearly Subscription (Associate Member)',
  YEARLY_SUBSCRIPTION_GENERAL_MEMBER: 'Yearly Subscription (General Member)',
  YEARLY_SUBSCRIPTION_LIFETIME_MEMBER: 'Yearly Subscription (Lifetime Member)',
  SPECIAL_YEARLY_CONTRIBUTION_EXECUTIVE: 'Special Yearly Contribution (Executive)',
  REUNION_REGISTRATION_FEE: 'Reunion Registration Fee',
  PICNIC_REGISTRATION_FEE: 'Picnic Registration Fee',
  GET_TOGETHER_REGISTRATION_FEE: 'Get-together Registration Fee',
  OTHER_EVENT_FEE: 'Other Event Fee',
  DEBATE_COMPETITION_FEE: 'Debate Competition Fee',
  SPORTS_COMPETITION_FEE: 'Sports Competition Fee',
  FAIR_COMPETITION_FEE: 'Fair Competition Fee',
  APPLICATION_PROCESSING_FEE: 'Application Processing Fee',
  DONATIONS: 'Donations',
  PATRON: 'Patron',
  OTHERS: 'Others',
};

export const SELF_DECLARATION_STATUSES: SelfDeclarationStatus[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
];

export const SELF_DECLARATION_STATUS_LABELS: Record<SelfDeclarationStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

/** Event kinds; the group decides which registration form the public site shows. */
export const EVENT_KINDS: { value: EventKind; label: string; group: 'Gathering' | 'Competition' }[] = [
  { value: 'reunion', label: 'Reunion', group: 'Gathering' },
  { value: 'get_together', label: 'Get-together', group: 'Gathering' },
  { value: 'picnic', label: 'Picnic', group: 'Gathering' },
  { value: 'study_tour', label: 'Study tour', group: 'Gathering' },
  { value: 'other_gathering', label: 'Other gathering', group: 'Gathering' },
  { value: 'sports', label: 'Sports competition', group: 'Competition' },
  { value: 'debate', label: 'Debate competition', group: 'Competition' },
  { value: 'fair', label: 'Fair', group: 'Competition' },
  { value: 'other_competition', label: 'Other competition', group: 'Competition' },
];
