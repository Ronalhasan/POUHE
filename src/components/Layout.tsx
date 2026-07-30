/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  BookOpen, 
  Layers, 
  Users, 
  Award, 
  CalendarCheck, 
  FileSpreadsheet, 
  ClipboardList, 
  User, 
  LogOut, 
  Menu, 
  X, 
  Sun, 
  Moon, 
  ChevronRight,
  Sparkles,
  FolderOpen,
  FileSignature,
  UserCheck,
  MessageSquare,
  SlidersHorizontal
} from 'lucide-react';
import { dbInstance } from '../lib/storage';

interface LayoutProps {
  children: React.ReactNode;
  activeMenu: string;
  setActiveMenu: (menu: string) => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
  onLogout: () => void;
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
  studentNis?: string | null;
  onStudentNisChange?: (nis: string | null) => void;
}

export default function Layout({ 
  children, 
  activeMenu, 
  setActiveMenu, 
  isDarkMode, 
  setIsDarkMode, 
  onLogout,
  userRole = 'teacher',
  studentNis = null,
  onStudentNisChange
}: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [profile, setProfile] = useState(dbInstance.getProfile());
  const [sessionUserId, setSessionUserId] = useState(() => sessionStorage.getItem('guruku_session_user_id') || '');
  const [updateTick, setUpdateTick] = useState(0);
  const [appName, setAppName] = useState(() => dbInstance.getAppName());
  const [appLogo, setAppLogo] = useState(() => dbInstance.getAppLogo());

  React.useEffect(() => {
    const handleConfigUpdate = () => {
      setAppName(dbInstance.getAppName());
      setAppLogo(dbInstance.getAppLogo());
    };
    window.addEventListener('pouhe_config_updated', handleConfigUpdate);
    return () => {
      window.removeEventListener('pouhe_config_updated', handleConfigUpdate);
    };
  }, []);

  React.useEffect(() => {
    const handleStorageUpdate = () => {
      setSessionUserId(sessionStorage.getItem('guruku_session_user_id') || '');
      setProfile(dbInstance.getProfile());
      setUpdateTick(t => t + 1);
    };
    window.addEventListener('guruku_profile_updated', handleStorageUpdate);
    window.addEventListener('guruku_db_synced', handleStorageUpdate);
    return () => {
      window.removeEventListener('guruku_profile_updated', handleStorageUpdate);
      window.removeEventListener('guruku_db_synced', handleStorageUpdate);
    };
  }, []);

  const sessionEmail = sessionStorage.getItem('guruku_session_email') || '';
  const activeNis = studentNis || sessionStorage.getItem('guruku_session_nis') || '';

  const currentKepsek = userRole === 'kepsek'
    ? dbInstance.getKepsekAccounts().find(k => k.id === sessionUserId || k.email === sessionEmail) || dbInstance.getKepsekAccounts()[0]
    : null;

  const currentParent = userRole === 'parent'
    ? dbInstance.getPerwalianAccounts().find(p => p.id === sessionUserId || p.email === sessionEmail || p.studentNis === activeNis) || dbInstance.getPerwalianAccounts()[0]
    : null;

  const currentGuru = userRole === 'teacher'
    ? dbInstance.getGuruAccounts().find(g => g.id === sessionUserId || g.email === sessionEmail)
    : null;

  const currentAdmin = userRole === 'admin'
    ? dbInstance.getAdminAccounts().find(a => a.id === sessionUserId || a.email === sessionEmail)
    : null;

  const student = userRole === 'student'
    ? (dbInstance.getStudents().find(s => s.id === sessionUserId || s.nis === activeNis || (sessionEmail && s.email && s.email.toLowerCase() === sessionEmail.toLowerCase()))
       || dbInstance.getStudents().find(s => s.nis === activeNis)
       || dbInstance.getStudents()[0])
    : null;

  const studentClass = student
    ? dbInstance.getClasses().find(c => c.id === student.classId)
    : null;

  const menuGroups = userRole === 'student'
    ? [
        {
          title: "Menu Siswa",
          items: [
            { id: "assignments", label: "Tugas Saya", icon: FileSignature },
            { id: "attendance", label: "Presensi Hari Ini", icon: CalendarCheck },
            { id: "feedback", label: "Forum Orang Tua", icon: MessageSquare },
            { id: "grades", label: "Daftar Nilai", icon: Award },
            { id: "students", label: "Daftar Siswa", icon: Users },
            { id: "classes", label: "Daftar Kelas", icon: Layers },
            { id: "profile", label: "Profil Saya", icon: User }
          ]
        }
      ]
    : userRole === 'parent'
    ? [
        {
          title: "Menu Utama Perwalian",
          items: [
            { id: "dashboard", label: "Dashboard Utama", icon: LayoutDashboard }
          ]
        },
        {
          title: "Data Master",
          items: [
            { id: "classes", label: "Data Kelas", icon: Layers },
            { id: "subjects", label: "Mata Pelajaran", icon: BookOpen },
            { id: "students", label: "Data Siswa", icon: Users }
          ]
        },
        {
          title: "Data Akademik (Pantau)",
          items: [
            { id: "assignments", label: "Tugas Siswa", icon: FileSignature },
            { id: "grades", label: "Nilai Siswa", icon: Award },
            { id: "attendance", label: "Presensi", icon: CalendarCheck },
            { id: "journals", label: "Jurnal Mengajar", icon: ClipboardList }
          ]
        },
        {
          title: "Komunikasi & Laporan",
          items: [
            { id: "feedback", label: "Feedback Orang Tua", icon: MessageSquare },
            { id: "reports", label: "Cetak Laporan", icon: FileSpreadsheet }
          ]
        }
      ]
    : userRole === 'kepsek'
    ? [
        {
          title: "Menu Kepala Sekolah",
          items: [
            { id: "dashboard", label: "Dashboard Utama", icon: LayoutDashboard }
          ]
        },
        {
          title: "Data Master",
          items: [
            { id: "classes", label: "Data Kelas", icon: Layers },
            { id: "subjects", label: "Mata Pelajaran", icon: BookOpen },
            { id: "students", label: "Data Siswa", icon: Users },
            { id: "perwalian", label: "Data Perwalian", icon: Users },
            { id: "kepsek", label: "Data Kepala Sekolah", icon: UserCheck }
          ]
        },
        {
          title: "Akademik & Jurnal",
          items: [
            { id: "grades", label: "Nilai Siswa", icon: Award },
            { id: "attendance", label: "Presensi", icon: CalendarCheck },
            { id: "journals", label: "Jurnal Mengajar", icon: ClipboardList }
          ]
        },
        {
          title: "Laporan",
          items: [
            { id: "feedback", label: "Aduan & Feedback", icon: MessageSquare },
            { id: "reports", label: "Cetak Laporan", icon: FileSpreadsheet }
          ]
        }
      ]
    : userRole === 'admin'
    ? [
        {
          title: "Menu Utama",
          items: [
            { id: "dashboard", label: "Dashboard", icon: LayoutDashboard }
          ]
        },
        {
          title: "Data Master",
          items: [
            { id: "classes", label: "Kelas", icon: Layers },
            { id: "subjects", label: "Mata Pelajaran", icon: BookOpen },
            { id: "kepsek", label: "Kepala Sekolah", icon: UserCheck },
            { id: "teachers", label: "Guru", icon: User },
            { id: "perwalian", label: "Perwalian", icon: Users },
            { id: "students", label: "Siswa", icon: Users }
          ]
        },
        {
          title: "Akademik",
          items: [
            { id: "grades", label: "Nilai Siswa", icon: Award },
            { id: "assignments", label: "Tugas Siswa", icon: FileSignature },
            { id: "attendance", label: "Presensi", icon: CalendarCheck }
          ]
        },
        {
          title: "Laporan",
          items: [
            { id: "feedback", label: "Feedback Orang Tua", icon: MessageSquare },
            { id: "reports", label: "Cetak Laporan", icon: FileSpreadsheet }
          ]
        },
        {
          title: "Pengaturan",
          items: [
            { id: "settings", label: "Setelan", icon: SlidersHorizontal }
          ]
        }
      ]
    : [
        {
          title: "Data Master",
          items: [
            { id: "classes", label: "Data Kelas", icon: Layers },
            { id: "subjects", label: "Mata Pelajaran", icon: BookOpen }
          ]
        },
        {
          title: "Menu Akademik Guru",
          items: [
            { id: "assignments", label: "Tugas Siswa", icon: FileSignature },
            { id: "grades", label: "Nilai Siswa", icon: Award },
            { id: "attendance", label: "Presensi", icon: CalendarCheck }
          ]
        },
        {
          title: "Laporan & Feedback",
          items: [
            { id: "feedback", label: "Feedback Orang Tua", icon: MessageSquare },
            { id: "reports", label: "Cetak Laporan", icon: FileSpreadsheet }
          ]
        }
      ];

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <div className={`min-h-screen font-sans flex print:block print:bg-white print:text-black ${isDarkMode ? 'dark bg-[#12121c] text-gray-200' : 'bg-[#f5f5f9] text-gray-700'} transition-colors duration-200`}>
      
      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div 
          onClick={toggleSidebar} 
          className="lg:hidden fixed inset-0 bg-black/40 backdrop-blur-xs z-40 transition-opacity"
        />
      )}

      {/* Sidebar Element */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-[#1e1e2d] border-r border-gray-100 dark:border-gray-800/80
        transform transition-transform duration-300 lg:translate-x-0 lg:static lg:block print:hidden
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Sidebar Header */}
        <div className="h-20 flex items-center justify-between px-6 border-b border-gray-50 dark:border-gray-800/40">
          <div className="flex items-center gap-3 overflow-hidden">
            {appLogo ? (
              <img src={appLogo} alt="App Logo" className="w-10 h-10 object-contain rounded-xl shadow-sm" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#696cff] to-[#7f82ff] flex items-center justify-center text-white font-black text-xl shadow-lg shadow-[#696cff]/20 shrink-0">
                {appName.split(' ')[0]?.charAt(0) || 'P'}
              </div>
            )}
            <div className="min-w-0">
              <span className="font-bold text-sm tracking-tight text-gray-800 dark:text-gray-100 block truncate leading-tight">
                {appName.split(' ')[0]}
              </span>
              <span className="text-[9px] text-gray-400 font-semibold tracking-wide mt-0.5 block truncate">
                {appName.substring(appName.indexOf('(') + 1, appName.length - 1) || 'Platform Evaluasi'}
              </span>
            </div>
          </div>
          <button onClick={toggleSidebar} className="lg:hidden text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Navigation */}
        <nav className="p-4 space-y-6 overflow-y-auto max-h-[calc(100vh-80px)]">
          {menuGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1.5">
              <span className="px-3 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">
                {group.title}
              </span>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const IconComponent = item.icon;
                  const isActive = activeMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveMenu(item.id);
                        // Auto close sidebar on mobile
                        if (window.innerWidth < 1024) {
                          setIsSidebarOpen(false);
                        }
                      }}
                      className={`
                        w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                        ${isActive 
                          ? 'bg-[#696cff]/10 text-[#696cff] dark:bg-[#696cff]/20' 
                          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/30 hover:text-gray-900 dark:hover:text-gray-100'}
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <IconComponent className={`w-4.5 h-4.5 transition-colors ${isActive ? 'text-[#696cff]' : 'text-gray-400 dark:text-gray-500'}`} />
                        <span>{item.label}</span>
                      </div>
                      {isActive && <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Logout Button */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
            >
              <LogOut className="w-4.5 h-4.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden print:block print:min-h-0 print:overflow-visible">
        
        {/* Navbar */}
        <header className="h-20 bg-white dark:bg-[#1e1e2d] border-b border-gray-100 dark:border-gray-800/80 px-6 lg:px-8 flex items-center justify-between shrink-0 transition-colors print:hidden">
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleSidebar}
              className="p-2 -ml-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#696cff]/5 dark:bg-[#696cff]/10 text-xs font-semibold text-[#696cff]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {userRole === 'student' 
                  ? 'Portal Tugas Siswa' 
                  : userRole === 'parent'
                  ? 'Portal Pemantauan Perwalian'
                  : userRole === 'kepsek'
                  ? 'Portal Pengawasan Kepala Sekolah'
                  : userRole === 'admin' 
                  ? 'Dashboard Guru Modern' 
                  : 'Dashboard Guru Modern'
                }
              </span>
            </div>

            {/* Custom Student Selector for Class-Wide Parent */}
            {(() => {
              const classes = dbInstance.getClasses();
              const students = dbInstance.getStudents();
              const isClassWideParent = userRole === 'parent' && currentParent && (
                Boolean(currentParent.studentNis?.includes("-")) || Boolean(currentParent.parentName?.startsWith("Perwalian"))
              );
              if (!isClassWideParent || !currentParent.studentNis) return null;

              const targetClassName = currentParent.studentNis.replace('-', ' ');
              const matchedClass = classes.find(c => c.name.trim().toLowerCase() === targetClassName.toLowerCase());
              const parentClassStudents = matchedClass 
                ? students.filter(s => s.classId === matchedClass.id)
                : [];

              if (parentClassStudents.length === 0) return null;

              return (
                <div className="flex items-center gap-1.5 bg-[#03c3ec]/5 dark:bg-[#03c3ec]/10 border border-[#03c3ec]/20 px-2.5 py-1.5 rounded-xl">
                  <span className="text-[10px] font-bold text-[#03c3ec] uppercase tracking-wider hidden md:inline-block">
                    Siswa Pantau:
                  </span>
                  <select
                    value={studentNis || ''}
                    onChange={(e) => {
                      if (onStudentNisChange) {
                        onStudentNisChange(e.target.value);
                      }
                    }}
                    className="bg-transparent dark:text-gray-100 text-xs font-bold focus:outline-none cursor-pointer border-none p-0 max-w-[150px] sm:max-w-[200px] truncate"
                  >
                    {parentClassStudents.map(std => (
                      <option key={std.id} value={std.nis} className="dark:bg-[#1e1e2d] dark:text-gray-100 text-gray-800 font-semibold">
                        {std.fullName} ({std.nis})
                      </option>
                    ))}
                  </select>
                </div>
              );
            })()}
          </div>

          <div className="flex items-center gap-4">
            {/* Dark Mode Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2.5 rounded-xl bg-gray-50 dark:bg-[#151521] border border-gray-100 dark:border-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-all"
              title="Ganti Mode Visual"
            >
              {isDarkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            {/* User Profile Summary */}
            <button 
              onClick={() => {
                setActiveMenu('profile');
              }}
              className="flex items-center gap-3 text-left group"
            >
              <img 
                src={
                  userRole === 'student' 
                    ? (student?.photoUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200")
                    : userRole === 'parent'
                    ? (currentParent?.photoUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200")
                    : userRole === 'kepsek'
                    ? (currentKepsek?.photoUrl || "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200")
                    : userRole === 'admin' 
                    ? (currentAdmin?.photoUrl || profile.photoUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200") 
                    : (currentGuru?.photoUrl || profile.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200")
                } 
                alt="Foto Profil" 
                className="w-10 h-10 rounded-full object-cover border-2 border-[#696cff]/20 group-hover:border-[#696cff]/60 transition-colors"
                referrerPolicy="no-referrer"
              />
              <div className="hidden md:block leading-tight">
                <span className="block font-semibold text-sm text-gray-800 dark:text-gray-200 group-hover:text-[#696cff] transition-colors">
                  {
                    userRole === 'student' && student 
                      ? student.fullName 
                      : userRole === 'parent' && currentParent
                      ? `${currentParent.parentName}`
                      : userRole === 'kepsek' && currentKepsek
                      ? currentKepsek.name
                      : userRole === 'admin' 
                      ? (currentAdmin ? currentAdmin.name : `${profile.name} (Admin)`)
                      : (currentGuru ? currentGuru.name : profile.name)
                  }
                </span>
                <span className="block text-[10px] text-gray-400 font-medium font-mono">
                  {
                    userRole === 'student' && student 
                      ? `NIS. ${student.nis} • ${studentClass ? studentClass.name : 'Siswa'}` 
                      : userRole === 'parent' && currentParent
                      ? `Wali / Perwalian • ${currentParent.studentNis}`
                      : userRole === 'kepsek' && currentKepsek
                      ? `NIP. ${currentKepsek.nip} • KEPALA SEKOLAH`
                      : userRole === 'admin' 
                      ? `NIP. ${profile.nip} • ADMIN` 
                      : `NIP. ${currentGuru ? currentGuru.nip : profile.nip} • GURU`
                  }
                </span>
              </div>
            </button>
          </div>
        </header>

        {/* Content View Container */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 print:p-0 print:overflow-visible">
          {children}
        </main>

        {/* Footer */}
        <footer className="h-16 bg-white dark:bg-[#1e1e2d] border-t border-gray-100 dark:border-gray-800/80 px-6 lg:px-8 flex items-center justify-between text-xs text-gray-400 dark:text-gray-500 transition-colors print:hidden">
          <div>
            © 2026 <span className="font-semibold text-gray-600 dark:text-gray-400">{appName.split(' ')[0]}</span>. Made with Passion.
          </div>
          <div className="flex gap-4">
            <span className="hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer">Sneat Theme</span>
            <span>v1.0.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
