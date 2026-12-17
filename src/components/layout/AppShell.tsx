import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarPlus,
  Calendar,
  ClipboardList,
  User,
  FileHeart,
  Bell,
  Stethoscope,
  Clock,
  Ban,
  Users,
  Settings,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  ChevronRight,
  MessageSquareHeart,
  Building2,
  Pill,
  FileText,
  FileCheck2,
} from 'lucide-react';
import {
  UserRole,
  ScreenId,
  User as UserType,
  NotificationItem,
} from '../../types';
import { NeuButton, NeuModal } from '../ui/NeumorphicPrimitives';
import { LanguageSelector } from '../common/LanguageSelector';
import { DarkModeToggle } from '../common/DarkModeToggle';
import { SettingsPopover } from '../common/SettingsPopover';
import { PWAInstallButton, OfflineIndicator } from '../common/PWAInstallControl';

interface AppShellProps {
  currentRole: UserRole;
  currentUser: UserType | null;
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onSwitchDemoRole: (role: UserRole) => void;
  onSignOut: () => void;
  onBookAppointmentClick: () => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  children: React.ReactNode;
}

interface SidebarNavItem {
  id: ScreenId;
  label: string;
  icon: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentRole,
  currentUser,
  currentScreen,
  onNavigate,
  onSwitchDemoRole,
  onSignOut,
  onBookAppointmentClick,
  notifications,
  onMarkNotificationRead,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [guestMobileMenuOpen, setGuestMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

  const activeRecipientIds = [
    currentUser?.id,
    currentUser?.patientId,
    currentUser?.doctorId,
  ].filter(Boolean) as string[];

  const roleNotifications = notifications.filter((n) => {
    if (n.recipientRole !== currentRole) return false;
    if (currentRole === 'admin') return true;
    if (currentRole === 'staff') {
      return !n.recipientId || n.recipientId === 'staff-all' || activeRecipientIds.includes(n.recipientId);
    }
    if (activeRecipientIds.length === 0) return false;
    return activeRecipientIds.includes(n.recipientId);
  });
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  // PUBLIC / GUEST SHELL: Enforces the 3-Zone Top Bar Contract
  if (currentRole === 'guest') {
    return (
      <div className="min-h-screen flex flex-col bg-[#E9EEF3] dark:bg-[#0B1020] text-[#172B4D] dark:text-[#F1F5F9]">
        {/* Top Bar Contract: Zone 1 (Single wordmark) — Zone 2 (4-5 clean text links) — Zone 3 (1-2 primary actions) */}
        <header className="sticky top-0 z-30 bg-[#E9EEF3]/95 dark:bg-[#0B1020]/95 backdrop-blur-xs border-b border-black/5 dark:border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          {/* Zone 1: Single brand wordmark presentation (Revision 1) */}
          <button
            type="button"
            onClick={() => {
              setGuestMobileMenuOpen(false);
              onNavigate('landing');
              setTimeout(() => {
                const el = document.getElementById('overview');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                else window.scrollTo({ top: 0, behavior: 'smooth' });
              }, 30);
            }}
            className="flex items-center gap-2.5 cursor-pointer text-left focus:outline-none"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#3478F6] to-[#16865C] flex items-center justify-center text-white font-black text-sm shadow-sm shrink-0">
              +
            </div>
            <div className="leading-tight">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#172B4D] dark:text-[#F1F5F9] font-display whitespace-nowrap">
                TeleHealth
              </span>
              <span className="block text-[10.5px] sm:text-xs font-bold tracking-wider text-[#64748B] dark:text-[#94A3B8] uppercase">
                Management System
              </span>
            </div>
          </button>

          {/* Zone 2: Clean text navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#64748B] dark:text-[#A7B4CC]" aria-label="Public navigation">
            <button
              type="button"
              onClick={() => {
                onNavigate('landing');
                setTimeout(() => {
                  const el = document.getElementById('overview');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  else window.scrollTo({ top: 0, behavior: 'smooth' });
                }, 30);
              }}
              className="hover:text-[#172B4D] dark:hover:text-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
            >
              Overview
            </button>
            <a
              href="#departments"
              onClick={(e) => {
                if (currentScreen !== 'landing') {
                  e.preventDefault();
                  onNavigate('landing');
                  setTimeout(() => {
                    document.getElementById('departments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }
              }}
              className="hover:text-[#172B4D] dark:hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              Departments
            </a>
            <button
              type="button"
              onClick={() => onNavigate('telehealth-assessment')}
              className="hover:text-[#172B4D] dark:hover:text-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
            >
              Symptom Assessment
            </button>
          </nav>

          {/* Zone 3: Settings popover & primary actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <SettingsPopover className="hidden sm:inline-block" />

            <div className="hidden sm:flex items-center gap-2 sm:gap-3">
              <NeuButton size="sm" onClick={() => onNavigate('sign-in')}>
                Sign In
              </NeuButton>
              <NeuButton variant="primary" size="sm" onClick={onBookAppointmentClick}>
                Book Appointment
              </NeuButton>
            </div>
            <div className="flex sm:hidden items-center">
              <NeuButton variant="primary" size="sm" onClick={onBookAppointmentClick}>
                Book
              </NeuButton>
            </div>
            <button
              type="button"
              onClick={() => setGuestMobileMenuOpen(!guestMobileMenuOpen)}
              aria-label={guestMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={guestMobileMenuOpen}
              className="md:hidden neu-btn w-9 h-9 rounded-xl flex items-center justify-center text-[#172B4D] dark:text-[#F1F5F9] cursor-pointer"
            >
              {guestMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer for Guest */}
        {guestMobileMenuOpen && (
          <div
            className="md:hidden fixed inset-x-0 top-[57px] bottom-0 z-40 bg-[#172B4D]/30 dark:bg-black/60 backdrop-blur-xs flex flex-col"
            onClick={() => setGuestMobileMenuOpen(false)}
          >
            <div
              className="bg-[#E9EEF3] dark:bg-[#10172A] border-b border-black/10 dark:border-white/10 shadow-lg px-5 py-4 space-y-4 animate-in slide-in-from-top-2 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <nav className="flex flex-col space-y-2 text-sm font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => {
                    setGuestMobileMenuOpen(false);
                    onNavigate('landing');
                    setTimeout(() => {
                      const el = document.getElementById('overview');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      else window.scrollTo({ top: 0, behavior: 'smooth' });
                    }, 30);
                  }}
                  className="w-full text-left py-2.5 px-3.5 rounded-xl neu-btn text-xs font-semibold hover:text-[#3478F6] transition-colors cursor-pointer"
                >
                  Overview
                </button>
                <a
                  href="#departments"
                  onClick={(e) => {
                    setGuestMobileMenuOpen(false);
                    if (currentScreen !== 'landing') {
                      e.preventDefault();
                      onNavigate('landing');
                      setTimeout(() => {
                        document.getElementById('departments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 50);
                    } else {
                      setTimeout(() => {
                        document.getElementById('departments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 50);
                    }
                  }}
                  className="w-full text-left py-2.5 px-3.5 rounded-xl neu-btn text-xs font-semibold hover:text-[#3478F6] transition-colors"
                >
                  Departments
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setGuestMobileMenuOpen(false);
                    onNavigate('telehealth-assessment');
                  }}
                  className="w-full text-left py-2.5 px-3.5 rounded-xl neu-btn text-xs font-semibold hover:text-[#3478F6] transition-colors cursor-pointer"
                >
                  Symptom Assessment
                </button>
              </nav>

              <div className="pt-3 border-t border-black/5 dark:border-white/10 flex flex-col gap-2.5">
                <PWAInstallButton compact fullWidth />
                <DarkModeToggle variant="mobile" />
                <LanguageSelector variant="mobile" />
                <div className="flex flex-col gap-2 pt-1">
                  <NeuButton
                    size="sm"
                    className="w-full justify-center"
                    onClick={() => {
                      setGuestMobileMenuOpen(false);
                      onNavigate('sign-in');
                    }}
                  >
                    Sign In
                  </NeuButton>
                  <NeuButton
                    variant="primary"
                    size="sm"
                    className="w-full justify-center"
                    onClick={() => {
                      setGuestMobileMenuOpen(false);
                      onBookAppointmentClick();
                    }}
                  >
                    Book Appointment
                  </NeuButton>
                </div>
              </div>
            </div>
          </div>
        )}

        <main className="relative isolate overflow-hidden flex-1 bg-[radial-gradient(ellipse_80%_55%_at_18%_12%,rgba(52,120,246,0.14),transparent_65%),radial-gradient(ellipse_75%_55%_at_85%_82%,rgba(22,134,92,0.10),transparent_65%),linear-gradient(180deg,#E2E9F2_0%,#E9EEF3_45%,#DDE6F1_100%)] dark:bg-[#0B1020] dark:bg-[radial-gradient(ellipse_80%_55%_at_18%_12%,rgba(52,120,246,0.12),transparent_65%),radial-gradient(ellipse_75%_55%_at_85%_82%,rgba(22,134,92,0.08),transparent_65%),linear-gradient(180deg,#0B1020_0%,#10172A_50%,#0B1020_100%)]">
          {/* Designed Architectural Clinical Background Layer */}
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
            {/* Precision Clinical Coordinate Grid */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(23,43,77,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(23,43,77,0.035)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_90%_85%_at_50%_35%,#000_55%,transparent_100%)]" />

            {/* Soft Ambient Light Accents */}
            <div className="absolute -top-24 -left-24 w-[480px] h-[480px] rounded-full bg-[#3478F6]/12 dark:bg-[#3478F6]/15 blur-3xl pointer-events-none" />
            <div className="absolute top-[28%] -right-28 w-[440px] h-[440px] rounded-full bg-[#60A5FA]/14 dark:bg-[#60A5FA]/8 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-28 left-[22%] w-[520px] h-[360px] rounded-full bg-[#16865C]/8 dark:bg-[#16865C]/5 blur-3xl pointer-events-none" />

            {/* Subtle Architectural Contour Rings & Medical Crosshair Accents */}
            <svg
              className="absolute top-0 right-0 w-[680px] h-[680px] text-[#3478F6]/[0.07] dark:text-[#3478F6]/[0.10] -translate-y-1/4 translate-x-1/5 pointer-events-none"
              viewBox="0 0 600 600"
              fill="none"
            >
              <circle cx="300" cy="300" r="140" stroke="currentColor" strokeWidth="1.25" strokeDasharray="6 6" />
              <circle cx="300" cy="300" r="210" stroke="currentColor" strokeWidth="1.25" />
              <circle cx="300" cy="300" r="280" stroke="currentColor" strokeWidth="1" strokeDasharray="3 8" />
              <path d="M300 10V590M10 300H590" stroke="currentColor" strokeWidth="0.75" />
            </svg>

            <svg
              className="absolute bottom-8 left-0 w-[560px] h-[320px] text-[#172B4D]/[0.045] dark:text-white/[0.04] -translate-x-16 pointer-events-none"
              viewBox="0 0 560 320"
              fill="none"
            >
              <path
                d="M0 240 C 140 160, 260 290, 400 190 C 470 140, 520 165, 560 120"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M0 280 C 150 200, 280 310, 420 220 C 485 175, 525 195, 560 155"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
            </svg>
          </div>
          {children}
        </main>
        <OfflineIndicator />
      </div>
    );
  }

  // AUTHENTICATED ROLE-BASED NAVIGATION ITEMS
  const getRoleNavItems = (): SidebarNavItem[] => {
    if (currentRole === 'patient') {
      return [
        { id: 'patient-dashboard', label: 'Patient Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'book-appointment', label: 'Book Appointment', icon: <CalendarPlus className="w-4 h-4" /> },
        { id: 'doctor-availability', label: 'Doctor Availability', icon: <Calendar className="w-4 h-4" /> },
        { id: 'my-appointments', label: 'My Appointments', icon: <ClipboardList className="w-4 h-4" /> },
        { id: 'patient-receipts', label: 'Prescriptions (Rx)', icon: <Pill className="w-4 h-4" /> },
        { id: 'patient-medical-certificates', label: 'Medical Certificates', icon: <FileText className="w-4 h-4" /> },
        { id: 'patient-profile', label: 'Patient Profile', icon: <User className="w-4 h-4" /> },
        { id: 'patient-notifications', label: 'Notification Center', icon: <Bell className="w-4 h-4" /> },
      ];
    }

    if (currentRole === 'doctor') {
      return [
        { id: 'doctor-dashboard', label: 'Doctor Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'doctor-calendar', label: 'Physician Calendar', icon: <Calendar className="w-4 h-4" /> },
        { id: 'appointment-request-review', label: 'Request Reviews', icon: <ClipboardList className="w-4 h-4" /> },
        { id: 'doctor-receipts', label: 'Prescriptions (Rx)', icon: <Pill className="w-4 h-4" /> },
        { id: 'doctor-medical-certificates', label: 'Medical Certificates', icon: <FileCheck2 className="w-4 h-4" /> },
        { id: 'schedule-availability', label: 'Schedule & Availability', icon: <Clock className="w-4 h-4" /> },
        { id: 'doctor-profile', label: 'Physician Profile', icon: <User className="w-4 h-4" /> },
        { id: 'doctor-notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
      ];
    }

    if (currentRole === 'staff') {
      return [
        { id: 'staff-dashboard', label: 'Staff Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'staff-medical-certificates', label: 'Medical Certificates', icon: <FileCheck2 className="w-4 h-4" /> },
        { id: 'staff-patients', label: 'Patient Lookup', icon: <Users className="w-4 h-4" /> },
        { id: 'staff-notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
      ];
    }

    // Admin
    return [
      { id: 'admin-dashboard', label: 'Admin Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'patient-management', label: 'Patient Management', icon: <Users className="w-4 h-4" /> },
      { id: 'doctor-management', label: 'Doctor Management', icon: <Stethoscope className="w-4 h-4" /> },
      { id: 'appointment-management', label: 'Appointments & Scheduling', icon: <ClipboardList className="w-4 h-4" /> },
      { id: 'physician-leave-approvals', label: 'Physician Leave', icon: <Clock className="w-4 h-4" /> },
      { id: 'admin-receipts', label: 'Prescriptions (Rx)', icon: <Pill className="w-4 h-4" /> },
      { id: 'departments-appointment-types', label: 'Depts & Visit Types', icon: <Building2 className="w-4 h-4" /> },
      { id: 'notification-system-settings', label: 'System Settings', icon: <Settings className="w-4 h-4" /> },
      { id: 'audit-log', label: 'Audit Log', icon: <ShieldCheck className="w-4 h-4" /> },
    ];
  };

  const navItems = getRoleNavItems();

  return (
    <div className="min-h-screen flex bg-[#E9EEF3] dark:bg-[#0B1020] text-[#172B4D] dark:text-[#F1F5F9]">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden md:flex flex-col justify-between sticky top-0 h-screen overflow-y-auto border-r border-black/5 dark:border-white/10 bg-[#E9EEF3] dark:bg-[#10172A] transition-all shrink-0 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } p-4`}
        aria-label="Role navigation sidebar"
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => onNavigate(navItems[0].id)}
                className="flex items-center gap-2 cursor-pointer text-left focus:outline-none"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#3478F6] to-[#16865C] flex items-center justify-center text-white font-black text-xs shadow-xs shrink-0">
                  +
                </div>
                <div className="leading-tight">
                  <span className="text-base font-extrabold tracking-tight text-[#172B4D] dark:text-[#F1F5F9] font-display">
                    TeleHealth
                  </span>
                  <span className="block text-[10.5px] font-bold tracking-wider text-[#64748B] dark:text-[#94A3B8] uppercase">
                    Management System
                  </span>
                </div>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="neu-btn w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172B4D] cursor-pointer"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const isActive = currentScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'neu-btn-primary text-white'
                      : 'text-[#64748B] hover:text-[#172B4D] hover:bg-white/40'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sign Out & Architecture Footer */}
        <div className="pt-4 border-t border-black/5 dark:border-white/10 space-y-2">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => onNavigate('use-case-diagram')}
              className="w-full neu-btn px-2.5 py-1.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-[#3478F6] dark:text-[#60A5FA] cursor-pointer hover:bg-white/40"
            >
              <span>Use Case Diagram</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSignOutConfirmOpen(true)}
            className="w-full neu-btn px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold text-[#C63D4D] cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-[#E9EEF3]/95 dark:bg-[#0B1020]/95 backdrop-blur-xs border-b border-black/5 dark:border-white/10 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden neu-btn w-9 h-9 rounded-xl flex items-center justify-center text-[#172B4D] dark:text-[#F1F5F9]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-semibold text-[#64748B] dark:text-[#A7B4CC] truncate">
              <span className="capitalize font-bold text-[#172B4D] dark:text-[#F1F5F9]">{currentRole} Workspace</span>
              <span className="mx-2">/</span>
              <span className="text-[#3478F6] dark:text-[#60A5FA] font-semibold">
                {navItems.find((i) => i.id === currentScreen)?.label || 'Clinical View'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <SettingsPopover className="hidden sm:inline-block" />
            {/* Notification Bell with Unread Count */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="neu-btn w-10 h-10 rounded-xl flex items-center justify-center text-[#172B4D] relative cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#C63D4D] text-white text-[11px] font-mono-tabular font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 neu-raised-lg rounded-2xl p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between border-b border-black/5 pb-2">
                    <span className="text-sm font-bold text-[#172B4D]">
                      Notifications ({unreadCount} Unread)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifDropdownOpen(false);
                        if (currentRole === 'patient') onNavigate('patient-notifications');
                        else if (currentRole === 'doctor') onNavigate('doctor-notifications');
                        else if (currentRole === 'staff') onNavigate('staff-notifications');
                      }}
                      className="text-xs text-[#3478F6] font-semibold hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {roleNotifications.length === 0 ? (
                      <div className="neu-inset-sm rounded-xl p-4 text-center text-sm text-[#64748B]">
                        No notifications for your account yet.
                      </div>
                    ) : (
                      roleNotifications.slice(0, 4).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            onMarkNotificationRead(n.id);
                            setNotifDropdownOpen(false);
                            if (currentRole === 'patient') onNavigate('patient-notifications');
                            if (currentRole === 'doctor') onNavigate('doctor-notifications');
                            if (currentRole === 'staff') onNavigate('staff-notifications');
                          }}
                          className="neu-inset-sm rounded-xl p-2.5 text-xs cursor-pointer hover:bg-white/40"
                        >
                          <div className="font-bold text-[#172B4D] text-sm">{n.title}</div>
                          <p className="text-xs text-[#64748B] line-clamp-2 mt-0.5">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill */}
            <div className="neu-inset rounded-xl px-3 py-1.5 flex items-center gap-2.5 text-xs">
              <div className="w-7 h-7 rounded-lg bg-[#3478F6] text-white font-bold flex items-center justify-center shrink-0">
                {currentUser?.fullName.charAt(0) || 'U'}
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="font-bold text-sm text-[#172B4D] dark:text-[#F1F5F9] truncate max-w-[140px]">
                  {currentUser?.fullName}
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#94A3B8] capitalize">{currentRole} Portal</div>
              </div>
            </div>

            {/* Header Direct Logout / Sign Out Action (Revision 10) */}
            <button
              type="button"
              onClick={() => setSignOutConfirmOpen(true)}
              title="Sign Out of Portal"
              aria-label="Sign Out of Portal"
              className="neu-btn px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#C63D4D] hover:bg-[#C63D4D]/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden bg-[#172B4D]/40 dark:bg-black/60 backdrop-blur-xs flex">
            <div className="w-72 bg-[#E9EEF3] dark:bg-[#10172A] h-full p-5 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-extrabold text-[#172B4D] dark:text-[#F1F5F9]">TeleHealth</span>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close menu"
                    className="neu-btn w-8 h-8 rounded-lg flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="space-y-1.5">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        setMobileDrawerOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                        currentScreen === item.id
                          ? 'neu-btn-primary text-white'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </nav>
              </div>

              <div className="space-y-3 pt-4 border-t border-black/5">
                <PWAInstallButton compact fullWidth />
                <DarkModeToggle variant="mobile" />
                <LanguageSelector variant="mobile" />
                <NeuButton
                  variant="danger"
                  className="w-full"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    setSignOutConfirmOpen(true);
                  }}
                >
                  Sign Out
                </NeuButton>
              </div>
            </div>
          </div>
        )}

        {/* Main Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Sign Out Confirmation Modal */}
      <NeuModal
        isOpen={signOutConfirmOpen}
        onClose={() => setSignOutConfirmOpen(false)}
        title="Confirm Sign Out"
        subtitle="End current TeleHealth session"
        footer={
          <>
            <NeuButton onClick={() => setSignOutConfirmOpen(false)}>Cancel</NeuButton>
            <NeuButton
              variant="danger"
              onClick={() => {
                setSignOutConfirmOpen(false);
                onSignOut();
              }}
            >
              Sign Out to Public Landing
            </NeuButton>
          </>
        }
      >
        <p className="text-xs text-[#64748B]">
          Are you sure you want to sign out of your current session? Any unsaved form changes will be cleared.
        </p>
      </NeuModal>
      <OfflineIndicator />
    </div>
  );
};
