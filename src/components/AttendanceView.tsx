/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CalendarCheck, Search, Save, AlertCircle, FileSpreadsheet, Printer, Users, CheckCircle2, ChevronRight, Copy, ExternalLink, HelpCircle, Check, FileText } from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { Student, SchoolClass, Subject, Attendance } from '../types';
import WatermarkOverlay from './WatermarkOverlay';
import { exportHtmlToWord } from '../lib/wordExport';

interface AttendanceViewProps {
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
  studentNis?: string | null;
}

export default function AttendanceView({ userRole = 'teacher', studentNis = null }: AttendanceViewProps) {
  const canInputAttendance = userRole === 'teacher' || userRole === 'admin';
  const email = dbInstance.getCurrentUserEmail();

  const allowedSubjects = userRole === 'teacher' ? dbInstance.getAllowedSubjectsForTeacher(email) : dbInstance.getSubjects();
  const allowedClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(email) : dbInstance.getClasses();

  const [subjects, setSubjects] = useState<Subject[]>(allowedSubjects);
  const [classes, setClasses] = useState<SchoolClass[]>(allowedClasses);
  const [attendance, setAttendance] = useState<Attendance[]>(dbInstance.getAttendance());
  const [students, setStudents] = useState<Student[]>(dbInstance.getStudents());
  
  // Tab navigation: daily (input), weekly (recap), monthly (recap)
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // Print helper states
  const [showPrintGuide, setShowPrintGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Filters and Date Picker
  const [selectedClass, setSelectedClass] = useState(() => {
    if (userRole === 'student' && studentNis) {
      const currentStudent = dbInstance.getStudents().find(s => s.nis === studentNis);
      if (currentStudent) return currentStudent.classId;
    }
    const freshEmail = dbInstance.getCurrentUserEmail();
    const defaultClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();
    return defaultClasses[0]?.id || '';
  });
  const [selectedSubject, setSelectedSubject] = useState(() => {
    const freshEmail = dbInstance.getCurrentUserEmail();
    const defaultClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();
    const initialClassId = defaultClasses[0]?.id || '';
    return dbInstance.getTeachingSubjectIdForClass(initialClassId, freshEmail);
  });
  const [attendanceDate, setAttendanceDate] = useState(() => {
    // Return current date in local YYYY-MM-DD
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localDate = new Date(today.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  });
  const [search, setSearch] = useState('');
  const [isSuccessMessageOpen, setIsSuccessMessageOpen] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');

  // Buffer state for bulk editing attendance before click save
  const [attendanceBuffer, setAttendanceBuffer] = useState<{ [nis: string]: Attendance['status'] }>({});
  const [primaryKepsek, setPrimaryKepsek] = useState(() => dbInstance.getPrimaryKepsek());

  useEffect(() => {
    const handleSync = () => {
      setAttendance(dbInstance.getAttendance());
      setStudents(dbInstance.getStudents());
      setSubjects(dbInstance.getSubjects());
      setClasses(dbInstance.getClasses());
      setPrimaryKepsek(dbInstance.getPrimaryKepsek());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    window.addEventListener('guruku_accounts_updated', handleSync);
    window.addEventListener('guruku_profile_updated', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
      window.removeEventListener('guruku_accounts_updated', handleSync);
      window.removeEventListener('guruku_profile_updated', handleSync);
    };
  }, []);

  // Sync state with Supabase in real-time
  useEffect(() => {
    const handleSync = () => {
      const freshEmail = dbInstance.getCurrentUserEmail();
      const freshAllowedSubjects = userRole === 'teacher' ? dbInstance.getAllowedSubjectsForTeacher(freshEmail) : dbInstance.getSubjects();
      const freshAllowedClasses = userRole === 'teacher' ? dbInstance.getAllowedClassesForTeacher(freshEmail) : dbInstance.getClasses();

      setSubjects(freshAllowedSubjects);
      setClasses(freshAllowedClasses);
      setAttendance(dbInstance.getAttendance());
      setStudents(dbInstance.getStudents());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
    };
  }, [userRole]);

  // Fetch or initialize buffer whenever subject, class, or date changes
  useEffect(() => {
    const classStudents = students.filter(s => s.classId === selectedClass);
    const newBuffer: { [nis: string]: Attendance['status'] } = {};
    
    classStudents.forEach(std => {
      // Find existing attendance
      const existing = attendance.find(a => 
        a.date === attendanceDate && 
        a.subjectId === selectedSubject && 
        a.classId === selectedClass && 
        a.studentNis === std.nis
      );
      // Default to 'Hadir' if no log exists
      newBuffer[std.nis] = existing ? existing.status : 'Hadir';
    });

    setAttendanceBuffer(newBuffer);
    setIsSuccessMessageOpen(false);
    setWarningMessage('');
  }, [selectedSubject, selectedClass, attendanceDate]);

  const classStudents = students.filter(s => s.classId === selectedClass);
  const filteredStudents = classStudents.filter(s => 
    s.fullName.toLowerCase().includes(search.toLowerCase()) || 
    s.nis.includes(search)
  );

  const handleStatusChange = (nis: string, status: Attendance['status']) => {
    setAttendanceBuffer(prev => ({
      ...prev,
      [nis]: status
    }));
  };

  const getDaysOfWeek = (dateStr: string) => {
    try {
      const baseDate = new Date(dateStr);
      if (isNaN(baseDate.getTime())) return [];
      const dayOfWeek = baseDate.getDay(); // 0 is Sunday, 1 is Monday, etc.
      // Set to Monday
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = new Date(baseDate);
      monday.setDate(baseDate.getDate() + mondayOffset);

      const days: { dateStr: string; label: string; dateLabel: string }[] = [];
      const dayNames = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];
      
      for (let i = 0; i < 5; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const dStr = d.toISOString().split('T')[0];
        days.push({
          dateStr: dStr,
          label: dayNames[i],
          dateLabel: d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' })
        });
      }
      return days;
    } catch (e) {
      return [];
    }
  };

  const indonesianMonths = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const handleSaveAll = () => {
    // Calculate dates in the same week as attendanceDate
    const getWeekDatesForDate = (dateStr: string) => {
      try {
        const baseDate = new Date(dateStr);
        const day = baseDate.getDay();
        const diffToMonday = baseDate.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(baseDate.setDate(diffToMonday));
        const weekDates: string[] = [];
        for (let i = 0; i < 7; i++) {
          const date = new Date(monday);
          date.setDate(monday.getDate() + i);
          weekDates.push(date.toISOString().split('T')[0]);
        }
        return weekDates;
      } catch (e) {
        return [];
      }
    };

    setWarningMessage('');

    const records = Object.entries(attendanceBuffer).map(([nis, status]) => ({
      studentNis: nis,
      status: status as Attendance['status']
    }));

    dbInstance.saveAttendanceBulk(attendanceDate, selectedSubject, selectedClass, records);
    setAttendance(dbInstance.getAttendance());
    
    setIsSuccessMessageOpen(true);
    setTimeout(() => {
      setIsSuccessMessageOpen(false);
    }, 4000);
  };

  // Recap statistics calculations
  const getRecapStats = () => {
    const stats: { [nis: string]: { Hadir: number, Izin: number, Sakit: number, Alfa: number } } = {};
    
    // Initialize stats for each student in the class
    classStudents.forEach(std => {
      stats[std.nis] = { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0 };
    });

    // Populate counts from historical attendance records for the selected class and subject
    attendance.forEach(att => {
      if (att.subjectId === selectedSubject && att.classId === selectedClass && stats[att.studentNis]) {
        stats[att.studentNis][att.status]++;
      }
    });

    return stats;
  };

  const recapStats = getRecapStats();

  // Helper to calculate days of the current week (exactly 2 teaching days) for attendanceDate
  const getWeekDays = (baseDateStr: string) => {
    try {
      const baseDate = new Date(baseDateStr);
      if (isNaN(baseDate.getTime())) return [];
      const day = baseDate.getDay(); // 0: Sun, 1: Mon, ..., 6: Sat
      // Get Monday of this week
      const diffToMonday = baseDate.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(baseDate.setDate(diffToMonday));
      
      const allWeekDays = [];
      const dayNames = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
      for (let i = 0; i < 5; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        allWeekDays.push({
          dateStr,
          dayName: dayNames[i],
          shortDate: date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
        });
      }

      // Find dates in this week that have records for this class & subject
      const recordedSet = new Set(
        attendance
          .filter(a => a.classId === selectedClass && a.subjectId === selectedSubject)
          .map(a => a.date)
      );

      const activeDays = allWeekDays.filter(d => recordedSet.has(d.dateStr));
      const selectedDayObj = allWeekDays.find(d => d.dateStr === baseDateStr);

      let finalDays = [...activeDays];
      if (selectedDayObj && !finalDays.some(d => d.dateStr === baseDateStr)) {
        finalDays.push(selectedDayObj);
      }

      // Sort finalDays chronologically
      finalDays.sort((a, b) => a.dateStr.localeCompare(b.dateStr));

      // Limit to exactly 2 days to match "2 kali masuk dalam sepekan"
      if (finalDays.length > 2) {
        // Keep the selected day and the most relevant/first recorded day
        if (selectedDayObj) {
          const otherDay = finalDays.find(d => d.dateStr !== baseDateStr);
          finalDays = otherDay ? [selectedDayObj, otherDay] : finalDays.slice(0, 2);
          finalDays.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
        } else {
          finalDays = finalDays.slice(0, 2);
        }
      } else if (finalDays.length === 0) {
        // Default to Senin (Monday) & Kamis (Thursday)
        finalDays = [allWeekDays[0], allWeekDays[3]];
      } else if (finalDays.length === 1) {
        // Add a second default day (e.g. if Senin is selected, add Kamis; otherwise add Senin)
        const currentIdx = allWeekDays.findIndex(d => d.dateStr === finalDays[0].dateStr);
        const otherIdx = currentIdx === 0 ? 3 : 0;
        finalDays.push(allWeekDays[otherIdx]);
        finalDays.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
      }

      return finalDays;
    } catch (e) {
      console.error(e);
      return [];
    }
  };

  const weekDays = getWeekDays(attendanceDate);

  // Helper to filter attendance for the current selected month
  const getMonthlyAttendance = () => {
    try {
      const baseDate = new Date(attendanceDate);
      if (isNaN(baseDate.getTime())) return [];
      const currentMonth = baseDate.getMonth(); // 0-11
      const currentYear = baseDate.getFullYear();

      return attendance.filter(att => {
        if (att.subjectId !== selectedSubject || att.classId !== selectedClass) return false;
        const attDate = new Date(att.date);
        return attDate.getMonth() === currentMonth && attDate.getFullYear() === currentYear;
      });
    } catch (e) {
      console.error(e);
      return [];
    }
  };

  const monthlyAttendance = getMonthlyAttendance();

  // Monthly stats per student
  const getMonthlyStudentStats = () => {
    const stats: { [nis: string]: { Hadir: number, Izin: number, Sakit: number, Alfa: number, Total: number } } = {};
    classStudents.forEach(std => {
      stats[std.nis] = { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0, Total: 0 };
    });

    monthlyAttendance.forEach(att => {
      if (stats[att.studentNis]) {
        stats[att.studentNis][att.status]++;
        stats[att.studentNis].Total++;
      }
    });
    return stats;
  };

  const monthlyStudentStats = getMonthlyStudentStats();

  const getIndonesianMonthName = (dateStr: string) => {
    try {
      const dateObj = new Date(dateStr);
      if (isNaN(dateObj.getTime())) return '';
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      return `${months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
    } catch (e) {
      return '';
    }
  };

  const getStatusColor = (status: Attendance['status']) => {
    switch (status) {
      case 'Hadir': return 'text-green-600 bg-green-50 dark:bg-green-950/20 dark:text-green-400';
      case 'Izin': return 'text-[#03c3ec] bg-blue-50 dark:bg-blue-950/20 dark:text-[#02b3d8]';
      case 'Sakit': return 'text-[#ffab00] bg-amber-50 dark:bg-amber-950/20 dark:text-[#ffbe3b]';
      default: return 'text-red-500 bg-red-50 dark:bg-red-950/20 dark:text-red-400';
    }
  };

  const handlePrint = () => {
    const isInIframe = (() => {
      try {
        return window.self !== window.top;
      } catch (e) {
        return true;
      }
    })();

    if (isInIframe) {
      setShowPrintGuide(true);
    } else {
      window.focus();
      window.print();
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const triggerDirectPrint = () => {
    setShowPrintGuide(false);
    setTimeout(() => {
      window.focus();
      window.print();
    }, 300);
  };

  if (userRole === 'student' || userRole === 'parent') {
    const activeStudent = studentNis 
      ? students.find(s => s.nis === studentNis) 
      : students.find(s => s.nis === '10201') || students[0];

    const studentClass = classes.find(c => c.id === activeStudent?.classId);

    // Filter attendance records specifically for this student
    const myAttendance = attendance.filter(a => a.studentNis === (activeStudent?.nis || ''));
    
    const countStatus = (status: Attendance['status']) => 
      myAttendance.filter(a => a.status === status).length;

    const totalHadir = countStatus('Hadir');
    const totalSakit = countStatus('Sakit');
    const totalIzin = countStatus('Izin');
    const totalAlfa = countStatus('Alfa');
    
    // Total meetings is unique dates & subjects combinations recorded for student's class
    const schoolMeetings = attendance.filter(a => a.classId === activeStudent?.classId);
    const uniqueMeetingsSet = new Set(schoolMeetings.map(a => `${a.date}_${a.subjectId}`));
    const totalMeetings = uniqueMeetingsSet.size;
    const attendanceRate = totalMeetings > 0 ? Math.round((totalHadir / totalMeetings) * 100) : 100;

    return (
      <div className="space-y-6">
        {/* Student Personal Header */}
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-[#03c3ec]/10 text-[#03c3ec] border border-[#03c3ec]/20 rounded-full text-[10px] font-bold uppercase tracking-wider">
                Kartu Presensi Mandiri
              </span>
              <span className="text-xs text-gray-400 font-mono font-semibold">NIS: {activeStudent?.nis || '-'}</span>
            </div>
            <h1 className="text-xl font-extrabold text-gray-800 dark:text-gray-100 mt-2">
              {activeStudent?.fullName || 'Siswa'}
            </h1>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Kelas: <span className="font-bold text-[#03c3ec]">{studentClass?.name || 'Belum Ditentukan'}</span> &bull; Tahun Ajaran: {studentClass?.academicYear || '-'}
            </p>
          </div>
          <button
            onClick={() => {
              window.focus();
              window.print();
            }}
            className="px-4 py-2 bg-[#03c3ec] hover:bg-[#02b3d8] text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-all shadow-md shadow-[#03c3ec]/20 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak Rekap Kehadiran
          </button>
        </div>

        {/* Quick Statistics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-4 rounded-2xl text-center shadow-xs">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Persentase Kehadiran</span>
            <span className="text-2xl font-extrabold text-[#03c3ec] font-mono">{attendanceRate}%</span>
            <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#03c3ec] h-full rounded-full" style={{ width: `${attendanceRate}%` }}></div>
            </div>
          </div>
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-4 rounded-2xl text-center shadow-xs">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Total Hadir (H)</span>
            <span className="text-2xl font-extrabold text-emerald-500 font-mono">{totalHadir}</span>
            <span className="text-[10px] text-gray-400 block mt-1">pertemuan</span>
          </div>
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-4 rounded-2xl text-center shadow-xs">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Total Sakit (S)</span>
            <span className="text-2xl font-extrabold text-blue-500 font-mono">{totalSakit}</span>
            <span className="text-[10px] text-gray-400 block mt-1">hari</span>
          </div>
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-4 rounded-2xl text-center shadow-xs">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Total Izin (I)</span>
            <span className="text-2xl font-extrabold text-amber-500 font-mono">{totalIzin}</span>
            <span className="text-[10px] text-gray-400 block mt-1">hari</span>
          </div>
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 p-4 rounded-2xl text-center shadow-xs">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Tanpa Keterangan (A)</span>
            <span className="text-2xl font-extrabold text-red-500 font-mono">{totalAlfa}</span>
            <span className="text-[10px] text-gray-400 block mt-1">alfa</span>
          </div>
        </div>

        {/* Attendance details by subject */}
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-5 border-b border-gray-50 dark:border-gray-800/60 bg-gray-50/50 dark:bg-[#1a1a26]">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 dark:text-gray-500 flex items-center gap-2">
              <CalendarCheck className="w-4.5 h-4.5 text-[#03c3ec]" />
              Rincian Kehadiran per Mata Pelajaran
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800/60 text-gray-400 dark:text-gray-500 text-[10px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Mata Pelajaran</th>
                  <th className="py-3.5 px-6 text-center">Hadir (H)</th>
                  <th className="py-3.5 px-6 text-center">Sakit (S)</th>
                  <th className="py-3.5 px-6 text-center">Izin (I)</th>
                  <th className="py-3.5 px-6 text-center">Alfa (A)</th>
                  <th className="py-3.5 px-6 text-center">Persentase</th>
                  <th className="py-3.5 px-6 text-center">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-xs">
                {subjects.map((sub) => {
                  const subAttendance = myAttendance.filter(a => a.subjectId === sub.id);
                  const h = subAttendance.filter(a => a.status === 'Hadir').length;
                  const s = subAttendance.filter(a => a.status === 'Sakit').length;
                  const i = subAttendance.filter(a => a.status === 'Izin').length;
                  const a = subAttendance.filter(a => a.status === 'Alfa').length;
                  const totalTeacherSubjectMeetings = Array.from(new Set(attendance.filter(att => att.classId === activeStudent?.classId && att.subjectId === sub.id).map(att => att.date))).length;
                  const percentage = totalTeacherSubjectMeetings > 0 ? Math.round((h / totalTeacherSubjectMeetings) * 100) : 100;

                  return (
                    <tr key={sub.id} className="hover:bg-gray-50/40 dark:hover:bg-gray-800/10 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-semibold text-gray-800 dark:text-gray-200">{sub.name}</div>
                        <div className="text-[10px] text-gray-400 font-mono mt-0.5">{sub.code}</div>
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {h}
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-bold text-blue-600 dark:text-blue-400">
                        {s}
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-bold text-amber-600 dark:text-amber-400">
                        {i}
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-bold text-red-500 dark:text-red-400">
                        {a}
                      </td>
                      <td className="py-4 px-6 text-center font-mono font-extrabold text-gray-700 dark:text-gray-300">
                        {percentage}%
                      </td>
                      <td className="py-4 px-6 text-center">
                        {percentage >= 85 ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full text-[10px]">Sangat Baik</span>
                        ) : percentage >= 75 ? (
                          <span className="text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-950/20 px-2 py-0.5 rounded-full text-[10px]">Cukup</span>
                        ) : (
                          <span className="text-red-500 dark:text-red-400 font-bold bg-red-50 dark:bg-red-950/20 px-2 py-0.5 rounded-full text-[10px]">Rentan</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="attendance-export-container" className="space-y-6 print:space-y-4">
      
      {/* Header and Print Buttons */}
      <div className="flex flex-wrap justify-between items-center gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-[#03c3ec]" />
            Presensi & Kehadiran Siswa
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Lakukan presensi harian siswa dan pantau rekapitulasi kehadiran bulanan.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              const el = document.getElementById('attendance-export-container') || document.body;
              const selectedClassObj = classes.find(c => c.id === selectedClass);
              exportHtmlToWord(el, `Rekap_Presensi_${selectedClassObj?.name || 'Kelas'}.doc`, 'Rekapitulasi Presensi Siswa');
            }}
            disabled={classStudents.length === 0}
            className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            title="Unduh Rekap Presensi dalam Format Dokumen Word (.doc)"
          >
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Unduh Word (.doc)</span>
          </button>
          <button
            onClick={handlePrint}
            disabled={classStudents.length === 0}
            className="px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all"
          >
            <Printer className="w-4 h-4 text-blue-500" />
            Cetak Rekap Presensi
          </button>
          {canInputAttendance && (
            <button
              onClick={handleSaveAll}
              disabled={classStudents.length === 0}
              className="px-4 py-2.5 bg-[#03c3ec] hover:bg-[#02b3d8] text-white rounded-xl font-semibold text-xs shadow-md shadow-[#03c3ec]/20 flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              Simpan Presensi Hari Ini
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200 dark:border-gray-800 print:hidden gap-6">
        <button
          onClick={() => setActiveTab('daily')}
          className={`pb-3 font-bold text-xs uppercase tracking-wider relative transition-colors cursor-pointer ${
            activeTab === 'daily' 
              ? 'text-[#03c3ec]' 
              : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          Input Presensi Harian
          {activeTab === 'daily' && (
            <motion.div layoutId="attendance_active_tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#03c3ec]" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('weekly')}
          className={`pb-3 font-bold text-xs uppercase tracking-wider relative transition-colors cursor-pointer ${
            activeTab === 'weekly' 
              ? 'text-[#03c3ec]' 
              : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          Rekap Mingguan
          {activeTab === 'weekly' && (
            <motion.div layoutId="attendance_active_tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#03c3ec]" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('monthly')}
          className={`pb-3 font-bold text-xs uppercase tracking-wider relative transition-colors cursor-pointer ${
            activeTab === 'monthly' 
              ? 'text-[#03c3ec]' 
              : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          Rekap Bulanan
          {activeTab === 'monthly' && (
            <motion.div layoutId="attendance_active_tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#03c3ec]" />
          )}
        </button>
      </div>

      {/* Filters Form */}
      <div className="p-5 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs flex flex-wrap gap-4 items-center print:hidden">
        <div className="flex-1 min-w-[200px] space-y-1">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Pilih Mata Pelajaran</label>
          <select
            value={selectedSubject}
            onChange={(e) => {
              const newSub = e.target.value;
              setSelectedSubject(newSub);
              if (userRole === 'teacher' && !dbInstance.isCombinationAllowedForTeacher(email, newSub, selectedClass)) {
                const matched = classes.find(c => dbInstance.isCombinationAllowedForTeacher(email, newSub, c.id));
                if (matched) {
                  setSelectedClass(matched.id);
                }
              }
            }}
            className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-xs transition-colors cursor-pointer font-semibold"
          >
            {dbInstance.getSubjectsForClass(selectedClass, email).map(s => (
              <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[200px] space-y-1">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Pilih Kelas</label>
          <select
            value={selectedClass}
            onChange={(e) => {
              const newClassId = e.target.value;
              setSelectedClass(newClassId);
              const autoSubId = dbInstance.getTeachingSubjectIdForClass(newClassId, email);
              setSelectedSubject(autoSubId);
            }}
            className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-xs transition-colors cursor-pointer font-semibold"
          >
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[150px] space-y-1">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Tanggal Presensi</label>
          <input
            type="date"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-xs transition-colors font-mono font-semibold"
          />
        </div>

        <div className="flex-1 min-w-[180px] space-y-1">
          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Cari Nama Siswa</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIS..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#03c3ec] dark:text-gray-100 text-xs transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {isSuccessMessageOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 rounded-xl flex items-center gap-3 text-xs text-green-700 dark:text-green-400 print:hidden"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <div>
            <span className="font-bold">Kehadiran Tersimpan!</span> Presensi siswa Kelas {classes.find(c => c.id === selectedClass)?.name} tanggal {attendanceDate} berhasil disimpan ke database lokal.
          </div>
        </motion.div>
      )}

      {/* Warning Notification */}
      {warningMessage && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 rounded-xl flex items-center gap-3 text-xs text-amber-700 dark:text-amber-400 print:hidden"
        >
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <span className="font-bold">Batas Terlampaui!</span> {warningMessage}
          </div>
        </motion.div>
      )}

      {/* Print-Only Header Block */}
      <div className="hidden print:block text-black font-sans text-xs p-2 mb-4 relative border-b-2 border-gray-900 pb-3">
        <div className="flex items-center justify-between text-center">
          <div className="w-16 h-16 shrink-0 flex items-center justify-center print:hidden no-export">
            <img src={dbInstance.getAppLogo()} alt="Logo Sekolah" className="w-16 h-16 object-contain print:hidden no-export" />
          </div>
          <div className="flex-1 px-4">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-700">PEMERINTAH PROVINSI GORONTALO</h4>
            <h3 className="text-xs font-black uppercase tracking-wide text-gray-900">DINAS PENDIDIKAN DAN KEBUDAYAAN</h3>
            <h2 className="text-base font-extrabold uppercase tracking-widest text-gray-900">SMA NEGERI 1 POPAYATO</h2>
            <p className="text-[9px] text-gray-600 mt-0.5">Alamat: Jl. Pendidikan No. 01 Popayato, Kab. Pohuwato, Gorontalo 96472</p>
          </div>
          <div className="w-16 h-16 shrink-0" />
        </div>
        <div className="text-center mt-3 pt-2 border-t border-gray-300">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 underline">LAPORAN REKAPITULASI PRESENSI KEHADIRAN SISWA</h3>
          <div className="flex justify-center gap-6 mt-1 text-xs text-gray-800">
            <span><strong>Mata Pelajaran:</strong> {subjects.find(s => s.id === selectedSubject)?.name || '-'}</span>
            <span><strong>Kelas:</strong> {classes.find(c => c.id === selectedClass)?.name || '-'}</span>
            <span><strong>Tahun Ajaran:</strong> {classes.find(c => c.id === selectedClass)?.academicYear || '-'}</span>
            <span><strong>Tanggal Cetak:</strong> {new Date().toLocaleDateString('id-ID')}</span>
          </div>
        </div>
      </div>

      {/* Interactive Grid Table */}
      <div className="bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs overflow-hidden print:border-0 print:shadow-none relative">
        <WatermarkOverlay logoSize="w-80 h-80 md:w-[450px] md:h-[450px]" opacity="opacity-[0.10] print:opacity-[0.12]" />
        <div className="relative z-10">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center print:hidden">
            <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
            <p className="text-sm font-medium">Tidak ada siswa terdaftar di kelas ini atau tidak cocok dengan filter pencarian.</p>
          </div>
        ) : (
          <>
            {activeTab === 'daily' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider print:bg-gray-100 print:text-gray-800">
                      <th className="py-4 px-6 w-20">NIS</th>
                      <th className="py-4 px-6">Nama Lengkap Siswa</th>
                      <th className="py-4 px-6 text-center w-64 print:hidden">Input Presensi Hari Ini</th>
                      <th className="py-4 px-6 text-center w-24 hidden print:table-cell">Status Hari Ini</th>
                      <th className="py-4 px-6 text-center w-64 border-l border-gray-100 dark:border-gray-800/60">Rekapitulasi Total (Kumulatif)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-sm">
                    {filteredStudents.map((std) => {
                      const currentStatus = attendanceBuffer[std.nis] || 'Hadir';
                      const stats = recapStats[std.nis] || { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0 };

                      return (
                        <tr key={std.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                          {/* NIS */}
                          <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-700 dark:text-gray-400">
                            {std.nis}
                          </td>

                          {/* Name */}
                          <td className="py-4 px-6 font-semibold text-gray-800 dark:text-gray-200">
                            {std.fullName}
                          </td>

                          {/* Interactive Radio Options for Attendance Input (Print hidden) */}
                          <td className="py-3 px-6 text-center print:hidden">
                            <div className="flex flex-wrap md:inline-flex p-1 bg-gray-50 dark:bg-[#151521] border border-gray-100 dark:border-gray-800 rounded-xl gap-1 justify-center">
                              {[
                                { value: 'Hadir', label: 'Hadir (H)' },
                                { value: 'Sakit', label: 'Sakit (S)' },
                                { value: 'Izin', label: 'Izin (I)' },
                                { value: 'Alfa', label: 'Alfa (A)' }
                              ].map((opt) => {
                                const isSelected = currentStatus === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      handleStatusChange(std.nis, opt.value as any);
                                    }}
                                    disabled={!canInputAttendance}
                                    className={`
                                      px-3.5 h-8 rounded-lg text-[10px] md:text-xs font-bold flex items-center justify-center transition-all duration-150 whitespace-nowrap
                                      disabled:opacity-40 disabled:cursor-not-allowed
                                      ${isSelected 
                                        ? opt.value === 'Hadir' ? 'bg-green-500 text-white shadow-xs' :
                                          opt.value === 'Izin' ? 'bg-blue-400 text-white shadow-xs' :
                                          opt.value === 'Sakit' ? 'bg-amber-400 text-white shadow-xs' :
                                          'bg-red-500 text-white shadow-xs'
                                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200/50 dark:hover:bg-gray-800/50'}
                                    `}
                                    title={opt.value}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </td>

                          {/* Print Only current status cell */}
                          <td className="py-4 px-6 text-center font-bold hidden print:table-cell text-xs">
                            {currentStatus}
                          </td>

                          {/* Cumulative stats block */}
                          <td className="py-4 px-6 border-l border-gray-50 dark:border-gray-800/40">
                            <div className="grid grid-cols-4 gap-2 text-center text-xs">
                              <div className="p-1 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/20">
                                <span className="block font-bold text-green-600 dark:text-green-400">{stats.Hadir}</span>
                                <span className="text-[9px] text-gray-400 uppercase font-semibold">Hadir</span>
                              </div>
                              <div className="p-1 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/20">
                                <span className="block font-bold text-[#02b3d8] dark:text-[#02b3d8]">{stats.Izin}</span>
                                <span className="text-[9px] text-gray-400 uppercase font-semibold">Izin</span>
                              </div>
                              <div className="p-1 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/20">
                                <span className="block font-bold text-[#ffab00] dark:text-[#ffbe3b]">{stats.Sakit}</span>
                                <span className="text-[9px] text-gray-400 uppercase font-semibold">Sakit</span>
                              </div>
                              <div className="p-1 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/20">
                                <span className="block font-bold text-red-500 dark:text-red-400">{stats.Alfa}</span>
                                <span className="text-[9px] text-gray-400 uppercase font-semibold">Alfa</span>
                              </div>
                            </div>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'weekly' && (
              <div className="overflow-x-auto">
                <div className="p-4 bg-gray-50/50 dark:bg-[#151521]/60 border-b border-gray-100 dark:border-gray-800/80 flex justify-between items-center text-xs">
                  <span className="font-semibold text-gray-500">Rentang Mingguan Berdasarkan Tanggal Terpilih:</span>
                  <span className="font-mono font-bold text-[#03c3ec]">
                    {weekDays[0] ? `${weekDays[0].shortDate} - ${weekDays[weekDays.length - 1]?.shortDate || ''}` : '-'}
                  </span>
                </div>
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">
                      <th className="py-4 px-6 w-20">NIS</th>
                      <th className="py-4 px-6">Nama Lengkap Siswa</th>
                      {weekDays.map(day => (
                        <th key={day.dateStr} className="py-4 px-3 text-center w-28">
                          <span className="block text-gray-700 dark:text-gray-300 font-bold">{day.dayName}</span>
                          <span className="text-[10px] text-gray-400 font-normal">{day.shortDate}</span>
                        </th>
                      ))}
                      <th className="py-4 px-6 text-center w-28 border-l border-gray-100 dark:border-gray-800/60">Ringkasan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-sm">
                    {filteredStudents.map((std) => {
                      let countH = 0, countS = 0, countI = 0, countA = 0;

                      return (
                        <tr key={std.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                          <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-700 dark:text-gray-400">
                            {std.nis}
                          </td>
                          <td className="py-4 px-6 font-semibold text-gray-800 dark:text-gray-200">
                            {std.fullName}
                          </td>
                          {weekDays.map(day => {
                            const dayRecord = attendance.find(a => 
                              a.studentNis === std.nis && 
                              a.date === day.dateStr && 
                              a.subjectId === selectedSubject && 
                              a.classId === selectedClass
                            );
                            
                            let badgeText = '-';
                            let badgeStyle = 'text-gray-300 dark:text-gray-600 block text-center';
                            
                            if (dayRecord) {
                              if (dayRecord.status === 'Hadir') {
                                countH++;
                                badgeText = 'H';
                                badgeStyle = 'bg-green-500 text-white font-bold rounded-full w-7 h-7 flex items-center justify-center mx-auto shadow-xs shadow-green-500/10';
                              } else if (dayRecord.status === 'Sakit') {
                                countS++;
                                badgeText = 'S';
                                badgeStyle = 'bg-amber-400 text-white font-bold rounded-full w-7 h-7 flex items-center justify-center mx-auto shadow-xs shadow-amber-400/10';
                              } else if (dayRecord.status === 'Izin') {
                                countI++;
                                badgeText = 'I';
                                badgeStyle = 'bg-blue-400 text-white font-bold rounded-full w-7 h-7 flex items-center justify-center mx-auto shadow-xs shadow-blue-400/10';
                              } else if (dayRecord.status === 'Alfa') {
                                countA++;
                                badgeText = 'A';
                                badgeStyle = 'bg-red-500 text-white font-bold rounded-full w-7 h-7 flex items-center justify-center mx-auto shadow-xs shadow-red-500/10';
                              }
                            }

                            return (
                              <td key={day.dateStr} className="py-3 px-3 text-center">
                                <span className={badgeStyle}>{badgeText}</span>
                              </td>
                            );
                          })}
                          <td className="py-4 px-6 border-l border-gray-50 dark:border-gray-800/40 text-center">
                            <div className="flex gap-1 justify-center text-[10px] font-semibold text-gray-500 font-mono">
                              <span className="text-green-600" title="Hadir">{countH}H</span> &bull;
                              <span className="text-amber-500" title="Sakit">{countS}S</span> &bull;
                              <span className="text-blue-500" title="Izin">{countI}I</span> &bull;
                              <span className="text-red-500" title="Alfa">{countA}A</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'monthly' && (
              <div className="overflow-x-auto">
                <div className="p-4 bg-gray-50/50 dark:bg-[#151521]/60 border-b border-gray-100 dark:border-gray-800/80 flex flex-wrap justify-between items-center text-xs gap-2">
                  <span className="font-semibold text-gray-500 flex items-center gap-1">
                    <FileSpreadsheet className="w-4 h-4 text-[#03c3ec]" />
                    Laporan Bulanan Terpilih:
                  </span>
                  <span className="font-bold text-[#03c3ec] bg-[#03c3ec]/10 px-2.5 py-1 rounded-md">
                    {getIndonesianMonthName(attendanceDate)}
                  </span>
                </div>

                {/* Visual class average indicator */}
                <div className="p-5 border-b border-gray-50 dark:border-gray-800/40 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-[#fcfcfd] dark:bg-[#151521]/40 border border-gray-100 dark:border-gray-800 rounded-xl">
                    <h4 className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400 mb-1">Rata-rata Kehadiran Bulan Ini</h4>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black font-mono text-green-500">
                        {(() => {
                          let totalH = 0;
                          const uniqueMonthlyTeacherDates = Array.from(new Set(monthlyAttendance.map(a => a.date)));
                          const teacherMonthlyMeetingsCount = uniqueMonthlyTeacherDates.length;
                          filteredStudents.forEach(std => {
                            const s = monthlyStudentStats[std.nis] || { Hadir: 0 };
                            totalH += s.Hadir;
                          });
                          const totalPotentialRecs = filteredStudents.length * teacherMonthlyMeetingsCount;
                          const rate = totalPotentialRecs > 0 ? Math.round((totalH / totalPotentialRecs) * 100) : 100;
                          return `${rate}%`;
                        })()}
                      </span>
                      <span className="text-[11px] text-gray-400">kehadiran kelas rata-rata</span>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-[#fcfcfd] dark:bg-[#151521]/40 border border-gray-100 dark:border-gray-800 rounded-xl">
                    <h4 className="text-[10px] uppercase tracking-wider font-extrabold text-gray-400 mb-2">Distribusi Log Kehadiran</h4>
                    <div className="w-full bg-gray-100 dark:bg-gray-800 h-3 rounded-full overflow-hidden flex font-mono text-[9px] font-bold text-white text-center">
                      {(() => {
                        let h = 0, s = 0, i = 0, a = 0;
                        filteredStudents.forEach(std => {
                          const stats = monthlyStudentStats[std.nis] || { Hadir: 0, Sakit: 0, Izin: 0, Alfa: 0 };
                          h += stats.Hadir;
                          s += stats.Sakit;
                          i += stats.Izin;
                          a += stats.Alfa;
                        });
                        const tot = h + s + i + a || 1;
                        const pH = (h / tot) * 100;
                        const pS = (s / tot) * 100;
                        const pI = (i / tot) * 100;
                        const pA = (a / tot) * 100;
                        
                        return (
                          <>
                            {h > 0 && <div className="bg-green-500 h-full flex items-center justify-center" style={{ width: `${pH}%` }} title={`Hadir: ${h}`}>H</div>}
                            {s > 0 && <div className="bg-amber-400 h-full flex items-center justify-center" style={{ width: `${pS}%` }} title={`Sakit: ${s}`}>S</div>}
                            {i > 0 && <div className="bg-blue-400 h-full flex items-center justify-center" style={{ width: `${pI}%` }} title={`Izin: ${i}`}>I</div>}
                            {a > 0 && <div className="bg-red-500 h-full flex items-center justify-center" style={{ width: `${pA}%` }} title={`Alfa: ${a}`}>A</div>}
                          </>
                        );
                      })()}
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400 mt-2 font-semibold">
                      <span className="text-green-500">&bull; Hadir</span>
                      <span className="text-amber-500">&bull; Sakit</span>
                      <span className="text-[#03c3ec]">&bull; Izin</span>
                      <span className="text-red-500">&bull; Alfa</span>
                    </div>
                  </div>
                </div>

                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#fcfcfd] dark:bg-[#151521] border-b border-gray-100 dark:border-gray-800/60 text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">
                      <th className="py-4 px-6 w-20">NIS</th>
                      <th className="py-4 px-6">Nama Lengkap Siswa</th>
                      <th className="py-4 px-4 text-center">Pertemuan (Total)</th>
                      <th className="py-4 px-4 text-center text-green-600">Hadir (H)</th>
                      <th className="py-4 px-4 text-center text-amber-500">Sakit (S)</th>
                      <th className="py-4 px-4 text-center text-blue-500">Izin (I)</th>
                      <th className="py-4 px-4 text-center text-red-500">Alfa (A)</th>
                      <th className="py-4 px-6 text-center w-36 border-l border-gray-100 dark:border-gray-800/60">Persentase</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-sm">
                    {(() => {
                      const uniqueMonthlyTeacherDates = Array.from(new Set(monthlyAttendance.map(a => a.date)));
                      const teacherMonthlyMeetingsCount = uniqueMonthlyTeacherDates.length;

                      return filteredStudents.map((std) => {
                        const stats = monthlyStudentStats[std.nis] || { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0, Total: 0 };
                        const percent = teacherMonthlyMeetingsCount > 0 ? Math.round((stats.Hadir / teacherMonthlyMeetingsCount) * 100) : 100;

                        return (
                          <tr key={std.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                            <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-700 dark:text-gray-400">
                              {std.nis}
                            </td>
                            <td className="py-4 px-6 font-semibold text-gray-800 dark:text-gray-200">
                              {std.fullName}
                            </td>
                            <td className="py-4 px-4 text-center font-mono font-bold text-gray-600 dark:text-gray-400">
                              {teacherMonthlyMeetingsCount}
                            </td>
                            <td className="py-4 px-4 text-center font-mono font-bold text-green-600 dark:text-green-400">
                              {stats.Hadir}
                            </td>
                            <td className="py-4 px-4 text-center font-mono font-bold text-amber-500 dark:text-amber-400">
                              {stats.Sakit}
                            </td>
                            <td className="py-4 px-4 text-center font-mono font-bold text-blue-500 dark:text-blue-400">
                              {stats.Izin}
                            </td>
                            <td className="py-4 px-4 text-center font-mono font-bold text-red-500 dark:text-red-400">
                              {stats.Alfa}
                            </td>
                            <td className="py-4 px-6 border-l border-gray-50 dark:border-gray-800/40 text-center font-mono">
                              <div className="flex items-center gap-2 justify-center">
                                <span className="font-extrabold text-gray-700 dark:text-gray-300">{percent}%</span>
                                <div className="w-12 bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full ${percent >= 85 ? 'bg-green-500' : percent >= 75 ? 'bg-blue-400' : 'bg-red-500'}`} 
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
        </div>
      </div>

      {/* Signature Footer for Print */}
      <div className="hidden print:flex justify-between items-end mt-8 pt-4 text-xs text-black border-t border-gray-300">
        <div className="text-center min-w-[200px]">
          <p className="mb-12">Mengetahui,<br/><strong>Kepala Sekolah</strong></p>
          <p className="font-bold underline uppercase">{primaryKepsek?.name || 'Haris Saleh, M.Pd'}</p>
          <p className="text-[10px]">NIP. {primaryKepsek?.nip || '196712031991031002'}</p>
        </div>
        <div className="text-center min-w-[200px]">
          <p className="mb-12">Popayato, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br/><strong>Guru Mata Pelajaran</strong></p>
          <p className="font-bold underline uppercase">{dbInstance.getProfile().name || '....................................'}</p>
          <p className="text-[10px]">NIP. {dbInstance.getProfile().nip || '....................................'}</p>
        </div>
      </div>

      {/* Print Guide Modal */}
      <AnimatePresence>
        {showPrintGuide && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPrintGuide(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-md bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 z-10 text-left"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-500">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                    Panduan Cetak PDF ({dbInstance.getAppName().split(' ')[0]})
                  </h3>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500">
                    Cara mencetak berkas dengan rapi & lengkap
                  </p>
                </div>
              </div>

              <div className="space-y-3.5 my-5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed bg-gray-50/50 dark:bg-[#151521]/60 p-4 rounded-xl border border-gray-100 dark:border-gray-800">
                <p className="font-semibold text-gray-700 dark:text-gray-200">
                  Karena kebijakan keamanan browser pada editor (iframe), pencetakan langsung dapat terpotong atau terhalang. Selesaikan dengan 2 langkah mudah ini:
                </p>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#696cff]/10 text-[#696cff] flex items-center justify-center font-bold text-[10px]">1</span>
                    <p>
                      Klik tombol <strong>'Buka di tab baru'</strong> <span className="inline-block translate-y-0.5">↗️</span> di ujung kanan atas layar untuk membuka aplikasi secara penuh di tab baru browser Anda.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#696cff]/10 text-[#696cff] flex items-center justify-center font-bold text-[10px]">2</span>
                    <p>
                      Di tab baru tersebut, klik kembali tombol <strong>'Cetak'</strong> ini, lalu pilih <strong>'Simpan sebagai PDF' (Save as PDF)</strong> pada opsi printer browser Anda.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all active:scale-[0.98]"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-green-500" />
                      <span>Tautan Berhasil Disalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Salin Link Aplikasi (Alternatif)</span>
                    </>
                  )}
                </button>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={triggerDirectPrint}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-dashed border-gray-200 dark:border-gray-800 text-[11px] font-semibold text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-all"
                  >
                    Tetap Cetak Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPrintGuide(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[#03c3ec] hover:bg-[#02b3d8] text-white text-xs font-bold transition-all shadow-md shadow-[#03c3ec]/10 active:scale-[0.98]"
                  >
                    Mengerti & Tutup
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
