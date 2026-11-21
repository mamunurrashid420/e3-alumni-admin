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
import logo from '@/assets/logo.jpg';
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
          'flex w-full items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors text-left hover:bg-sidebar-hover hover:text-white',
          containsCurrentPage ? 'text-white font-medium' : 'text-sidebar-foreground'
        )}
      >
        <Icon className="w-[18px] h-[18px] shrink-0" />
        <span className="flex-1">{label}</span>
        <ChevronDown className={cn('w-4 h-4 text-sidebar-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div id={id} className="ml-[21px] mt-0.5 pl-2 border-l border-sidebar-border space-y-0.5">
          {children}
        </div>
      )}
    </div>
  );
}

function SidebarNav({ onLinkClick }: { onLinkClick?: () => void }) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
      isActive
        ? 'bg-sidebar-active text-sidebar-active-foreground font-medium shadow-sm shadow-black/20'
        : 'text-sidebar-foreground hover:bg-sidebar-hover hover:text-white'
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
      <Table2 className="h-[18px] w-[18px] shrink-0" />
      <span>{list.name}</span>
    </NavLink>
  );

  return (
    <nav className="px-3 py-4 space-y-0.5">
      <NavLink
        to="/dashboard"
        className={linkClass}
        onClick={onLinkClick}
      >
        <LayoutDashboard className="h-[18px] w-[18px] shrink-0" />
        <span>Dashboard</span>
      </NavLink>
      <NavLink
        to="/applications"
        className={linkClass}
        onClick={onLinkClick}
      >
        <FileText className="h-[18px] w-[18px] shrink-0" />
        <span>Membership Applications</span>
      </NavLink>
      <NavLink
        to="/self-declarations"
        className={linkClass}
        onClick={onLinkClick}
      >
        <ClipboardCheck className="h-[18px] w-[18px] shrink-0" />
        <span>Self Declarations</span>
      </NavLink>
      <NavLink
        to="/members"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Users className="h-[18px] w-[18px] shrink-0" />
        <span>Members</span>
      </NavLink>
      <NavLink
        to="/blood-donors"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Droplets className="h-[18px] w-[18px] shrink-0" />
        <span>Blood Donors</span>
      </NavLink>
      <NavLink
        to="/payments"
        className={linkClass}
        onClick={onLinkClick}
      >
        <CreditCard className="h-[18px] w-[18px] shrink-0" />
        <span>Payments</span>
      </NavLink>
      <NavLink
        to="/scholarships"
        className={linkClass}
        onClick={onLinkClick}
      >
        <GraduationCap className="h-[18px] w-[18px] shrink-0" />
        <span>Scholarships</span>
      </NavLink>
      <NavLink
        to="/scholarship-applications"
        className={linkClass}
        onClick={onLinkClick}
      >
        <BookOpen className="h-[18px] w-[18px] shrink-0" />
        <span>Scholarship Applications</span>
      </NavLink>
      <NavLink
        to="/downloads"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Download className="h-[18px] w-[18px] shrink-0" />
        <span>Downloads</span>
      </NavLink>
      <NavLink
        to="/gallery"
        className={linkClass}
        onClick={onLinkClick}
      >
        <ImageIcon className="h-[18px] w-[18px] shrink-0" />
        <span>Gallery</span>
      </NavLink>
      <NavLink
        to="/notices"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Megaphone className="h-[18px] w-[18px] shrink-0" />
        <span>Notices</span>
      </NavLink>
      <NavLink
        to="/news"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Newspaper className="h-[18px] w-[18px] shrink-0" />
        <span>News</span>
      </NavLink>
      <NavLink
        to="/jobs"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Briefcase className="h-[18px] w-[18px] shrink-0" />
        <span>Jobs</span>
      </NavLink>
      <NavLink
        to="/events"
        className={linkClass}
        onClick={onLinkClick}
      >
        <Calendar className="h-[18px] w-[18px] shrink-0" />
        <span>Events</span>
      </NavLink>
      <div className="mt-3 pt-3 border-t border-sidebar-border space-y-0.5">
        <NavGroup label="Committees" icon={UsersRound} paths={COMMITTEE_PATHS}>
          <NavLink to="/about/committee-terms" className={linkClass} onClick={onLinkClick}>
            <CalendarRange className="h-[18px] w-[18px] shrink-0" />
            <span>Committee Terms</span>
          </NavLink>
          <NavLink to="/about/executive-committee" className={linkClass} onClick={onLinkClick}>
            <Users className="h-[18px] w-[18px] shrink-0" />
            <span>Executive Committee</span>
          </NavLink>
          <NavLink to="/about/advisory-body" className={linkClass} onClick={onLinkClick}>
            <ShieldCheck className="h-[18px] w-[18px] shrink-0" />
            <span>Advisory Body</span>
          </NavLink>
          <NavLink to="/about/convening-committee" className={linkClass} onClick={onLinkClick}>
            <UsersRound className="h-[18px] w-[18px] shrink-0" />
            <span>Founding Convening Committee</span>
          </NavLink>
          {SUB_COMMITTEES.map((committee) => (
            <NavLink
              key={committee.slug}
              to={`/committees/${committee.slug}`}
              className={linkClass}
              onClick={onLinkClick}
            >
              <Users className="h-[18px] w-[18px] shrink-0" />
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
            <GraduationCap className="h-[18px] w-[18px] shrink-0" />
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
            <Users className="h-[18px] w-[18px] shrink-0" />
            <span>Batch-wise Student List</span>
          </NavLink>
          <NavLink to="/lists/manage" className={linkClass} onClick={onLinkClick}>
            <Wrench className="h-[18px] w-[18px] shrink-0" />
            <span>Manage lists</span>
          </NavLink>
        </NavGroup>
        <NavLink
          to="/about/honor-board"
          className={linkClass}
          onClick={onLinkClick}
        >
          <Award className="h-[18px] w-[18px] shrink-0" />
          <span>Honor Board</span>
        </NavLink>
        <NavLink
          to="/about/batch-representatives"
          className={linkClass}
          onClick={onLinkClick}
        >
          <UserCircle className="h-[18px] w-[18px] shrink-0" />
          <span>Batch Representatives</span>
        </NavLink>
      </div>
      <div className="mt-3 pt-3 border-t border-sidebar-border space-y-0.5">
        <NavLink
          to="/programs"
          className={linkClass}
          onClick={onLinkClick}
        >
          <LayoutGrid className="h-[18px] w-[18px] shrink-0" />
          <span>Programs</span>
        </NavLink>
        <NavLink
          to="/constitution-pages"
          className={linkClass}
          onClick={onLinkClick}
        >
          <BookOpen className="h-[18px] w-[18px] shrink-0" />
          <span>Constitution</span>
        </NavLink>
        <NavLink
          to="/settings"
          className={linkClass}
          onClick={onLinkClick}
        >
          <Settings className="h-[18px] w-[18px] shrink-0" />
          <span>Site Settings</span>
        </NavLink>
      </div>
    </nav>
  );
}

/** Logo and app name at the top of the sidebar. */
function SidebarBrand() {
  return (
    <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-5">
      <img src={logo} alt="" className="h-9 w-9 rounded-full bg-white object-contain p-0.5" />
      <div className="leading-tight">
        <p className="text-sm font-semibold text-white">Alumni Admin</p>
        <p className="text-xs text-sidebar-muted">Super Admin</p>
      </div>
    </div>
  );
}

export function Sidebar({ open, onOpenChange }: SidebarProps) {
  const handleLinkClick = () => {
    onOpenChange?.(false);
  };

  return (
    <>
      {/* Desktop sidebar - fixed, only visible on lg+ */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:h-screen lg:fixed lg:left-0 lg:top-0 lg:z-20 bg-sidebar text-sidebar-foreground">
        <SidebarBrand />
        <div className="sidebar-scroll flex-1 min-h-0 overflow-y-auto">
          <SidebarNav />
        </div>
      </aside>

      {/* Mobile sidebar - Sheet, only visible below lg */}
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="left"
          className="w-64 p-0 lg:hidden flex flex-col overflow-hidden border-sidebar-border bg-sidebar text-sidebar-foreground [&>button]:text-sidebar-foreground"
        >
          <SidebarBrand />
          <div className="sidebar-scroll flex-1 min-h-0 overflow-y-auto">
            <SidebarNav onLinkClick={handleLinkClick} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
