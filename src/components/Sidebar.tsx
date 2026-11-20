import { useEffect, useId, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  type LucideIcon,
  LayoutDashboard,
  FileText,
  Users,
  CreditCard,
  ClipboardCheck,
  UsersRound,
  ShieldCheck,
  Award,
  UserCircle,
  Download,
  Calendar,
  GraduationCap,
  BookOpen,
  Droplets,
  ImageIcon,
  Megaphone,
  Newspaper,
  Briefcase,
  Settings,
  LayoutGrid,
  CalendarRange,
  School,
  ListChecks,
  HeartPulse,
  FolderOpen,
  Table2,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SUB_COMMITTEES } from '@/lib/subCommittees';
import { useDataListsStore } from '@/stores/dataListsStore';
import type { DataList } from '@/types/api';
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet';

interface SidebarProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const COMMITTEE_PATHS = [
  '/about/committee-terms',
  '/about/executive-committee',
  '/about/advisory-body',
  '/about/convening-committee',
  '/committees/',
];

interface NavGroupProps {
  label: string;
  icon: LucideIcon;
  /** Path prefixes that belong to the group; the group starts open on any of them. */
  paths: string[];
  children: ReactNode;
}

/** A collapsible sidebar section. */
function NavGroup({ label, icon: Icon, paths, children }: NavGroupProps) {
  const { pathname } = useLocation();
  const containsCurrentPage = paths.some((path) => pathname.startsWith(path));
  const [open, setOpen] = useState(containsCurrentPage);
  const id = useId();
  // Open when the current page joins the group later, e.g. a built list once the lists have loaded.
  const [wasCurrent, setWasCurrent] = useState(containsCurrentPage);
  if (containsCurrentPage !== wasCurrent) {
    setWasCurrent(containsCurrentPage);
    if (containsCurrentPage) setOpen(true);
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={id}
        className={cn(
          'flex w-full items-center gap-3 px-4 py-3 rounded-lg transition-colors text-left hover:bg-gray-50',
          containsCurrentPage ? 'text-blue-700 font-medium' : 'text-gray-700'
        )}
      >
        <Icon className="w-5 h-5" />
        <span className="flex-1">{label}</span>
        <ChevronDown className={cn('w-4 h-4 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div id={id} className="ml-4 pl-2 border-l space-y-1">
          {children}
        </div>
      )}
    </div>
  );
}

function SidebarNav({ onLinkClick }: { onLinkClick?: () => void }) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
      isActive
        ? 'bg-blue-50 text-blue-700 font-medium'
        : 'text-gray-700 hover:bg-gray-50'
    );
  const { lists, loaded, load } = useDataListsStore();
  useEffect(() => {
    if (!loaded) load();
  }, [loaded, load]);
  /** Built lists of one sidebar group, in their order. */
  const groupLists = (group: string) => lists.filter((list) => list.group === group);
  const otherGroups = [...new Set(lists.map((list) => list.group))].filter(
    (group) => group !== 'Services' && group !== 'School'
  );
  const listPaths = (groupItems: DataList[]) => groupItems.map((list) => `/data-lists/${list.slug}`);
  const listLink = (list: DataList) => (
    <NavLink key={list.slug} to={`/data-lists/${list.slug}`} className={linkClass} onClick={onLinkClick}>
      <Table2 className="w-5 h-5 shrink-0" />
      <span>{list.name}</span>
    </NavLink>
  );

  return (
    <nav className="p-4 space-y-2">
      <NavLink
        to="/dashboard"
        className={linkClass}
        onClick={onLinkClick}
      >
        <LayoutDashboard className="w-5 h-5" />
        <span>Dashboard</span>
      </NavLink>
      <NavLink
        to="/applications"
        className={linkClass}
        onClick={onLinkClick}
      >
        <FileText className="w-5 h-5" />
        <span>Membership Applications</span>
      </NavLink>
      <NavLink
        to="/self-declarations"
        className={linkClass}
        onClick={onLinkClick}
      >
        <ClipboardCheck className="w-5 h-5" />
        <span>Self Declarations</span>
      </NavLink>
      <NavLink
        to="/members"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Users className="w-5 h-5" />
        <span>Members</span>
      </NavLink>
      <NavLink
        to="/blood-donors"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Droplets className="w-5 h-5" />
        <span>Blood Donors</span>
      </NavLink>
      <NavLink
        to="/payments"
        className={linkClass}
        onClick={onLinkClick}
      >
        <CreditCard className="w-5 h-5" />
        <span>Payments</span>
      </NavLink>
      <NavLink
        to="/scholarships"
        className={linkClass}
        onClick={onLinkClick}
      >
        <GraduationCap className="w-5 h-5" />
        <span>Scholarships</span>
      </NavLink>
      <NavLink
        to="/scholarship-applications"
        className={linkClass}
        onClick={onLinkClick}
      >
        <BookOpen className="w-5 h-5" />
        <span>Scholarship Applications</span>
      </NavLink>
      <NavLink
        to="/downloads"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Download className="w-5 h-5" />
        <span>Downloads</span>
      </NavLink>
      <NavLink
        to="/gallery"
        className={linkClass}
        onClick={onLinkClick}
      >
        <ImageIcon className="w-5 h-5" />
        <span>Gallery</span>
      </NavLink>
      <NavLink
        to="/notices"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Megaphone className="w-5 h-5" />
        <span>Notices</span>
      </NavLink>
      <NavLink
        to="/news"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Newspaper className="w-5 h-5" />
        <span>News</span>
      </NavLink>
      <NavLink
        to="/jobs"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Briefcase className="w-5 h-5" />
        <span>Jobs</span>
      </NavLink>
      <NavLink
        to="/events"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Calendar className="w-5 h-5" />
        <span>Events</span>
      </NavLink>
      <div className="pt-4 border-t">
        <NavGroup label="Committees" icon={UsersRound} paths={COMMITTEE_PATHS}>
          <NavLink to="/about/committee-terms" className={linkClass} onClick={onLinkClick}>
            <CalendarRange className="w-5 h-5" />
            <span>Committee Terms</span>
          </NavLink>
          <NavLink to="/about/executive-committee" className={linkClass} onClick={onLinkClick}>
            <Users className="w-5 h-5" />
            <span>Executive Committee</span>
          </NavLink>
          <NavLink to="/about/advisory-body" className={linkClass} onClick={onLinkClick}>
            <ShieldCheck className="w-5 h-5" />
            <span>Advisory Body</span>
          </NavLink>
          <NavLink to="/about/convening-committee" className={linkClass} onClick={onLinkClick}>
            <UsersRound className="w-5 h-5" />
            <span>Founding Convening Committee</span>
          </NavLink>
          {SUB_COMMITTEES.map((committee) => (
            <NavLink
              key={committee.slug}
              to={`/committees/${committee.slug}`}
              className={linkClass}
              onClick={onLinkClick}
            >
              <Users className="w-5 h-5 shrink-0" />
              <span>{committee.shortLabel}</span>
            </NavLink>
          ))}
        </NavGroup>
        {groupLists('Services').length > 0 && (
          <NavGroup label="Services" icon={HeartPulse} paths={listPaths(groupLists('Services'))}>
            {groupLists('Services').map(listLink)}
          </NavGroup>
        )}
        <NavGroup label="School" icon={School} paths={['/school/', ...listPaths(groupLists('School'))]}>
          <NavLink to="/school/teachers" className={linkClass} onClick={onLinkClick}>
            <GraduationCap className="w-5 h-5" />
            <span>Teachers &amp; Staff</span>
          </NavLink>
          {groupLists('School').map(listLink)}
        </NavGroup>
        {otherGroups.map((group) => (
          <NavGroup key={group} label={group} icon={FolderOpen} paths={listPaths(groupLists(group))}>
            {groupLists(group).map(listLink)}
          </NavGroup>
        ))}
        <NavGroup label="Lists" icon={ListChecks} paths={['/lists/']}>
          <NavLink to="/lists/batch-students" className={linkClass} onClick={onLinkClick}>
            <Users className="w-5 h-5" />
            <span>Batch-wise Student List</span>
          </NavLink>
          <NavLink to="/lists/manage" className={linkClass} onClick={onLinkClick}>
            <Wrench className="w-5 h-5" />
            <span>Manage lists</span>
          </NavLink>
        </NavGroup>
        <NavLink
          to="/about/honor-board"
          className={linkClass}
          onClick={onLinkClick}
        >
          <Award className="w-5 h-5" />
          <span>Honor Board</span>
        </NavLink>
        <NavLink
          to="/about/batch-representatives"
          className={linkClass}
          onClick={onLinkClick}
        >
          <UserCircle className="w-5 h-5" />
          <span>Batch Representatives</span>
        </NavLink>
      </div>
      <div className="pt-4 border-t">
        <NavLink
          to="/programs"
          className={linkClass}
          onClick={onLinkClick}
        >
          <LayoutGrid className="w-5 h-5" />
          <span>Programs</span>
        </NavLink>
        <NavLink
          to="/constitution-pages"
          className={linkClass}
          onClick={onLinkClick}
        >
          <BookOpen className="w-5 h-5" />
          <span>Constitution</span>
        </NavLink>
        <NavLink
          to="/settings"
          className={linkClass}
          onClick={onLinkClick}
        >
          <Settings className="w-5 h-5" />
          <span>Site Settings</span>
        </NavLink>
      </div>
    </nav>
  );
}

export function Sidebar({ open, onOpenChange }: SidebarProps) {
  const handleLinkClick = () => {
    onOpenChange?.(false);
  };

  return (
    <>
      {/* Desktop sidebar - fixed, only visible on lg+ */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:bg-white lg:border-r lg:h-[calc(100vh-4rem)] lg:fixed lg:left-0 lg:top-16 lg:overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto">
          <SidebarNav />
        </div>
      </aside>

      {/* Mobile sidebar - Sheet, only visible below lg */}
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="left" className="w-64 p-0 lg:hidden flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto">
            <SidebarNav onLinkClick={handleLinkClick} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
