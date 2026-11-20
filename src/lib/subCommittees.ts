import type { SubCommitteeSlug } from '@/types/api';

export interface SubCommitteeInfo {
  slug: SubCommitteeSlug;
  /** Full name, as the backend's SubCommittee::label(). */
  label: string;
  /** Short name for the sidebar. */
  shortLabel: string;
}

/** The ten standing committees, in the order of the backend enum App\Enums\SubCommittee. */
export const SUB_COMMITTEES: readonly SubCommitteeInfo[] = [
  { slug: 'organising', label: 'Organising Committee', shortLabel: 'Organising Committee' },
  {
    slug: 'education-technology-research',
    label: 'Education, Technology & Research Affairs Sub-Committee',
    shortLabel: 'Education, Tech & Research',
  },
  { slug: 'sports', label: 'Sports Affairs Sub-Committee', shortLabel: 'Sports' },
  { slug: 'health-treatment', label: 'Health & Treatment Affairs Sub-Committee', shortLabel: 'Health & Treatment' },
  { slug: 'career-employment', label: 'Career & Employment Affairs Sub-Committee', shortLabel: 'Career & Employment' },
  { slug: 'member-registration', label: 'Member Registration Affairs Sub-Committee', shortLabel: 'Member Registration' },
  {
    slug: 'tax-vat-bank-economic',
    label: 'Tax, VAT, Bank & Economic Affairs Sub-Committee',
    shortLabel: 'Tax, VAT, Bank & Economic',
  },
  { slug: 'international', label: 'International Affairs Sub-Committee', shortLabel: 'International' },
  { slug: 'women', label: 'Women Affairs Sub-Committee', shortLabel: 'Women' },
  { slug: 'social-welfare', label: 'Social Welfare Affairs Sub-Committee', shortLabel: 'Social Welfare' },
];

export function findSubCommittee(slug: string | undefined): SubCommitteeInfo | undefined {
  return SUB_COMMITTEES.find((committee) => committee.slug === slug);
}
