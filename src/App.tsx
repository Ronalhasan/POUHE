/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut } from 'lucide-react';
import { dbInstance } from './lib/storage';

// Import Views
import AuthView from './components/AuthView';
import Layout from './components/Layout';
import DashboardView from './components/DashboardView';
import SubjectView from './components/SubjectView';
import ClassView from './components/ClassView';
import StudentView from './components/StudentView';
import GradeView from './components/GradeView';
import AttendanceView from './components/AttendanceView';
import JournalView from './components/JournalView';
import TeachingResourceView from './components/TeachingResourceView';
import StudentAssignmentView from './components/StudentAssignmentView';
import ReportView from './components/ReportView';
import ProfileView from './components/ProfileView';
import StudentSettingsView from './components/StudentSettingsView';
import ChatForum from './components/ChatForum';
import KepsekView from './components/KepsekView';
import GuruView from './components/GuruView';
import PerwalianView from './components/PerwalianView';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [userRole, setUserRole] = useState<'teacher' | 'student' | 'admin' | 'kepsek' | 'parent'>('teacher');
  const [studentNis, setStudentNis] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('guruku_dark_mode') === 'true';
  });
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Check existing session on mount
  useEffect(() => {
    const sessionActive = sessionStorage.getItem('guruku_session_active') === 'true';
    if (sessionActive) {
      const role = sessionStorage.getItem('guruku_session_role') as 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent' || 'teacher';
      const nis = sessionStorage.getItem('guruku_session_nis');
      setUserRole(role);
      setIsAuthenticated(true);
      if (role === 'student' || role === 'parent' || role === 'teacher') {
        setActiveMenu('assignments');
      }

      if (role === 'parent' && nis && nis.includes('-')) {
        const selectedNis = sessionStorage.getItem('guruku_session_selected_student_nis');
        const className = nis.replace('-', ' ');
        const matchedClass = dbInstance.getClasses().find(c => c.name.trim().toLowerCase() === className.toLowerCase());
        const classStudents = matchedClass ? dbInstance.getStudents().filter(s => s.classId === matchedClass.id) : [];
        if (classStudents.length > 0) {
          const defaultNis = (selectedNis && classStudents.some(s => s.nis === selectedNis)) ? selectedNis : classStudents[0].nis;
          setStudentNis(defaultNis);
          sessionStorage.setItem('guruku_session_selected_student_nis', defaultNis);
        } else {
          setStudentNis(nis);
        }
      } else {
        setStudentNis(nis);
      }
    }
  }, []);

  // Update light/dark mode body class
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('guruku_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('guruku_dark_mode', 'false');
    }
  }, [isDarkMode]);

  // Synchronize studentNis for class-wide parent accounts when database is updated
  useEffect(() => {
    const syncClassWideParentNis = () => {
      const active = sessionStorage.getItem('guruku_session_active') === 'true';
      if (active && userRole === 'parent') {
        const sessionNis = sessionStorage.getItem('guruku_session_nis');
        if (sessionNis && sessionNis.includes('-')) {
          const selectedNis = sessionStorage.getItem('guruku_session_selected_student_nis');
          const className = sessionNis.replace('-', ' ');
          const matchedClass = dbInstance.getClasses().find(c => c.name.trim().toLowerCase() === className.toLowerCase());
          const classStudents = matchedClass ? dbInstance.getStudents().filter(s => s.classId === matchedClass.id) : [];
          if (classStudents.length > 0) {
            const hasValidSelected = selectedNis && classStudents.some(s => s.nis === selectedNis);
            const targetNis = hasValidSelected ? selectedNis : classStudents[0].nis;
            if (studentNis !== targetNis) {
              setStudentNis(targetNis);
              sessionStorage.setItem('guruku_session_selected_student_nis', targetNis || '');
            }
          }
        }
      }
    };

    syncClassWideParentNis();
    window.addEventListener('guruku_db_synced', syncClassWideParentNis);
    window.addEventListener('guruku_profile_updated', syncClassWideParentNis);
    return () => {
      window.removeEventListener('guruku_db_synced', syncClassWideParentNis);
      window.removeEventListener('guruku_profile_updated', syncClassWideParentNis);
    };
  }, [userRole, studentNis]);

  const handleLoginSuccess = (role: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent', nis: string | null) => {
    setUserRole(role);
    setIsAuthenticated(true);
    if (role === 'student' || role === 'parent' || role === 'teacher') {
      setActiveMenu('assignments');
    } else if (role === 'admin') {
      setActiveMenu('settings'); // directly land on settings for admin
    } else {
      setActiveMenu('dashboard');
    }

    if (role === 'parent' && nis && nis.includes('-')) {
      const className = nis.replace('-', ' ');
      const matchedClass = dbInstance.getClasses().find(c => c.name.trim().toLowerCase() === className.toLowerCase());
      const classStudents = matchedClass ? dbInstance.getStudents().filter(s => s.classId === matchedClass.id) : [];
      if (classStudents.length > 0) {
        setStudentNis(classStudents[0].nis);
        sessionStorage.setItem('guruku_session_selected_student_nis', classStudents[0].nis);
      } else {
        setStudentNis(nis);
      }
    } else {
      setStudentNis(nis);
    }
  };

  const handleStudentNisChange = (nis: string | null) => {
    setStudentNis(nis);
    if (nis) {
      sessionStorage.setItem('guruku_session_selected_student_nis', nis);
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const executeLogout = () => {
    sessionStorage.removeItem('guruku_session_active');
    sessionStorage.removeItem('guruku_session_role');
    sessionStorage.removeItem('guruku_session_nis');
    sessionStorage.removeItem('guruku_session_selected_student_nis');
    sessionStorage.removeItem('guruku_session_user_id');
    sessionStorage.removeItem('guruku_session_email');
    setIsAuthenticated(false);
    setShowLogoutModal(false);
  };

  // Render correct view based on activeMenu state
  const renderContentView = () => {
    if (userRole === 'student') {
      switch (activeMenu) {
        case 'attendance':
          return <AttendanceView userRole={userRole} studentNis={studentNis} />;
        case 'feedback':
          return <ChatForum userRole={userRole} studentNis={studentNis} />;
        case 'grades':
          return <GradeView userRole={userRole} studentNis={studentNis} />;
        case 'students':
          return <StudentView userRole={userRole} studentNis={studentNis} />;
        case 'classes':
          return <ClassView userRole={userRole} studentNis={studentNis} />;
        case 'profile':
          return <ProfileView userRole={userRole} studentNis={studentNis} />;
        case 'assignments':
        default:
          return <StudentAssignmentView userRole={userRole} studentNis={studentNis} />;
      }
    }

    switch (activeMenu) {
      case 'dashboard':
        return <DashboardView onNavigate={(menu) => setActiveMenu(menu)} />;
      case 'subjects':
        return <SubjectView userRole={userRole} />;
      case 'classes':
        return <ClassView userRole={userRole} />;
      case 'students':
        return <StudentView userRole={userRole} />;
      case 'teachers':
        return <GuruView userRole={userRole} />;
      case 'perwalian':
        return <PerwalianView userRole={userRole} />;
      case 'kepsek':
        return <KepsekView userRole={userRole} />;
      case 'grades':
        return <GradeView userRole={userRole} studentNis={studentNis} />;
      case 'attendance':
        return <AttendanceView userRole={userRole} studentNis={studentNis} />;
      case 'feedback':
        return <ChatForum userRole={userRole} studentNis={studentNis} />;
      case 'journals':
        return <JournalView userRole={userRole} />;
      case 'resources':
        return <TeachingResourceView />;
      case 'assignments':
        return <StudentAssignmentView userRole={userRole} studentNis={studentNis} />;
      case 'reports':
        return <ReportView />;
      case 'profile':
        return <ProfileView userRole={userRole} studentNis={studentNis} />;
      case 'settings':
        return <StudentSettingsView />;
      default:
        return userRole === 'student' 
          ? <StudentAssignmentView userRole={userRole} studentNis={studentNis} />
          : <DashboardView onNavigate={(menu) => setActiveMenu(menu)} />;
    }
  };

  if (!isAuthenticated) {
    return <AuthView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <>
      <Layout
        activeMenu={activeMenu}
        setActiveMenu={setActiveMenu}
        isDarkMode={isDarkMode}
        setIsDarkMode={setIsDarkMode}
        onLogout={handleLogout}
        userRole={userRole}
        studentNis={studentNis}
        onStudentNisChange={handleStudentNisChange}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeMenu}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="w-full"
          >
            {renderContentView()}
          </motion.div>
        </AnimatePresence>
      </Layout>

      {/* Custom Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutModal(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 overflow-hidden text-center z-10"
            >
              {/* Decorative Warning Ring */}
              <div className="mx-auto w-14 h-14 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center text-red-500 dark:text-red-400 mb-4">
                <LogOut className="w-6 h-6" />
              </div>

              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">
                Konfirmasi Keluar Akun
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
                Apakah Anda yakin ingin keluar dari sistem <strong>{dbInstance.getAppName().split(' ')[0]}</strong>? Sesi Anda akan diakhiri dan Anda perlu login kembali untuk mengakses data.
              </p>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={executeLogout}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/15 transition-all"
                >
                  Ya, Keluar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
