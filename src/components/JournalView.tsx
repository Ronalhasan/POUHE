/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ClipboardList, 
  Plus, 
  X, 
  Save, 
  Search, 
  AlertCircle, 
  FileText, 
  Trash2, 
  Calendar, 
  Clock, 
  MapPin, 
  Paperclip,
  CheckCircle2,
  Info
} from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { TeachingJournal, SchoolClass, Subject } from '../types';
import { exportHtmlToWord } from '../lib/wordExport';

interface JournalViewProps {
  userRole?: 'teacher' | 'student' | 'admin' | 'kepsek' | 'parent';
}

export default function JournalView({ userRole = 'teacher' }: JournalViewProps) {
  const canEdit = userRole === 'teacher' || userRole === 'admin';
  const [journals, setJournals] = useState<TeachingJournal[]>(dbInstance.getJournals());
  const [classes, setClasses] = useState<SchoolClass[]>(dbInstance.getClasses());
  const [subjects, setSubjects] = useState<Subject[]>(dbInstance.getSubjects());

  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [viewingJournal, setViewingJournal] = useState<TeachingJournal | null>(null);

  // Deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Sync state with Supabase in real-time
  React.useEffect(() => {
    const handleSync = () => {
      setJournals(dbInstance.getJournals());
      setClasses(dbInstance.getClasses());
      setSubjects(dbInstance.getSubjects());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
    };
  }, []);

  // Form states
  const [date, setDate] = useState(() => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localDate = new Date(today.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().split('T')[0];
  });
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [sessionTime, setSessionTime] = useState('07:30 - 09:00');
  const [topic, setTopic] = useState('');
  const [method, setMethod] = useState('');
  const [attendingCount, setAttendingCount] = useState(30);
  const [notes, setNotes] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const filteredJournals = journals.filter(j => {
    const sub = subjects.find(s => s.id === j.subjectId);
    const cls = classes.find(c => c.id === j.classId);
    const searchString = `${j.topic} ${j.method} ${j.notes} ${sub?.name || ''} ${cls?.name || ''}`.toLowerCase();
    return searchString.includes(search.toLowerCase());
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const resetForm = () => {
    setDate(new Date().toISOString().split('T')[0]);
    setSubjectId(subjects[0]?.id || '');
    setClassId(classes[0]?.id || '');
    setSessionTime('07:30 - 09:00');
    setTopic('');
    setMethod('');
    setAttendingCount(30);
    setNotes('');
    setAttachmentName('');
    setAttachmentUrl('');
    setErrorMsg('');
    setIsFormOpen(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!topic.trim() || !method.trim() || attendingCount < 0) {
      setErrorMsg('Harap isi materi, metode pembelajaran, dan jumlah siswa hadir dengan valid!');
      return;
    }

    dbInstance.addJournal({
      date,
      subjectId,
      classId,
      sessionTime,
      topic: topic.trim(),
      method: method.trim(),
      attendingCount: Number(attendingCount),
      notes: notes.trim(),
      attachmentName: attachmentName ? attachmentName : undefined,
      attachmentUrl: attachmentUrl ? attachmentUrl : undefined
    });

    setJournals(dbInstance.getJournals());
    resetForm();
    
    setSuccessMsg('Jurnal mengajar berhasil ditambahkan!');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid opening view modal
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      dbInstance.deleteJournal(deleteTargetId);
      setJournals(dbInstance.getJournals());
      setDeleteTargetId(null);
      setShowDeleteModal(false);
    }
  };

  // Reads the lesson material attachment and stores as Base64 URL
  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran file maksimal adalah 5 MB!");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setAttachmentName(file.name);
          setAttachmentUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div id="journal-export-container" className="space-y-6 relative">
      
      {/* Header and Trigger Form */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-[#ffab00]" />
            Jurnal Mengajar Guru
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Catat jurnal harian kegiatan mengajar, topik materi, metode belajar-mengajar, dan lampiran RPP/modul.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              const el = document.getElementById('journal-export-container') || document.body;
              exportHtmlToWord(el, `Jurnal_Mengajar_Guru_${new Date().toISOString().split('T')[0]}.doc`, 'Jurnal Mengajar Guru');
            }}
            className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all cursor-pointer"
            title="Unduh Rekap Jurnal Mengajar dalam Format Dokumen Word (.doc)"
          >
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Unduh Word (.doc)</span>
          </button>
          {canEdit && !isFormOpen && (
            <button
              onClick={() => {
                resetForm();
                setIsFormOpen(true);
              }}
              className="px-4 py-2.5 bg-[#ffab00] hover:bg-[#e09600] text-white rounded-xl font-semibold text-xs shadow-md shadow-[#ffab00]/20 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tulis Jurnal Mengajar
            </button>
          )}
        </div>
      </div>

      {successMsg && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 rounded-xl flex items-center gap-3 text-xs text-green-700 dark:text-green-400"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </motion.div>
      )}

      {/* Editor Block */}
      {isFormOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-md space-y-4"
        >
          <div className="flex justify-between items-center pb-3 border-b border-gray-50 dark:border-gray-800/40">
            <h3 className="font-bold text-gray-800 dark:text-gray-200">
              Form Pengisian Jurnal Agenda Mengajar
            </h3>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
              <X className="w-5 h-5" />
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/40 rounded-xl text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Tanggal Mengajar
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-sm transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Mata Pelajaran
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-sm transition-colors font-semibold"
              >
                {(classId ? dbInstance.getSubjectsForClass(classId) : subjects).map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Kelas
              </label>
              <select
                value={classId}
                onChange={(e) => {
                  const newClassId = e.target.value;
                  setClassId(newClassId);
                  const autoSub = dbInstance.getTeachingSubjectIdForClass(newClassId);
                  setSubjectId(autoSub);
                }}
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-sm transition-colors font-semibold"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Jam Pertemuan (Pelajaran)
              </label>
              <select
                value={sessionTime}
                onChange={(e) => setSessionTime(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-sm transition-colors"
              >
                <option value="07:30 - 09:00">Jam ke 1-2 (07:30 - 09:00)</option>
                <option value="09:30 - 11:00">Jam ke 3-4 (09:30 - 11:00)</option>
                <option value="11:15 - 12:45">Jam ke 5-6 (11:15 - 12:45)</option>
                <option value="13:30 - 15:00">Jam ke 7-8 (13:30 - 15:00)</option>
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Materi Pembelajaran (Topik Utama)
              </label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Barisan dan Deret Geometri Tak Hingga"
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-sm transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Metode Pembelajaran
              </label>
              <input
                type="text"
                required
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                placeholder="Contoh: Ceramah Interaktif, PBL"
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-sm transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Jumlah Siswa Hadir
              </label>
              <input
                type="number"
                min="0"
                required
                value={attendingCount}
                onChange={(e) => setAttendingCount(Math.max(0, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-sm transition-colors"
              />
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Catatan Kejadian / Hambatan Kelas
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Tulis kendala mengajar atau rekap respon siswa..."
                className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-sm transition-colors resize-none"
              />
            </div>

            {/* Lampiran Upload Manual */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                Lampirkan File RPP/Materi
              </label>
              <div className="relative">
                <input
                  type="file"
                  onChange={handleAttachmentUpload}
                  className="hidden"
                  id="file-upload-input"
                  accept=".pdf,image/png,image/jpeg,image/jpg,.doc,.docx"
                />
                <label
                  htmlFor="file-upload-input"
                  className="w-full h-[46px] border border-dashed border-gray-200 dark:border-gray-800 hover:border-[#ffab00] rounded-xl flex items-center justify-center gap-2 cursor-pointer text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-[#ffab00] transition-colors"
                >
                  <Paperclip className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-[120px]">
                    {attachmentName ? attachmentName : "Pilih File..."}
                  </span>
                </label>
              </div>
            </div>

            <div className="md:col-span-4 pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-xs font-semibold transition-all"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#ffab00] hover:bg-[#e09600] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-[#ffab00]/10"
              >
                <Save className="w-3.5 h-3.5" />
                Simpan Jurnal
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* History List Container */}
      <div className="bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800/80 shadow-xs overflow-hidden">
        
        {/* Search Header */}
        <div className="p-5 border-b border-gray-50 dark:border-gray-800/40 flex items-center justify-between gap-4">
          <div className="relative max-w-md w-full">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kata kunci jurnal, kelas, atau topik..."
              className="w-full pl-10 pr-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#ffab00] dark:text-gray-100 text-xs transition-colors"
            />
          </div>
          <span className="text-xs text-gray-400 font-mono">
            Total: {filteredJournals.length} agenda
          </span>
        </div>

        {/* Dynamic Card/Timeline-based Grid of History Journals */}
        {filteredJournals.length === 0 ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center">
            <AlertCircle className="w-8 h-8 mb-2 stroke-1.5" />
            <p className="text-sm font-medium">Jurnal mengajar tidak ditemukan atau belum pernah ditambahkan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-6">
            {filteredJournals.map((j) => {
              const sub = subjects.find(s => s.id === j.subjectId);
              const cls = classes.find(c => c.id === j.classId);

              return (
                <motion.div
                  key={j.id}
                  whileHover={{ y: -2 }}
                  onClick={() => setViewingJournal(j)}
                  className="p-5 bg-[#fdfdfd] dark:bg-[#161623] border border-gray-100 dark:border-gray-800/60 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 relative group flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Date and actions */}
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-mono text-gray-400 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {j.date}
                      </span>
                      {canEdit && (
                        <button
                          onClick={(e) => handleDeleteClick(j.id, e)}
                          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Hapus Jurnal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Class & Subject Headers */}
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#ffab00]/10 text-[#d89100]">
                        {cls ? cls.name : 'N/A'}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#696cff]/10 text-[#696cff] truncate max-w-[180px]">
                        {sub ? sub.name : 'N/A'}
                      </span>
                    </div>

                    {/* Topic Heading */}
                    <h3 className="font-bold text-gray-800 dark:text-gray-100 line-clamp-1">
                      {j.topic}
                    </h3>

                    {/* Short Notes */}
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">
                      {j.notes || "Tidak ada catatan kejadian khusus."}
                    </p>
                  </div>

                  {/* Meta info bottom */}
                  <div className="mt-4 pt-3 border-t border-gray-50 dark:border-gray-800/40 flex items-center justify-between text-[11px] text-gray-400 font-semibold">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {j.sessionTime}
                    </span>
                    <span className="text-[#ffab00]">
                      {j.attendingCount} Siswa Hadir
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Viewing Modal Detail */}
      <AnimatePresence>
        {viewingJournal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#1e1e2d] w-full max-w-lg rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl overflow-hidden p-6 relative space-y-6"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-800/60">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#ffab00]" />
                  <h3 className="font-bold text-gray-800 dark:text-gray-200">Detail Jurnal Mengajar</h3>
                </div>
                <button
                  onClick={() => setViewingJournal(null)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="space-y-4 text-sm text-gray-600 dark:text-gray-300">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Tanggal</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{viewingJournal.date}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Waktu Sesi</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{viewingJournal.sessionTime}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Mata Pelajaran</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {subjects.find(s => s.id === viewingJournal.subjectId)?.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Kelas</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {classes.find(c => c.id === viewingJournal.classId)?.name}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Materi Pembelajaran</span>
                  <span className="font-bold text-gray-800 dark:text-gray-100 text-base">{viewingJournal.topic}</span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Metode Pembelajaran</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{viewingJournal.method}</span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Jumlah Siswa Hadir</span>
                  <span className="font-semibold text-[#ffab00]">{viewingJournal.attendingCount} siswa</span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block text-justify">Catatan Jurnal</span>
                  <p className="p-3.5 bg-gray-50 dark:bg-[#151521] border border-gray-100 dark:border-gray-800/80 rounded-xl leading-relaxed text-xs">
                    {viewingJournal.notes || "Tidak ada catatan kendala mengajar khusus yang ditulis guru."}
                  </p>
                </div>

                {viewingJournal.attachmentName && (
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Dokumen Lampiran</span>
                    {viewingJournal.attachmentUrl ? (
                      <a
                        href={viewingJournal.attachmentUrl}
                        download={viewingJournal.attachmentName}
                        className="mt-1 inline-flex items-center gap-2 px-3.5 py-2.5 border border-[#ffab00]/20 bg-[#ffab00]/5 hover:bg-[#ffab00]/10 rounded-xl text-xs font-semibold text-[#ffab00] transition-all"
                        title="Unduh Lampiran"
                      >
                        <Paperclip className="w-4 h-4 text-[#ffab00]" />
                        <span>{viewingJournal.attachmentName} (Klik untuk Unduh)</span>
                      </a>
                    ) : (
                      <a
                        href="#"
                        onClick={(e) => { e.preventDefault(); alert('Lampiran materi: ' + viewingJournal.attachmentName + ' berhasil diunduh!'); }}
                        className="mt-1 inline-flex items-center gap-2 px-3 py-2 border border-gray-200 dark:border-gray-700 hover:border-[#ffab00] rounded-xl text-xs font-semibold text-[#ffab00] transition-colors"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>{viewingJournal.attachmentName}</span>
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800/60 flex justify-end">
                <button
                  onClick={() => setViewingJournal(null)}
                  className="px-4 py-2 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-xs font-semibold"
                >
                  Tutup Jurnal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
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
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center text-red-500">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">
                    Hapus Jurnal Mengajar
                  </h3>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500">
                    Konfirmasi penghapusan catatan jurnal
                  </p>
                </div>
              </div>

              <div className="space-y-3 my-5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed bg-red-50/20 dark:bg-red-950/10 p-4 rounded-xl border border-red-100/50 dark:border-red-900/20">
                <p className="font-semibold text-red-600 dark:text-red-400">
                  Apakah Anda yakin ingin menghapus catatan jurnal ini?
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  Catatan jurnal mengajar ini beserta riwayat kegiatannya akan dihapus secara permanen dari sistem {dbInstance.getAppName().split(' ')[0]}. Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all active:scale-[0.98]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold transition-all shadow-md shadow-red-500/10 active:scale-[0.98]"
                >
                  Ya, Hapus Permanen
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
