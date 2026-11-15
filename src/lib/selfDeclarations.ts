import type { SelfDeclaration } from '@/types/api';

/** The confirmation shown before approving: approval adds the member to that term's committee. */
export function approveConfirmText(declaration: SelfDeclaration): string {
  const name = declaration.user?.name ?? declaration.name;
  const term = declaration.committee_term?.label ?? 'current';
  const post = declaration.secondary_member_type?.name ?? 'the declared post';
  return `This adds ${name} to the ${term} executive committee as ${post}.`;
}
