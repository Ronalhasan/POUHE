/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FolderOpen, 
  Plus, 
  X, 
  Save, 
  Search, 
  AlertCircle, 
  FileText, 
  Trash2, 
  Download, 
  Paperclip,
  CheckCircle2,
  BookOpen,
  Layers,
  Info
} from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { TeachingResource, SchoolClass, Subject } from '../types';
import { exportHtmlToWord } from '../lib/wordExport';

export default function TeachingResourceView() {
  const [resources, setResources] = useState<TeachingResource[]>(dbInstance.getTeachingResources());
  const [classes, setClasses] = useState<SchoolClass[]>(dbInstance.getClasses());
  const [subjects, setSubjects] = useState<Subject[]>(dbInstance.getSubjects());

  const [search, setSearch] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Sync state with Supabase in real-time
  React.useEffect(() => {
    const handleSync = () => {
      setResources(dbInstance.getTeachingResources());
      setClasses(dbInstance.getClasses());
      setSubjects(dbInstance.getSubjects());
    };
    window.addEventListener('guruku_db_synced', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
    };
  }, []);

  const filteredResources = resources.filter(res => {
    const sub = subjects.find(s => s.id === res.subjectId);
    const cls = classes.find(c => c.id === res.classId);
    
    const matchesSearch = (
      res.title.toLowerCase().includes(search.toLowerCase()) ||
      (res.description || '').toLowerCase().includes(search.toLowerCase()) ||
      res.fileName.toLowerCase().includes(search.toLowerCase())
    );

    const matchesSubject = selectedSubjectFilter === 'all' || res.subjectId === selectedSubjectFilter;
    const matchesClass = selectedClassFilter === 'all' || res.classId === selectedClassFilter;

    return matchesSearch && matchesSubject && matchesClass;
  });

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setSubjectId(subjects[0]?.id || '');
    setClassId(classes[0]?.id || '');
    setFileName('');
    setFileUrl('');
    setErrorMsg('');
    setIsFormOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedExtensions = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'];
      const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      
      if (!allowedExtensions.includes(fileExt)) {
        alert("Format file tidak didukung! Harap unggah file PDF, Word, Excel, atau PPT.");
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        alert("Ukuran file maksimal adalah 10 MB!");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setFileName(file.name);
          setFileUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!title.trim() || !subjectId || !classId) {
      setErrorMsg('Harap isi judul perangkat, mata pelajaran, dan kelas dengan benar!');
      return;
    }

    if (!fileName || !fileUrl) {
      setErrorMsg('Harap unggah berkas dokumen perangkat ajar!');
      return;
    }

    dbInstance.addTeachingResource({
      title: title.trim(),
      description: description.trim() || undefined,
      classId,
      subjectId,
      fileName,
      fileUrl
    });

    setResources(dbInstance.getTeachingResources());
    resetForm();
    
    setSuccessMsg('Perangkat ajar berhasil diunggah!');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      dbInstance.deleteTeachingResource(deleteTargetId);
      setResources(dbInstance.getTeachingResources());
      setDeleteTargetId(null);
      setShowDeleteModal(false);
    }
  };

  // Helper to render class badge colors
  const getClassBadgeStyle = (lvl: string) => {
    switch (lvl) {
      case 'X': return 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30';
      case 'XI': return 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30';
      case 'XII': return 'bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/30';
      default: return 'bg-gray-50 text-gray-600 border-gray-100 dark:bg-gray-800/40 dark:text-gray-400 dark:border-gray-700/50';
    }
  };

  const getFileIconColor = (filename: string) => {
    const ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
    if (ext === '.pdf') return 'text-red-500';
    if (['.doc', '.docx'].includes(ext)) return 'text-blue-500';
    if (['.xls', '.xlsx'].includes(ext)) return 'text-green-500';
    if (['.ppt', '.pptx'].includes(ext)) return 'text-orange-500';
    return 'text-[#696cff]';
  };

  return (
    <div id="resource-export-container" className="space-y-6 relative">
      
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2.5">
            <FolderOpen className="w-6.5 h-6.5 text-[#696cff]" />
            Perangkat Ajar Guru
          </h1>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Unggah dan kelola rencana mengajar, modul ajar, silabus, dan materi pembelajaran berbasis Kurikulum Merdeka.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              const el = document.getElementById('resource-export-container') || document.body;
              exportHtmlToWord(el, `Daftar_Perangkat_Ajar_${new Date().toISOString().split('T')[0]}.doc`, 'Daftar Perangkat Ajar Guru');
            }}
            className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all cursor-pointer"
            title="Unduh Daftar Perangkat Ajar dalam Format Dokumen Word (.doc)"
          >
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Unduh Word (.doc)</span>
          </button>
          <button
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-[#696cff] hover:bg-[#5f61e6] active:scale-98 text-white text-xs font-bold rounded-xl shadow-lg shadow-[#696cff]/20 hover:shadow-xl transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Unggah Perangkat Baru
          </button>
        </div>
      </div>

      {/* Success Alert */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-xl text-xs flex items-center gap-2.5 shadow-sm"
          >
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500" />
            <span className="font-semibold">{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters and Search Panel */}
      <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-5 shadow-xs flex flex-wrap items-center gap-4 transition-all">
        {/* Search */}
        <div className="flex-1 min-w-[240px] relative">
          <Search className="w-4.5 h-4.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari perangkat berdasarkan judul, materi atau nama file..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
          />
        </div>

        {/* Subject Filter */}
        <div className="min-w-[150px]">
          <select
            value={selectedSubjectFilter}
            onChange={(e) => setSelectedSubjectFilter(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
          >
            <option value="all">Semua Mata Pelajaran</option>
            {subjects.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        {/* Class Filter */}
        <div className="min-w-[140px]">
          <select
            value={selectedClassFilter}
            onChange={(e) => setSelectedClassFilter(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
          >
            <option value="all">Semua Kelas</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Resources Cards Layout */}
      {filteredResources.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredResources.map((res) => {
            const sub = subjects.find(s => s.id === res.subjectId);
            const cls = classes.find(c => c.id === res.classId);

            return (
              <motion.div
                key={res.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:shadow-md hover:border-gray-200/60 dark:hover:border-gray-700/60 transition-all group relative overflow-hidden"
              >
                <div>
                  {/* Category badgess */}
                  <div className="flex flex-wrap gap-1.5 mb-3.5">
                    {cls && (
                      <span className={`px-2.5 py-0.5 border rounded-full text-[10px] font-bold tracking-wide uppercase ${getClassBadgeStyle(cls.level)}`}>
                        {cls.name}
                      </span>
                    )}
                    {sub && (
                      <span className="px-2.5 py-0.5 bg-gray-50 dark:bg-[#151521] text-gray-500 dark:text-gray-400 border border-gray-200/50 dark:border-gray-800/80 rounded-full text-[10px] font-bold uppercase tracking-wider">
                        {sub.name}
                      </span>
                    )}
                  </div>

                  {/* Title and description */}
                  <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm group-hover:text-[#696cff] transition-colors leading-snug">
                    {res.title}
                  </h3>
                  <p className="text-gray-400 dark:text-gray-500 text-xs mt-2 line-clamp-2 leading-relaxed text-justify">
                    {res.description || 'Tidak ada deskripsi rincian khusus yang ditulis guru untuk perangkat ini.'}
                  </p>
                </div>

                {/* File box */}
                <div className="mt-4 pt-4 border-t border-gray-50 dark:border-gray-800/50 flex flex-col gap-3">
                  <div className="flex items-center gap-2.5 bg-gray-50 dark:bg-[#151521] border border-gray-100 dark:border-gray-800 p-2.5 rounded-xl">
                    <FileText className={`w-8 h-8 shrink-0 ${getFileIconColor(res.fileName)}`} />
                    <div className="min-w-0 flex-1 leading-tight">
                      <span className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 truncate" title={res.fileName}>
                        {res.fileName}
                      </span>
                      <span className="block text-[9px] text-gray-400 dark:text-gray-500 font-mono mt-0.5">
                        Uploaded: {res.uploadedAt}
                      </span>
                    </div>
                  </div>

                  {/* Download and delete buttons */}
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={() => handleDeleteClick(res.id)}
                      className="p-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 hover:dark:bg-red-950/40 text-red-500 hover:text-red-700 dark:text-red-400 rounded-xl transition-all cursor-pointer"
                      title="Hapus Dokumen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    
                    {res.fileUrl ? (
                      <a
                        href={res.fileUrl}
                        download={res.fileName}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#696cff]/10 text-[#696cff] hover:bg-[#696cff]/25 dark:bg-[#696cff]/20 dark:text-[#8592ff] rounded-xl text-xs font-bold transition-all"
                        title="Unduh Perangkat"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Unduh
                      </a>
                    ) : (
                      <button
                        onClick={() => alert('File tidak dapat ditemukan atau korup.')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gray-100 text-gray-400 rounded-xl text-xs font-semibold cursor-not-allowed"
                        disabled
                      >
                        <Download className="w-3.5 h-3.5" />
                        Unduh
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-12 text-center shadow-xs">
          <FolderOpen className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="font-bold text-gray-700 dark:text-gray-200 text-sm">Belum Ada Perangkat Ajar</h3>
          <p className="text-gray-400 dark:text-gray-500 text-xs mt-1 max-w-sm mx-auto">
            Tidak ada perangkat ajar yang sesuai dengan kriteria pencarian Anda. Klik tombol diatas untuk mengunggah rencana mengajar pertama Anda.
          </p>
        </div>
      )}

      {/* Upload Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetForm}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl overflow-hidden z-10 flex flex-col"
            >
              {/* Modal Header */}
              <div className="px-6 py-4.5 border-b border-gray-100 dark:border-gray-800/60 flex justify-between items-center bg-gray-50/50 dark:bg-[#1a1a26]">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-5 h-5 text-[#696cff]" />
                  <span className="font-bold text-gray-800 dark:text-gray-100 text-sm">Unggah Perangkat Ajar Baru</span>
                </div>
                <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
                {errorMsg && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="font-medium">{errorMsg}</span>
                  </div>
                )}

                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Nama / Judul Perangkat Ajar <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: RPP Matematika Bab Fungsi Komposisi"
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                    Rincian / Deskripsi Perangkat
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    placeholder="Tulis deskripsi singkat mengenai perangkat pembelajaran ini..."
                    className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors resize-none"
                  />
                </div>

                {/* Subject & Class Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                      Mata Pelajaran <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
                    >
                      {(classId ? dbInstance.getSubjectsForClass(classId) : subjects).map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500">
                      Kelas Target <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={classId}
                      onChange={(e) => {
                        const newClassId = e.target.value;
                        setClassId(newClassId);
                        const autoSub = dbInstance.getTeachingSubjectIdForClass(newClassId);
                        setSubjectId(autoSub);
                      }}
                      className="w-full px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
                    >
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* File Upload Box */}
                <div className="space-y-2 pt-2 border-t border-dashed border-gray-100 dark:border-gray-800/80">
                  <label className="text-xs font-semibold uppercase text-gray-400 dark:text-gray-500 block">
                    Pilih Berkas Perangkat Ajar <span className="text-red-500">*</span>
                  </label>
                  
                  <div className="relative">
                    <input
                      type="file"
                      id="resource-file-input"
                      onChange={handleFileUpload}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                    />
                    
                    <label
                      htmlFor="resource-file-input"
                      className="w-full h-24 border border-dashed border-gray-200 dark:border-gray-800 hover:border-[#696cff] dark:hover:border-[#696cff]/60 rounded-xl flex flex-col items-center justify-center gap-1.5 cursor-pointer text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-[#696cff] transition-all bg-gray-50/40 dark:bg-transparent"
                    >
                      <Paperclip className="w-5 h-5 shrink-0 text-[#696cff]" />
                      <span className="truncate max-w-[280px]">
                        {fileName ? fileName : "Klik untuk Pilih File..."}
                      </span>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 font-normal">Format yang didukung: PDF, Word, Excel, PPT (Maks. 10MB)</p>
                    </label>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-gray-100 dark:border-gray-800/60 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-xl text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#696cff] hover:bg-[#5f61e6] active:scale-98 text-white text-xs font-bold rounded-xl shadow-md shadow-[#696cff]/10"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Simpan Perangkat
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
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
              <div className="mx-auto w-14 h-14 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center text-red-500 dark:text-red-400 mb-4">
                <Trash2 className="w-6 h-6" />
              </div>

              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">
                Hapus Perangkat Ajar?
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
                Apakah Anda yakin ingin menghapus dokumen perangkat ajar ini? Tindakan ini bersifat permanen dan tidak dapat dibatalkan.
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 active:scale-98 text-white text-xs font-bold shadow-md shadow-red-500/15 transition-all cursor-pointer"
                >
                  Hapus Permanen
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
