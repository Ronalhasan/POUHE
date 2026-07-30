/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, Users, User, ShieldAlert, Sparkles, Search, Filter, Clock, Check } from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { ParentFeedbackChat, Student } from '../types';

interface ChatForumProps {
  userRole?: 'teacher' | 'student' | 'parent' | 'kepsek' | 'admin';
  studentNis?: string | null;
}

export default function ChatForum({ userRole = 'teacher', studentNis = null }: ChatForumProps) {
  const [chats, setChats] = useState<ParentFeedbackChat[]>(dbInstance.getChats());
  const [students, setStudents] = useState<Student[]>(dbInstance.getStudents());
  const [profile, setProfile] = useState(dbInstance.getProfile());
  
  // Input fields
  const [messageText, setMessageText] = useState('');
  const [customParentName, setCustomParentName] = useState('');
  
  // Filters
  const [selectedStudentFilter, setSelectedStudentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Active Session context
  const sessionUserId = sessionStorage.getItem('guruku_session_user_id') || '';
  const sessionEmail = (sessionStorage.getItem('guruku_session_email') || '').toLowerCase().trim();
  const sessionNis = studentNis || sessionStorage.getItem('guruku_session_nis') || '';
  const isRonalHasan = sessionEmail === 'ronalhasan644@gmail.com';

  const adminAccount = dbInstance.getAdminAccounts().find(a => a.id === sessionUserId || (a.email || '').toLowerCase().trim() === sessionEmail);
  const kepsekAccount = dbInstance.getKepsekAccounts().find(a => a.id === sessionUserId || (a.email || '').toLowerCase().trim() === sessionEmail);
  const guruAccount = dbInstance.getGuruAccounts().find(g => g.id === sessionUserId || (g.email || '').toLowerCase().trim() === sessionEmail);
  const perwalianAccount = dbInstance.getPerwalianAccounts().find(p => p.id === sessionUserId || (p.email || '').toLowerCase().trim() === sessionEmail || p.studentNis === sessionNis);
  
  // Set default student profile if studentNis is linked to a single student
  const currentStudent = sessionNis 
    ? students.find(s => s.nis === sessionNis || s.id === sessionUserId || (s.email || '').toLowerCase().trim() === sessionEmail) 
    : null;

  useEffect(() => {
    if (userRole === 'parent' || userRole === 'student') {
      if (!customParentName) {
        if (perwalianAccount?.parentName) {
          setCustomParentName(perwalianAccount.parentName);
        } else if (currentStudent?.fullName) {
          setCustomParentName(`Orang Tua / Wali ${currentStudent.fullName}`);
        } else if (isRonalHasan) {
          setCustomParentName('Ronal Hasan (Orang Tua / Wali)');
        }
      }
    }
  }, [userRole, perwalianAccount, currentStudent, isRonalHasan]);

  // Subscribe to reactive chat updates
  useEffect(() => {
    const handleChatUpdate = () => {
      setChats(dbInstance.getChats());
    };
    window.addEventListener('guruku_chat_updated', handleChatUpdate);
    window.addEventListener('guruku_db_synced', handleChatUpdate);
    return () => {
      window.removeEventListener('guruku_chat_updated', handleChatUpdate);
      window.removeEventListener('guruku_db_synced', handleChatUpdate);
    };
  }, []);

  // Scroll to bottom when chats change
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chats]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = messageText.trim();
    if (!text) return;

    if (userRole === 'teacher' || userRole === 'admin' || userRole === 'kepsek' || (isRonalHasan && userRole !== 'parent' && userRole !== 'student')) {
      const activeTeacherName = 
        userRole === 'admin' ? (adminAccount?.name || (isRonalHasan ? 'Ronal Hasan (Admin)' : 'Administrator'))
        : userRole === 'kepsek' ? (kepsekAccount?.name || 'Kepala Sekolah')
        : (guruAccount?.name || profile.name || (isRonalHasan ? 'Ronal Hasan, S.Pd.' : 'Guru Mata Pelajaran'));

      const selectedTargetStudent = selectedStudentFilter !== 'all' 
        ? students.find(s => s.nis === selectedStudentFilter) 
        : null;

      dbInstance.sendChatMessage(
        sessionUserId || 'teacher',
        activeTeacherName,
        'teacher',
        text,
        selectedTargetStudent?.nis,
        selectedTargetStudent?.fullName
      );
    } else {
      // Parent role or Student role
      const matchedPerwalian = perwalianAccount || dbInstance.getPerwalianAccounts().find(
        p => p.id === sessionUserId || (p.email || '').toLowerCase().trim() === sessionEmail || p.studentNis === sessionNis
      );
      const matchedStudent = currentStudent || students.find(
        s => s.nis === sessionNis || s.id === sessionUserId || (s.email || '').toLowerCase().trim() === sessionEmail
      );

      const senderName = customParentName.trim() ||
        matchedPerwalian?.parentName ||
        (matchedStudent ? `Orang Tua / Wali ${matchedStudent.fullName}` : (isRonalHasan ? 'Ronal Hasan (Orang Tua / Wali)' : 'Orang Tua / Wali'));

      const targetNis = matchedStudent?.nis || (matchedPerwalian && matchedPerwalian.studentNis !== sessionNis ? matchedPerwalian.studentNis : sessionNis) || undefined;
      const targetStudentName = matchedStudent?.fullName || matchedPerwalian?.studentName || undefined;

      dbInstance.sendChatMessage(
        sessionUserId || targetNis || 'parent',
        senderName,
        'parent',
        text,
        targetNis,
        targetStudentName
      );
    }

    setMessageText('');
  };

  // Filter logic
  const filteredChats = chats.filter(chat => {
    // 1. Student context filter
    if (selectedStudentFilter !== 'all') {
      if (chat.studentNis !== selectedStudentFilter) return false;
    }

    // 2. Search text filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const nameMatch = chat.senderName.toLowerCase().includes(q);
      const msgMatch = chat.message.toLowerCase().includes(q);
      const studMatch = chat.studentName?.toLowerCase().includes(q) || false;
      return nameMatch || msgMatch || studMatch;
    }

    return true;
  });

  // Calculate quick recap stats
  const totalFeedback = chats.filter(c => c.senderRole === 'parent').length;
  const uniqueParents = new Set(chats.filter(c => c.senderRole === 'parent').map(c => c.senderId)).size;

  return (
    <div className="space-y-6">
      
      {/* Header and Branding */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-[#696cff]" />
          Forum Feedback & Komunikasi Orang Tua
        </h1>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          Wadah interaksi dua arah yang transparan antara Guru dan Orang Tua/Wali siswa.
        </p>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Panel: Stats and Controls */}
        <div className="lg:col-span-1 space-y-4">
          
          {/* Transparency Info Card */}
          <div className="p-4 bg-gradient-to-br from-[#696cff]/10 to-[#696cff]/5 border border-[#696cff]/20 dark:border-[#696cff]/10 rounded-2xl">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-white dark:bg-[#1e1e2d] text-[#696cff] shadow-xs">
                <ShieldAlert className="w-5 h-5 stroke-[1.5]" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">Asas Transparansi</h4>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 leading-normal">
                  Semua feedback dari orang tua dan tanggapan guru dapat dilihat secara terbuka demi kemajuan pembelajaran siswa.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Analytics */}
          <div className="p-4 bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Statistik Forum</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#151521]/60 border border-gray-100/50 dark:border-gray-800/40">
                <span className="block text-lg font-black text-gray-800 dark:text-gray-100 font-mono">{totalFeedback}</span>
                <span className="text-[9px] text-gray-400 font-semibold uppercase">Total Feedback</span>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#151521]/60 border border-gray-100/50 dark:border-gray-800/40">
                <span className="block text-lg font-black text-gray-800 dark:text-gray-100 font-mono">{uniqueParents}</span>
                <span className="text-[9px] text-gray-400 font-semibold uppercase">Orang Tua</span>
              </div>
            </div>
          </div>

          {/* Filters Panel */}
          <div className="p-4 bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Saring Feedback</h3>

            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 pointer-events-none">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                placeholder="Cari pesan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors"
              />
            </div>

            {/* Filter by Student Context (for Teachers, Admin, Kepsek) */}
            {(userRole === 'teacher' || userRole === 'admin' || userRole === 'kepsek') && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Berdasarkan Wali Siswa</label>
                <select
                  value={selectedStudentFilter}
                  onChange={(e) => setSelectedStudentFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs transition-colors cursor-pointer font-semibold"
                >
                  <option value="all">Semua Wali Siswa</option>
                  {students.map(s => (
                    <option key={s.id} value={s.nis}>{s.fullName} ({s.nis})</option>
                  ))}
                </select>
              </div>
            )}
          </div>

        </div>

        {/* Right Panel: Chat Forum Window */}
        <div className="lg:col-span-3 flex flex-col h-[600px] bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs overflow-hidden">
          
          {/* Thread Header */}
          <div className="p-4 border-b border-gray-50 dark:border-gray-800/40 bg-gray-50/50 dark:bg-[#1e1e2d] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#696cff]/10 text-[#696cff] flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Aliran Percakapan Aktif</h3>
                <p className="text-[10px] text-gray-400 dark:text-gray-500">Mata Pelajaran: Pembelajaran Sosial Emosional</p>
              </div>
            </div>
            
            {/* Context Badge */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 text-[10px] font-bold">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Dua Arah & Real-Time
            </div>
          </div>

          {/* Chat Messages Box */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#fcfcfd] dark:bg-[#151521]/20">
            {filteredChats.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <MessageSquare className="w-12 h-12 text-gray-300 dark:text-gray-700 stroke-1.5 mb-2 animate-bounce" />
                <p className="text-xs text-gray-400 dark:text-gray-500">Belum ada pesan yang sesuai dengan filter.</p>
              </div>
            ) : (
              filteredChats.map((chat) => {
                const isStaffRole = userRole === 'teacher' || userRole === 'admin' || userRole === 'kepsek' || (isRonalHasan && userRole !== 'parent' && userRole !== 'student');
                const isMe = isStaffRole
                  ? (chat.senderRole === 'teacher' || chat.senderId === sessionUserId || chat.senderId === 'teacher')
                  : (
                      chat.senderId === sessionUserId ||
                      (sessionNis && chat.senderId === sessionNis) ||
                      (currentStudent && chat.studentNis === currentStudent.nis) ||
                      chat.senderName === customParentName ||
                      (isRonalHasan && chat.senderName.toLowerCase().includes('ronal'))
                    );

                return (
                  <div key={chat.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      
                      {/* Sender Info Label */}
                      <div className="flex items-center gap-1.5 mb-1 text-[10px] text-gray-400">
                        <span className="font-bold text-gray-600 dark:text-gray-400">{chat.senderName}</span>
                        <span className={`px-1.5 py-0.5 rounded-sm font-extrabold uppercase text-[8px] ${
                          chat.senderRole === 'teacher' 
                            ? 'bg-blue-50 text-blue-500 dark:bg-blue-950/20 dark:text-blue-400' 
                            : 'bg-purple-50 text-purple-500 dark:bg-purple-950/20 dark:text-purple-400'
                        }`}>
                          {chat.senderRole === 'teacher' ? 'Guru / Admin' : 'Orang Tua / Wali'}
                        </span>
                        {chat.studentName && (
                          <span className="text-gray-300 dark:text-gray-600">
                            &bull; Siswa: {chat.studentName}
                          </span>
                        )}
                      </div>

                      {/* Text Bubble */}
                      <div className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                        isMe 
                          ? 'bg-[#696cff] text-white rounded-tr-none shadow-md shadow-[#696cff]/10' 
                          : 'bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800 text-gray-700 dark:text-gray-200 rounded-tl-none shadow-xs'
                      }`}>
                        <p className="whitespace-pre-wrap">{chat.message}</p>
                      </div>

                      {/* Time text */}
                      <span className="text-[9px] text-gray-400 font-semibold font-mono mt-1">
                        {new Date(chat.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </span>

                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Panel */}
          <div className="p-4 border-t border-gray-50 dark:border-gray-800/40 bg-white dark:bg-[#1e1e2d] space-y-3">
            
            {/* Customizer for Parent Name */}
            {(userRole === 'student' || userRole === 'parent') && (
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl">
                <span className="text-[10px] text-gray-400 font-bold uppercase whitespace-nowrap">Nama Pengirim:</span>
                <input
                  type="text"
                  value={customParentName}
                  onChange={(e) => setCustomParentName(e.target.value)}
                  placeholder="Contoh: Ronal Hasan / Orang Tua / Wali"
                  className="w-full bg-transparent border-none outline-none focus:ring-0 text-xs font-bold text-gray-700 dark:text-gray-200"
                />
              </div>
            )}

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                placeholder={
                  (userRole === 'teacher' || userRole === 'admin' || userRole === 'kepsek' || (isRonalHasan && userRole !== 'parent' && userRole !== 'student'))
                    ? "Ketik balasan atau pesan forum guru/admin..." 
                    : "Ketik feedback, pertanyaan, atau tanggapan..."
                }
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-gray-50 dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs"
              />
              <button
                type="submit"
                disabled={!messageText.trim()}
                className="px-4 py-2.5 bg-[#696cff] hover:bg-[#5f62f3] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#696cff]/10 active:scale-95"
              >
                <span className="text-xs font-bold hidden md:inline">Kirim</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}
