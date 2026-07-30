/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  BookOpen, 
  Layers, 
  Users, 
  ClipboardList, 
  Clock, 
  ChevronRight,
  TrendingUp,
  Award,
  AlertCircle,
  Filter,
  BarChart3,
  CheckCircle2,
  Activity,
  Sparkles,
  SlidersHorizontal,
  FolderOpen,
  FileSignature,
  User
} from 'lucide-react';
import { dbInstance } from '../lib/storage';
import ProfileView from './ProfileView';

interface DashboardViewProps {
  onNavigate: (menu: string) => void;
}

export default function DashboardView({ onNavigate }: DashboardViewProps) {
  const [subjects, setSubjects] = useState(() => dbInstance.getSubjects());
  const [classes, setClasses] = useState(() => dbInstance.getClasses());
  const [students, setStudents] = useState(() => dbInstance.getStudents());
  const [journals, setJournals] = useState(() => dbInstance.getJournals());
  const [resources, setResources] = useState(() => dbInstance.getTeachingResources());
  const [assignments, setAssignments] = useState(() => dbInstance.getStudentAssignments());
  const [logs, setLogs] = useState(() => dbInstance.getLogs());
  const [attendance, setAttendance] = useState(() => dbInstance.getAttendance());
  const [grades, setGrades] = useState(() => dbInstance.getGrades());

  // Tabs: 'ringkasan' | 'progres' | 'profil'
  const [activeTab, setActiveTab] = useState<'ringkasan' | 'progres' | 'profil'>('ringkasan');

  // Filters for Academic Progress
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || '');
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || '');

  // Sync state with Supabase in real-time
  React.useEffect(() => {
    const handleSync = () => {
      const updatedSubjects = dbInstance.getSubjects();
      const updatedClasses = dbInstance.getClasses();
      
      setSubjects(updatedSubjects);
      setClasses(updatedClasses);
      setStudents(dbInstance.getStudents());
      setJournals(dbInstance.getJournals());
      setResources(dbInstance.getTeachingResources());
      setAssignments(dbInstance.getStudentAssignments());
      setLogs(dbInstance.getLogs());
      setAttendance(dbInstance.getAttendance());
      setGrades(dbInstance.getGrades());

      // If current selected filters are no longer valid, fallback to first item
      if (updatedClasses.length > 0 && !updatedClasses.find(c => c.id === selectedClassId)) {
        setSelectedClassId(updatedClasses[0].id);
      }
      if (updatedSubjects.length > 0 && !updatedSubjects.find(s => s.id === selectedSubjectId)) {
        setSelectedSubjectId(updatedSubjects[0].id);
      }
    };
    window.addEventListener('guruku_db_synced', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
    };
  }, [selectedClassId, selectedSubjectId]);

  // Fallback initial selections if none were set
  React.useEffect(() => {
    if (classes.length > 0 && !selectedClassId) {
      setSelectedClassId(classes[0].id);
    }
    if (subjects.length > 0 && !selectedSubjectId) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [classes, subjects, selectedClassId, selectedSubjectId]);

  // Core Statistics
  const stats = [
    { label: "Mata Pelajaran", value: subjects.length, icon: BookOpen, color: "text-[#696cff] bg-[#696cff]/10 border-[#696cff]/20", target: "subjects" },
    { label: "Total Kelas", value: classes.length, icon: Layers, color: "text-[#03c3ec] bg-[#03c3ec]/10 border-[#03c3ec]/20", target: "classes" },
    { label: "Total Siswa", value: students.length, icon: Users, color: "text-[#71dd37] bg-[#71dd37]/10 border-[#71dd37]/20", target: "students" },
    { label: "Jurnal Mengajar", value: journals.length, icon: ClipboardList, color: "text-[#ffab00] bg-[#ffab00]/10 border-[#ffab00]/20", target: "journals" },
    { label: "Perangkat Ajar", value: resources.length, icon: FolderOpen, color: "text-[#696cff] bg-[#696cff]/10 border-[#696cff]/20", target: "resources" },
    { label: "Tugas Siswa", value: assignments.length, icon: FileSignature, color: "text-[#ffab00] bg-[#ffab00]/10 border-[#ffab00]/20", target: "assignments" },
  ];

  // --- Dynamic Chart Calculations (Tinjauan Ringkasan) ---
  // 1. Attendance Chart (Calculate attendance stats from stored data)
  const attStats = { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0 };
  attendance.forEach(att => {
    if (attStats[att.status] !== undefined) {
      attStats[att.status]++;
    }
  });
  const totalAtt = Object.values(attStats).reduce((a, b) => a + b, 0) || 1;
  const attPercentages = {
    Hadir: Math.round((attStats.Hadir / totalAtt) * 100),
    Izin: Math.round((attStats.Izin / totalAtt) * 100),
    Sakit: Math.round((attStats.Sakit / totalAtt) * 100),
    Alfa: Math.round((attStats.Alfa / totalAtt) * 100),
  };

  // 2. Grade Chart (Calculate grades count: A, B, C, D, E)
  const gradeCounts = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  grades.forEach(g => {
    if (gradeCounts[g.predicate] !== undefined) {
      gradeCounts[g.predicate]++;
    }
  });
  const totalGrades = Object.values(gradeCounts).reduce((a, b) => a + b, 0) || 1;
  const maxGradeCount = Math.max(...Object.values(gradeCounts), 5); // Minimum y-scale height is 5


  // --- Dynamic Progress & Completeness Calculations (Tab Analisis Progres) ---
  const currentClass = classes.find(c => c.id === selectedClassId);
  const currentSubject = subjects.find(s => s.id === selectedSubjectId);
  
  const classStudents = students.filter(s => s.classId === selectedClassId);
  const classGrades = grades.filter(g => g.classId === selectedClassId && g.subjectId === selectedSubjectId);
  const classAttendance = attendance.filter(a => a.classId === selectedClassId && a.subjectId === selectedSubjectId);

  // Averages
  const hasGrades = classGrades.length > 0;
  const avgFinalScore = hasGrades
    ? Math.round((classGrades.reduce((sum, g) => sum + Number(g.finalScore), 0) / classGrades.length) * 10) / 10
    : 0;

  const avgAssignment = hasGrades
    ? Math.round((classGrades.reduce((sum, g) => sum + Number(g.assignmentScore), 0) / classGrades.length) * 10) / 10
    : 0;
  const avgDaily = hasGrades
    ? Math.round((classGrades.reduce((sum, g) => sum + Number(g.dailyScore), 0) / classGrades.length) * 10) / 10
    : 0;
  const avgPts = hasGrades
    ? Math.round((classGrades.reduce((sum, g) => sum + Number(g.ptsScore), 0) / classGrades.length) * 10) / 10
    : 0;
  const avgPas = hasGrades
    ? Math.round((classGrades.reduce((sum, g) => sum + Number(g.pasScore), 0) / classGrades.length) * 10) / 10
    : 0;

  // KKM (75) Completion
  const tuntasCount = classGrades.filter(g => Number(g.finalScore) >= 75).length;
  const ketuntasanPct = classStudents.length > 0
    ? Math.round((tuntasCount / classStudents.length) * 100)
    : 0;

  // Grade distributions for current filtered view
  const classGradeCounts = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  classGrades.forEach(g => {
    if (classGradeCounts[g.predicate] !== undefined) {
      classGradeCounts[g.predicate]++;
    }
  });
  const maxClassGradeCount = Math.max(...Object.values(classGradeCounts), 1);

  // Attendance for current filtered view
  const classAttStats = { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0 };
  classAttendance.forEach(att => {
    if (classAttStats[att.status] !== undefined) {
      classAttStats[att.status]++;
    }
  });
  const totalClassAtt = Object.values(classAttStats).reduce((a, b) => a + b, 0) || 1;
  const classAttPercentages = {
    Hadir: Math.round((classAttStats.Hadir / totalClassAtt) * 100),
    Izin: Math.round((classAttStats.Izin / totalClassAtt) * 100),
    Sakit: Math.round((classAttStats.Sakit / totalClassAtt) * 100),
    Alfa: Math.round((classAttStats.Alfa / totalClassAtt) * 100),
  };

  // Student list with dynamic individual grade & attendance progress
  const teacherMeetingsCount = Array.from(new Set(classAttendance.map(a => a.date))).length;

  const studentProgressList = classStudents.map(student => {
    const studentGrade = classGrades.find(g => g.studentNis === student.nis);
    
    // Attendance specific to current class & subject
    const studentAtts = classAttendance.filter(a => a.studentNis === student.nis);
    const presentCount = studentAtts.filter(a => a.status === 'Hadir').length;
    const studentAttPct = teacherMeetingsCount > 0 ? Math.round((presentCount / teacherMeetingsCount) * 100) : 100;

    return {
      student,
      grade: studentGrade,
      attendancePct: studentAttPct,
      totalAtts: teacherMeetingsCount,
      presentCount
    };
  });

  return (
    <div className="space-y-6">
      
      {/* Banner Card */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden p-6 lg:p-8 bg-gradient-to-r from-[#696cff] to-[#7f82ff] rounded-2xl shadow-lg shadow-[#696cff]/20 text-white"
      >
        <div className="relative z-10 max-w-xl">
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
            Selamat Datang di {dbInstance.getAppName()}!
          </h1>
          <p className="mt-2 text-sm text-blue-50/95 leading-relaxed">
            Kelola aktivitas akademik harian Anda mulai dari data siswa, rekap presensi harian, nilai tugas dan ujian, hingga pencatatan jurnal mengajar secara real-time.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button 
              onClick={() => onNavigate('journals')}
              className="px-4 py-2 bg-white text-[#696cff] rounded-xl font-semibold text-xs shadow-md hover:bg-blue-50 transition-colors"
            >
              Mulai Jurnal Mengajar
            </button>
            <button 
              onClick={() => onNavigate('grades')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl font-semibold text-xs transition-colors"
            >
              Input Nilai Siswa
            </button>
          </div>
        </div>
        {/* Decorative Circles */}
        <div className="absolute top-1/2 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl -translate-y-1/2 pointer-events-none"></div>
        <div className="absolute top-0 right-1/4 w-32 h-32 bg-white/5 rounded-full blur-xl pointer-events-none"></div>
      </motion.div>

      {/* Tab Switcher */}
      <div className="flex border-b border-gray-200 dark:border-gray-800/80 gap-1 overflow-x-auto shrink-0 scrollbar-none">
        <button
          onClick={() => setActiveTab('ringkasan')}
          className={`flex items-center gap-2 px-5 py-3.5 font-bold text-sm transition-all border-b-2 -mb-[2px] whitespace-nowrap ${
            activeTab === 'ringkasan'
              ? 'border-[#696cff] text-[#696cff] dark:text-gray-100'
              : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          <SlidersHorizontal className="w-4.5 h-4.5" />
          Tinjauan Ringkasan
        </button>
        <button
          onClick={() => setActiveTab('progres')}
          className={`flex items-center gap-2 px-5 py-3.5 font-bold text-sm transition-all border-b-2 -mb-[2px] whitespace-nowrap ${
            activeTab === 'progres'
              ? 'border-[#696cff] text-[#696cff] dark:text-gray-100'
              : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          <BarChart3 className="w-4.5 h-4.5" />
          Analisis Progres Saintifik
        </button>
        <button
          onClick={() => setActiveTab('profil')}
          className={`flex items-center gap-2 px-5 py-3.5 font-bold text-sm transition-all border-b-2 -mb-[2px] whitespace-nowrap ${
            activeTab === 'profil'
              ? 'border-[#696cff] text-[#696cff] dark:text-gray-100'
              : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          <User className="w-4.5 h-4.5" />
          Profil Guru & Akun
        </button>
      </div>

      {activeTab === 'ringkasan' ? (
        <div className="space-y-6">
          {/* Statistics Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
            {stats.map((stat, idx) => {
              const Icon = stat.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  onClick={() => onNavigate(stat.target)}
                  className="p-5 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 group hover:-translate-y-0.5"
                >
                  <div className="flex justify-between items-center">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider block">
                        {stat.label}
                      </span>
                      <span className="text-3xl font-extrabold text-gray-800 dark:text-gray-100 block tracking-tight">
                        {stat.value}
                      </span>
                    </div>
                    <div className={`p-3.5 rounded-xl border ${stat.color} transition-all group-hover:scale-110`}>
                      <Icon className="w-5.5 h-5.5" />
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-50 dark:border-gray-800/40 flex items-center justify-between text-xs text-[#696cff] font-semibold">
                    <span>Kelola data</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Attendance Statistics Chart */}
            <div className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-gray-200">
                    Grafik Kehadiran Siswa
                  </h3>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    Persentase akumulasi status presensi siswa dari data master.
                  </p>
                </div>
                <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-green-50 dark:bg-green-950/20 text-[11px] font-semibold text-green-600 dark:text-green-400 border border-green-100 dark:border-green-900/30">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Hadir: {attPercentages.Hadir}%</span>
                </span>
              </div>

              {/* Interactive Attendance Bars */}
              <div className="space-y-4 pt-2">
                {[
                  { label: 'Hadir', count: attStats.Hadir, pct: attPercentages.Hadir, color: 'bg-[#71dd37]' },
                  { label: 'Izin', count: attStats.Izin, pct: attPercentages.Izin, color: 'bg-[#03c3ec]' },
                  { label: 'Sakit', count: attStats.Sakit, pct: attPercentages.Sakit, color: 'bg-[#ffab00]' },
                  { label: 'Alfa', count: attStats.Alfa, pct: attPercentages.Alfa, color: 'bg-[#ff3e1d]' }
                ].map((bar, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-600 dark:text-gray-400 flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${bar.color}`}></span>
                        {bar.label}
                      </span>
                      <span className="text-gray-700 dark:text-gray-300 font-mono">
                        {bar.count} siswa ({bar.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${bar.pct}%` }}
                        transition={{ duration: 0.8, delay: i * 0.1 }}
                        className={`h-full rounded-full ${bar.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Student Grade Distribution Chart */}
            <div className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-gray-800 dark:text-gray-200">
                    Grafik Nilai Siswa
                  </h3>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    Distribusi predikat nilai akhir tugas dan ujian siswa.
                  </p>
                </div>
                <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-purple-50 dark:bg-purple-950/20 text-[11px] font-semibold text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/30">
                  <Award className="w-3.5 h-3.5" />
                  <span>Total Nilai: {grades.length}</span>
                </span>
              </div>

              {/* SVG Bar Chart for Grades */}
              <div className="h-44 flex items-end justify-between gap-4 pt-2 px-2 relative">
                
                {/* Grid background lines */}
                <div className="absolute inset-x-0 top-0 border-t border-dashed border-gray-100 dark:border-gray-800/50"></div>
                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-gray-100 dark:border-gray-800/50"></div>
                <div className="absolute inset-x-0 bottom-0 border-b border-gray-200 dark:border-gray-800/80"></div>

                {Object.entries(gradeCounts).map(([pred, val], i) => {
                  const heightPct = (val / maxGradeCount) * 100;
                  return (
                    <div key={pred} className="flex-1 flex flex-col items-center gap-2 h-full justify-end relative group">
                      {/* Tooltip on Hover */}
                      <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none bg-gray-800 text-white text-[10px] px-2 py-0.5 rounded shadow-sm z-10 font-semibold">
                        {val} Siswa
                      </div>
                      
                      {/* Animated Bar */}
                      <motion.div 
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPct}%` }}
                        transition={{ duration: 0.8, delay: i * 0.1 }}
                        className={`w-full max-w-10 rounded-t-lg bg-gradient-to-t ${
                          pred === 'A' ? 'from-[#696cff] to-[#8083ff]' :
                          pred === 'B' ? 'from-[#03c3ec] to-[#36d6f5]' :
                          pred === 'C' ? 'from-[#ffab00] to-[#ffbe3b]' :
                          pred === 'D' ? 'from-[#ff3e1d] to-[#ff6045]' :
                          'from-gray-400 to-gray-500'
                        } relative shadow-sm`}
                      />

                      {/* X-axis Label */}
                      <span className="text-xs font-bold text-gray-500 dark:text-gray-400 mt-1">
                        Predikat {pred}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Recent Activities Section */}
          <div className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs">
            <h3 className="font-bold text-gray-800 dark:text-gray-200 mb-5 flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#696cff]" />
              Aktivitas Terbaru
            </h3>
            
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-gray-400">
                <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
                <p className="text-sm">Belum ada riwayat aktivitas yang tercatat.</p>
              </div>
            ) : (
              <div className="relative border-l-2 border-gray-100 dark:border-gray-800 ml-3 pl-6 space-y-6">
                {logs.slice(0, 5).map((log, idx) => (
                  <div key={log.id} className="relative">
                    {/* Visual Dot on Timeline */}
                    <span className={`absolute -left-[31px] top-1.5 w-3 h-3 rounded-full border-2 border-white dark:border-[#1e1e2d] ${
                      log.category === 'academic' ? 'bg-[#696cff]' :
                      log.category === 'master' ? 'bg-[#03c3ec]' :
                      log.category === 'profile' ? 'bg-[#ffab00]' :
                      'bg-gray-400'
                    }`} />

                    {/* Log Details */}
                    <div className="space-y-1">
                      <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                        {log.message}
                      </p>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono">
                        {new Date(log.timestamp).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'progres' ? (
        // Detailed Scientific Progress Tab
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          {/* Controls Card */}
          <div className="p-5 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs flex flex-wrap gap-4 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#696cff]/10 text-[#696cff] rounded-xl">
                <Filter className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-800 dark:text-gray-200">
                  Parameter Analisis
                </h3>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Filter visualisasi progres akademik berdasarkan kelas dan mapel secara saintifik.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 items-center w-full lg:w-auto">
              {/* Class Filter */}
              <div className="flex-1 lg:flex-none">
                <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">
                  Kelas
                </label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full lg:w-48 px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff]"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  {classes.length === 0 && <option value="">Belum Ada Kelas</option>}
                </select>
              </div>

              {/* Subject Filter */}
              <div className="flex-1 lg:flex-none">
                <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1">
                  Mata Pelajaran
                </label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="w-full lg:w-56 px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff]"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                  ))}
                  {subjects.length === 0 && <option value="">Belum Ada Mapel</option>}
                </select>
              </div>
            </div>
          </div>

          {classes.length === 0 || subjects.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3 stroke-1" />
              <h3 className="font-bold text-gray-800 dark:text-gray-200 text-lg">Data Master Kosong</h3>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-sm mx-auto">
                Silakan buat minimal satu Kelas dan satu Mata Pelajaran terlebih dahulu di menu Data Master.
              </p>
            </div>
          ) : classStudents.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-3 stroke-1" />
              <h3 className="font-bold text-gray-800 dark:text-gray-200 text-lg">Tidak Ada Siswa</h3>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-sm mx-auto">
                Belum ada siswa yang terdaftar di kelas <strong>{currentClass?.name}</strong>. Silakan tambahkan data siswa terlebih dahulu di menu Data Master.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Dynamic Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                
                {/* 1. Average Score Widget */}
                <div className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs relative overflow-hidden group">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">
                        Rata-Rata Nilai Akhir Kelas
                      </span>
                      <span className="text-4xl font-black text-[#696cff] dark:text-blue-400 block tracking-tight pt-1">
                        {avgFinalScore}
                      </span>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500">
                        Dari {classGrades.length} siswa yang dinilai
                      </p>
                    </div>
                    <div className="p-3 bg-[#696cff]/5 dark:bg-[#696cff]/15 text-[#696cff] rounded-xl group-hover:scale-110 transition-transform">
                      <Award className="w-6 h-6" />
                    </div>
                  </div>
                  {/* Progress Line */}
                  <div className="mt-4 pt-4 border-t border-gray-50 dark:border-gray-800/40">
                    <div className="flex justify-between text-xs font-semibold mb-1 text-gray-500">
                      <span>Progres Nilai</span>
                      <span>{avgFinalScore}/100</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-50 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-[#696cff]"
                        style={{ width: `${avgFinalScore}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. KKM Completion Widget (SVG Circular Gauge) */}
                <div className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs flex items-center justify-between group">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">
                      Tingkat Ketuntasan Belajar
                    </span>
                    <span className="text-4xl font-black text-[#71dd37] block tracking-tight pt-1">
                      {ketuntasanPct}%
                    </span>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500 flex items-center gap-1.5 mt-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#71dd37]" />
                      <strong>{tuntasCount}</strong> dari {classStudents.length} siswa tuntas KKM (75)
                    </p>
                  </div>

                  {/* SVG Circular Ring */}
                  <div className="relative w-18 h-18 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="36"
                        cy="36"
                        r="30"
                        className="stroke-gray-100 dark:stroke-gray-800 fill-transparent"
                        strokeWidth="5"
                      />
                      <motion.circle
                        cx="36"
                        cy="36"
                        r="30"
                        className="stroke-[#71dd37] fill-transparent"
                        strokeWidth="5"
                        strokeDasharray={2 * Math.PI * 30}
                        initial={{ strokeDashoffset: 2 * Math.PI * 30 }}
                        animate={{ strokeDashoffset: 2 * Math.PI * 30 * (1 - ketuntasanPct / 100) }}
                        transition={{ duration: 1 }}
                      />
                    </svg>
                    <span className="absolute text-xs font-bold text-gray-700 dark:text-gray-300">
                      {ketuntasanPct}%
                    </span>
                  </div>
                </div>

                {/* 3. Class Attendance Percent Widget */}
                <div className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs relative overflow-hidden group">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest block">
                        Rata-Rata Kehadiran Kelas
                      </span>
                      <span className="text-4xl font-black text-[#03c3ec] block tracking-tight pt-1">
                        {classAttPercentages.Hadir}%
                      </span>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500">
                        Total {classAttendance.length} rekam presensi
                      </p>
                    </div>
                    <div className="p-3 bg-[#03c3ec]/5 dark:bg-[#03c3ec]/15 text-[#03c3ec] rounded-xl group-hover:scale-110 transition-transform">
                      <Activity className="w-6 h-6" />
                    </div>
                  </div>
                  {/* Progress Line */}
                  <div className="mt-4 pt-4 border-t border-gray-50 dark:border-gray-800/40">
                    <div className="flex justify-between text-xs font-semibold mb-1 text-gray-500">
                      <span>Prosentase Kehadiran</span>
                      <span>{classAttPercentages.Hadir}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-50 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-[#03c3ec]"
                        style={{ width: `${classAttPercentages.Hadir}%` }}
                      />
                    </div>
                  </div>
                </div>

              </div>

              {/* Graphical Analysis Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Visual Averages per Component */}
                <div className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs space-y-6">
                  <div>
                    <h4 className="font-bold text-gray-800 dark:text-gray-200">
                      Rata-Rata Komponen Nilai Akademik
                    </h4>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Rincian nilai rata-rata kelas berdasarkan pembobotan komponen secara ilmiah.
                    </p>
                  </div>

                  {!hasGrades ? (
                    <div className="py-10 text-center text-xs text-gray-400">
                      Belum ada nilai terinput untuk mata pelajaran ini.
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {[
                        { label: "Nilai Tugas (Bobot)", score: avgAssignment, color: "bg-[#696cff]" },
                        { label: "Ulangan Harian (UH)", score: avgDaily, color: "bg-[#03c3ec]" },
                        { label: "Penilaian Tengah Semester (PTS)", score: avgPts, color: "bg-[#ffab00]" },
                        { label: "Penilaian Akhir Semester (PAS)", score: avgPas, color: "bg-[#ff3e1d]" }
                      ].map((comp, i) => (
                        <div key={i} className="space-y-1.5">
                          <div className="flex justify-between text-xs font-bold text-gray-600 dark:text-gray-400">
                            <span>{comp.label}</span>
                            <span className="font-mono text-gray-800 dark:text-gray-200">{comp.score} / 100</span>
                          </div>
                          <div className="h-2.5 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${comp.score}%` }}
                              transition={{ duration: 0.8, delay: i * 0.1 }}
                              className={`h-full rounded-full ${comp.color}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Local Attendance & Grade Distributions */}
                <div className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs space-y-6">
                  <div>
                    <h4 className="font-bold text-gray-800 dark:text-gray-200">
                      Distribusi Predikat & Status Presensi Kelas
                    </h4>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Grafik saintifik penyebaran kompetensi belajar dan rekapitulasi kehadiran harian siswa.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 h-48">
                    {/* SVG Grade Predicates Distribution */}
                    <div className="border border-gray-50 dark:border-gray-800/50 rounded-xl p-3 flex flex-col justify-between">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block text-center">
                        Predikat Nilai
                      </span>
                      
                      <div className="flex items-end justify-between h-24 gap-1.5 px-1 relative">
                        {Object.entries(classGradeCounts).map(([pred, val], idx) => {
                          const hPct = (val / maxClassGradeCount) * 100;
                          return (
                            <div key={pred} className="flex-1 flex flex-col items-center justify-end h-full relative group">
                              <span className="opacity-0 group-hover:opacity-100 absolute bottom-full mb-0.5 text-[9px] bg-gray-800 text-white px-1.5 rounded pointer-events-none transition-opacity">
                                {val}
                              </span>
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: `${hPct || 5}%` }}
                                className={`w-full rounded-t-xs bg-gradient-to-t ${
                                  pred === 'A' ? 'from-[#696cff] to-[#8083ff]' :
                                  pred === 'B' ? 'from-[#03c3ec] to-[#36d6f5]' :
                                  pred === 'C' ? 'from-[#ffab00] to-[#ffbe3b]' :
                                  'from-[#ff3e1d] to-[#ff6045]'
                                }`}
                                transition={{ duration: 0.6, delay: idx * 0.05 }}
                              />
                              <span className="text-[10px] font-bold text-gray-400 mt-1">
                                {pred}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Attendance mini bars list */}
                    <div className="border border-gray-50 dark:border-gray-800/50 rounded-xl p-3 flex flex-col justify-between">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block text-center mb-1">
                        Persentase Presensi
                      </span>
                      <div className="space-y-2">
                        {[
                          { label: "Hadir", pct: classAttPercentages.Hadir, color: "bg-[#71dd37]" },
                          { label: "Izin", pct: classAttPercentages.Izin, color: "bg-[#03c3ec]" },
                          { label: "Sakit", pct: classAttPercentages.Sakit, color: "bg-[#ffab00]" },
                          { label: "Alfa", pct: classAttPercentages.Alfa, color: "bg-[#ff3e1d]" }
                        ].map((item, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <div className="flex justify-between text-[10px] font-semibold text-gray-500">
                              <span>{item.label}</span>
                              <span className="font-mono">{item.pct}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-gray-50 dark:bg-gray-800 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${item.pct}%` }}
                                className={`h-full rounded-full ${item.color}`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                </div>

              </div>

              {/* Comprehensive Student Roster Progress */}
              <div className="bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-gray-50 dark:border-gray-800/40 flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-gray-800 dark:text-gray-200">
                      Rincian Progres Individual Siswa
                    </h4>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Daftar performa saintifik, status kelulusan KKM, dan tingkat presensi harian per siswa di kelas ini.
                    </p>
                  </div>
                  <span className="px-3 py-1 bg-[#696cff]/10 text-[#696cff] text-[11px] font-bold rounded-full">
                    {classStudents.length} Siswa Terdaftar
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-[#151521]/60 text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider border-b border-gray-100 dark:border-gray-800">
                        <th className="py-3 px-5">NIS</th>
                        <th className="py-3 px-5">Nama Siswa</th>
                        <th className="py-3 px-3 text-center">Tugas</th>
                        <th className="py-3 px-3 text-center">UH</th>
                        <th className="py-3 px-3 text-center">PTS</th>
                        <th className="py-3 px-3 text-center">PAS</th>
                        <th className="py-3 px-4 text-center">Nilai Akhir</th>
                        <th className="py-3 px-3 text-center">Predikat</th>
                        <th className="py-3 px-4 text-center">Presensi</th>
                        <th className="py-3 px-5 text-center">Kelulusan KKM</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40">
                      {studentProgressList.map(({ student, grade, attendancePct }) => {
                        const isTuntas = grade && grade.finalScore >= 75;
                        return (
                          <tr key={student.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10 transition-colors">
                            <td className="py-3 px-5 font-mono text-gray-500">{student.nis}</td>
                            <td className="py-3 px-5 font-semibold text-gray-800 dark:text-gray-100">{student.fullName}</td>
                            
                            {/* Academic Components */}
                            <td className="py-3 px-3 text-center font-mono">{grade ? grade.assignmentScore : '-'}</td>
                            <td className="py-3 px-3 text-center font-mono">{grade ? grade.dailyScore : '-'}</td>
                            <td className="py-3 px-3 text-center font-mono">{grade ? grade.ptsScore : '-'}</td>
                            <td className="py-3 px-3 text-center font-mono">{grade ? grade.pasScore : '-'}</td>
                            
                            {/* Final Score */}
                            <td className="py-3 px-4 text-center font-bold">
                              {grade ? (
                                <span className={grade.finalScore >= 75 ? 'text-[#71dd37]' : 'text-[#ff3e1d]'}>
                                  {grade.finalScore}
                                </span>
                              ) : (
                                <span className="text-gray-400 italic">Belum dinilai</span>
                              )}
                            </td>

                            {/* Predicate */}
                            <td className="py-3 px-3 text-center font-bold text-gray-600 dark:text-gray-400">
                              {grade ? grade.predicate : '-'}
                            </td>

                            {/* Attendance % */}
                            <td className="py-3 px-4 text-center">
                              <span className={`font-mono font-bold ${attendancePct >= 85 ? 'text-green-500' : 'text-amber-500'}`}>
                                {attendancePct}%
                              </span>
                            </td>

                            {/* KKM Badge */}
                            <td className="py-3 px-5 text-center">
                              {!grade ? (
                                <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-400">
                                  Belum Input Nilai
                                </span>
                              ) : isTuntas ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-50 dark:bg-green-950/20 text-[#71dd37] border border-green-100 dark:border-green-900/30">
                                  <CheckCircle2 className="w-3 h-3" />
                                  TUNTAS
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/20 text-amber-500 border border-amber-100 dark:border-amber-900/30">
                                  <AlertCircle className="w-3 h-3" />
                                  BELUM TUNTAS
                                </span>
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
          )}

        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <ProfileView userRole="teacher" />
        </motion.div>
      )}

    </div>
  );
}
