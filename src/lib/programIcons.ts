import type { ComponentType } from 'react';
import { BookOpen, GraduationCap, Heart, Laptop, Phone, Trophy, Users } from 'lucide-react';
import { APlusIcon } from '@/components/APlusIcon';
import type { ProgramIconKey } from '@/types/api';

export const PROGRAM_ICONS: Record<ProgramIconKey, { label: string; Icon: ComponentType<{ className?: string }> }> = {
  'graduation-cap': { label: 'Graduation cap', Icon: GraduationCap },
  'a-plus': { label: 'A+ badge', Icon: APlusIcon },
  heart: { label: 'Heart', Icon: Heart },
  'book-open': { label: 'Book', Icon: BookOpen },
  phone: { label: 'Phone', Icon: Phone },
  trophy: { label: 'Trophy', Icon: Trophy },
  users: { label: 'People', Icon: Users },
  laptop: { label: 'Laptop', Icon: Laptop },
};

export const PROGRAM_ICON_KEYS = Object.keys(PROGRAM_ICONS) as ProgramIconKey[];
