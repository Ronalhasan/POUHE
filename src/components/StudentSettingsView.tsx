import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  SlidersHorizontal, 
  Search, 
  CheckCircle, 
  XCircle, 
  UserCheck,
  UserX,
  Edit2, 
  Trash2, 
  Save, 
  X, 
  ShieldAlert,
  Lock,
  Mail,
  User,
  Users,
  Check,
  Database,
  FileText,
  Plus,
  Shield,
  Phone,
  Eye,
  EyeOff,
  UserPlus,
  Upload,
  RefreshCw
} from 'lucide-react';
import { dbInstance } from '../lib/storage';
import { Student, SchoolClass, KepsekAccount, GuruAccount, PerwalianAccount, AdminAccount } from '../types';

export default function StudentSettingsView() {
  // Navigation states
  const [activeSubMenu, setActiveSubMenu] = useState<'accounts' | 'system' | 'logs'>('accounts');
  const [accountRoleTab, setAccountRoleTab] = useState<'kepsek' | 'guru' | 'perwalian' | 'siswa' | 'admin'>('siswa');
  const [searchQuery, setSearchQuery] = useState('');

  // Data states
  const [students, setStudents] = useState<Student[]>(() => dbInstance.getStudents());
  const [classes, setClasses] = useState<SchoolClass[]>(() => dbInstance.getClasses());
  const [kepsekList, setKepsekList] = useState<KepsekAccount[]>(() => dbInstance.getKepsekAccounts());
  const [guruList, setGuruList] = useState<GuruAccount[]>(() => dbInstance.getGuruAccounts());
  const [perwalianList, setPerwalianList] = useState<PerwalianAccount[]>(() => dbInstance.getPerwalianAccounts());
  const [adminList, setAdminList] = useState<AdminAccount[]>(() => dbInstance.getAdminAccounts());
  const [logsList, setLogsList] = useState(() => dbInstance.getLogs());

  // Form Modals States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields State
  const [formName, setFormName] = useState('');
  const [formNip, setFormNip] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formParentName, setFormParentName] = useState('');
  const [formStudentNis, setFormStudentNis] = useState('');
  const [formStudentName, setFormStudentName] = useState('');
  const [formClassId, setFormClassId] = useState('');

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState<{ id: string, name: string, type: string } | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Password Visibility toggles
  const [showPasswords, setShowPasswords] = useState<{ [key: string]: boolean }>({});

  // Alert
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Supabase states
  const [supabaseUrl, setSupabaseUrl] = useState(dbInstance.supabaseUrl || '');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(dbInstance.supabaseAnonKey || '');
  const [syncStatus, setSyncStatus] = useState(dbInstance.syncStatus);
  const [syncError, setSyncError] = useState(dbInstance.syncError);

  // App Configuration states
  const [appName, setAppName] = useState(() => dbInstance.getAppName());
  const [appLogo, setAppLogo] = useState(() => dbInstance.getAppLogo());

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      triggerAlert('error', 'Format berkas harus berupa gambar (PNG, JPG, SVG, dsb)!');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      triggerAlert('error', 'Ukuran gambar maksimal adalah 2MB!');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      dbInstance.setAppLogo(base64);
      setAppLogo(base64);
      triggerAlert('success', 'Logo aplikasi berhasil diunggah!');
    };
    reader.onerror = () => {
      triggerAlert('error', 'Gagal membaca berkas logo!');
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    dbInstance.setAppLogo('');
    setAppLogo('');
    triggerAlert('success', 'Logo aplikasi dikembalikan ke default!');
  };

  const handleSaveAppName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName.trim()) {
      triggerAlert('error', 'Nama aplikasi tidak boleh kosong!');
      return;
    }
    dbInstance.setAppName(appName.trim());
    triggerAlert('success', 'Nama aplikasi berhasil diperbarui!');
  };

  // Reload collections
  const reloadData = () => {
    setStudents(dbInstance.getStudents());
    setClasses(dbInstance.getClasses());
    setKepsekList(dbInstance.getKepsekAccounts());
    setGuruList(dbInstance.getGuruAccounts());
    setPerwalianList(dbInstance.getPerwalianAccounts());
    setAdminList(dbInstance.getAdminAccounts());
    setLogsList(dbInstance.getLogs());
    setSyncStatus(dbInstance.syncStatus);
    setSyncError(dbInstance.syncError);
  };

  useEffect(() => {
    const handleSync = () => reloadData();
    window.addEventListener('guruku_db_synced', handleSync);
    window.addEventListener('guruku_profile_updated', handleSync);
    return () => {
      window.removeEventListener('guruku_db_synced', handleSync);
      window.removeEventListener('guruku_profile_updated', handleSync);
    };
  }, []);

  const triggerAlert = (type: 'success' | 'error', text: string) => {
    setAlertMsg({ type, text });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  const togglePasswordVisibility = (id: string) => {
    setShowPasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Setup Add Modal
  const openAddModal = () => {
    setFormName('');
    setFormNip('');
    setFormEmail('');
    setFormPassword('password123');
    setFormPhone('');
    setFormParentName('');
    setFormStudentNis('');
    setFormStudentName('');
    setFormClassId(classes[0]?.id || '');
    setIsAddModalOpen(true);
  };

  // Setup Edit Modal
  const openEditModal = (item: any) => {
    setEditingId(item.id);
    setFormName(item.name || item.fullName || '');
    setFormNip(item.nip || '');
    setFormEmail(item.email || '');
    setFormPassword(item.password || '');
    setFormPhone(item.phone || '');
    setFormParentName(item.parentName || '');
    setFormStudentNis(item.studentNis || item.nis || '');
    setFormStudentName(item.studentName || item.fullName || '');
    setFormClassId(item.classId || '');
    setIsEditModalOpen(true);
  };

  // Save Add
  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmail.trim() || !formPassword.trim()) {
      triggerAlert('error', 'Username/Email dan Password wajib diisi!');
      return;
    }

    try {
      if (accountRoleTab === 'kepsek') {
        dbInstance.addKepsekAccount({
          name: formName.trim(),
          nip: formNip.trim(),
          email: formEmail.trim(),
          password: formPassword.trim(),
          phone: formPhone.trim()
        });
        triggerAlert('success', `Akun Kepala Sekolah "${formName}" berhasil ditambahkan.`);
      } else if (accountRoleTab === 'guru') {
        dbInstance.addGuruAccount({
          name: formName.trim(),
          nip: formNip.trim(),
          email: formEmail.trim(),
          password: formPassword.trim(),
          phone: formPhone.trim()
        });
        triggerAlert('success', `Akun Guru "${formName}" berhasil ditambahkan.`);
      } else if (accountRoleTab === 'perwalian') {
        dbInstance.addPerwalianAccount({
          parentName: formParentName.trim(),
          studentNis: formStudentNis.trim(),
          studentName: formStudentName.trim(),
          email: formEmail.trim(),
          password: formPassword.trim(),
          phone: formPhone.trim()
        });
        triggerAlert('success', `Akun Perwalian "${formParentName}" berhasil ditambahkan.`);
      } else if (accountRoleTab === 'admin') {
        dbInstance.addAdminAccount({
          name: formName.trim(),
          email: formEmail.trim(),
          password: formPassword.trim()
        });
        triggerAlert('success', `Akun Guru "${formName}" berhasil ditambahkan.`);
      } else if (accountRoleTab === 'siswa') {
        // Direct addition of verified student
        dbInstance.addStudent({
          nis: formStudentNis.trim(),
          fullName: formStudentName.trim(),
          classId: formClassId,
          email: formEmail.trim(),
          password: formPassword.trim(),
          isVerified: true,
          gender: 'Laki-laki',
          birthPlace: '',
          birthDate: '',
          parentPhone: formPhone.trim(),
          address: ''
        });
        triggerAlert('success', `Akun Siswa "${formStudentName}" berhasil ditambahkan.`);
      }

      setIsAddModalOpen(false);
      reloadData();
    } catch (err: any) {
      triggerAlert('error', `Gagal menambahkan: ${err.message || err}`);
    }
  };

  // Save Edit
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;

    if (!formEmail.trim() || !formPassword.trim()) {
      triggerAlert('error', 'Username/Email dan Password wajib diisi!');
      return;
    }

    try {
      if (accountRoleTab === 'kepsek') {
        dbInstance.updateKepsekAccount(editingId, {
          name: formName.trim(),
          nip: formNip.trim(),
          email: formEmail.trim(),
          password: formPassword.trim(),
          phone: formPhone.trim()
        });
        triggerAlert('success', 'Akun Kepala Sekolah berhasil diperbarui.');
      } else if (accountRoleTab === 'guru') {
        dbInstance.updateGuruAccount(editingId, {
          name: formName.trim(),
          nip: formNip.trim(),
          email: formEmail.trim(),
          password: formPassword.trim(),
          phone: formPhone.trim()
        });
        triggerAlert('success', 'Akun Guru berhasil diperbarui.');
      } else if (accountRoleTab === 'perwalian') {
        dbInstance.updatePerwalianAccount(editingId, {
          parentName: formParentName.trim(),
          studentNis: formStudentNis.trim(),
          studentName: formStudentName.trim(),
          email: formEmail.trim(),
          password: formPassword.trim(),
          phone: formPhone.trim()
        });
        triggerAlert('success', 'Akun Perwalian berhasil diperbarui.');
      } else if (accountRoleTab === 'admin') {
        dbInstance.updateAdminAccount(editingId, {
          name: formName.trim(),
          email: formEmail.trim(),
          password: formPassword.trim()
        });
        triggerAlert('success', 'Akun Guru berhasil diperbarui.');
      } else if (accountRoleTab === 'siswa') {
        dbInstance.updateStudent(editingId, {
          nis: formStudentNis.trim(),
          fullName: formStudentName.trim(),
          classId: formClassId,
          email: formEmail.trim(),
          password: formPassword.trim()
        });
        triggerAlert('success', 'Akun Siswa berhasil diperbarui.');
      }

      setIsEditModalOpen(false);
      setEditingId(null);
      reloadData();
    } catch (err: any) {
      triggerAlert('error', `Gagal memperbarui: ${err.message || err}`);
    }
  };

  // Approval logic for pending students
  const handleApproveStudent = (std: Student) => {
    try {
      dbInstance.updateStudent(std.id, { isVerified: true });
      dbInstance.addLog('profile', `Menyetujui pendaftaran akun siswa: ${std.fullName} (NIS: ${std.nis})`);
      reloadData();
      triggerAlert('success', `Akun siswa "${std.fullName}" disetujui.`);
    } catch (err: any) {
      triggerAlert('error', `Gagal memverifikasi: ${err.message || err}`);
    }
  };

  // Reject registration
  const handleRejectStudent = (std: Student) => {
    if (!window.confirm(`Tolak & hapus registrasi akun untuk "${std.fullName}"?`)) return;
    try {
      dbInstance.updateStudent(std.id, { email: '', password: '', isVerified: undefined });
      dbInstance.addLog('profile', `Menolak registrasi akun siswa: ${std.fullName} (NIS: ${std.nis})`);
      reloadData();
      triggerAlert('success', `Registrasi akun siswa "${std.fullName}" ditolak.`);
    } catch (err: any) {
      triggerAlert('error', `Gagal menolak: ${err.message || err}`);
    }
  };

  // Delete flow
  const initiateDelete = (id: string, name: string, type: string) => {
    setDeleteTarget({ id, name, type });
    setShowDeleteModal(true);
  };

  const executeDelete = () => {
    if (!deleteTarget) return;
    try {
      const { id, type } = deleteTarget;
      if (type === 'kepsek') dbInstance.deleteKepsekAccount(id);
      else if (type === 'guru') dbInstance.deleteGuruAccount(id);
      else if (type === 'perwalian') dbInstance.deletePerwalianAccount(id);
      else if (type === 'admin') dbInstance.deleteAdminAccount(id);
      else if (type === 'siswa') dbInstance.deleteStudent(id);

      triggerAlert('success', `Akun "${deleteTarget.name}" berhasil dihapus.`);
      setShowDeleteModal(false);
      setDeleteTarget(null);
      reloadData();
    } catch (err: any) {
      triggerAlert('error', `Gagal menghapus: ${err.message || err}`);
    }
  };

  // Supabase save configuration
  const handleSaveSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      dbInstance.configureSupabase(supabaseUrl.trim(), supabaseAnonKey.trim());
      triggerAlert('success', 'Koneksi database eksternal Supabase berhasil disimpan. Sinkronisasi sedang berlangsung.');
      reloadData();
    } catch (err: any) {
      triggerAlert('error', `Gagal konfigurasi Supabase: ${err.message || err}`);
    }
  };

  // Reset local database completely
  const handleResetAppDatabase = () => {
    if (!window.confirm('PERINGATAN KERAS: Tindakan ini akan menghapus seluruh data lokal dan mengembalikan sistem ke kondisi bawaan pabrik. Lanjutkan?')) {
      return;
    }
    try {
      localStorage.clear();
      sessionStorage.clear();
      dbInstance.addLog('profile', 'Database dikosongkan dan direset ke kondisi default.');
      triggerAlert('success', 'Sistem berhasil direset. Halaman akan dimuat ulang dalam 2 detik...');
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err: any) {
      triggerAlert('error', `Gagal melakukan reset: ${err.message || err}`);
    }
  };

  // Filtering of active collection based on searchQuery
  const getFilteredData = () => {
    const q = searchQuery.toLowerCase().trim();
    if (accountRoleTab === 'kepsek') {
      return kepsekList.filter(k => (k.name?.toLowerCase() || '').includes(q) || (k.email?.toLowerCase() || '').includes(q) || (k.nip && k.nip.includes(q)));
    }
    if (accountRoleTab === 'guru') {
      return guruList.filter(g => (g.name?.toLowerCase() || '').includes(q) || (g.email?.toLowerCase() || '').includes(q) || (g.nip && g.nip.includes(q)));
    }
    if (accountRoleTab === 'perwalian') {
      return perwalianList.filter(p => (p.parentName?.toLowerCase() || '').includes(q) || (p.studentName?.toLowerCase() || '').includes(q) || (p.email?.toLowerCase() || '').includes(q));
    }
    if (accountRoleTab === 'admin') {
      return adminList.filter(a => (a.name?.toLowerCase() || '').includes(q) || (a.email?.toLowerCase() || '').includes(q));
    }
    // Siswa
    return students.filter(s => (s.fullName?.toLowerCase() || '').includes(q) || (s.nis || '').includes(q) || (s.email && s.email.toLowerCase().includes(q)));
  };

  const currentFilteredData = getFilteredData();

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-800 dark:text-gray-100 flex items-center gap-2">
          <SlidersHorizontal className="w-6 h-6 text-[#696cff]" />
          Setelan Kontrol Utama
        </h1>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          Atur seluruh akun pengguna dari berbagai peran, konfigurasi sinkronisasi cloud real-time, dan telusuri log keamanan audit sistem.
        </p>
      </div>

      {/* Main 3 Submenus Navigation Tabs */}
      <div className="grid grid-cols-3 p-1 bg-gray-100 dark:bg-[#151521] rounded-2xl">
        <button
          onClick={() => {
            setActiveSubMenu('accounts');
            setSearchQuery('');
          }}
          className={`py-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeSubMenu === 'accounts'
              ? 'bg-white dark:bg-[#1e1e2d] text-[#696cff] shadow-md shadow-gray-200/50 dark:shadow-none'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
          }`}
        >
          <Users className="w-4 h-4" />
          Manajemen Akun & Role
        </button>

        <button
          onClick={() => {
            setActiveSubMenu('system');
            setSearchQuery('');
          }}
          className={`py-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeSubMenu === 'system'
              ? 'bg-white dark:bg-[#1e1e2d] text-[#696cff] shadow-md shadow-gray-200/50 dark:shadow-none'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
          }`}
        >
          <Database className="w-4 h-4" />
          Pengaturan & Sinkronisasi
        </button>

        <button
          onClick={() => {
            setActiveSubMenu('logs');
            setSearchQuery('');
          }}
          className={`py-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeSubMenu === 'logs'
              ? 'bg-white dark:bg-[#1e1e2d] text-[#696cff] shadow-md shadow-gray-200/50 dark:shadow-none'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
          }`}
        >
          <FileText className="w-4 h-4" />
          Audit Keamanan & Log
        </button>
      </div>

      {/* Alert Message */}
      {alertMsg && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-medium ${
            alertMsg.type === 'success' 
              ? 'bg-green-50 dark:bg-green-950/20 border-green-100 dark:border-green-900/30 text-green-700 dark:text-green-400' 
              : 'bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/30 text-red-700 dark:text-red-400'
          }`}
        >
          {alertMsg.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-red-500 shrink-0" />
          )}
          <span className="flex-1">{alertMsg.text}</span>
          <button onClick={() => setAlertMsg(null)} className="opacity-60 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* SUBMENU CONTENT: 1. ACCOUNTS & ROLES */}
      {activeSubMenu === 'accounts' && (
        <div className="space-y-6">
          {/* Nested Account Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-gray-100 dark:border-gray-800/40 pb-3">
            {[
              { id: 'kepsek', label: 'Kepala Sekolah', count: kepsekList.length, color: 'text-purple-500' },
              { id: 'perwalian', label: 'Perwalian', count: perwalianList.length, color: 'text-[#03c3ec]' },
              { id: 'siswa', label: 'Siswa / Murid', count: students.length, color: 'text-[#71dd37]' },
              { id: 'admin', label: 'Guru', count: adminList.length, color: 'text-amber-500' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setAccountRoleTab(tab.id as any);
                  setSearchQuery('');
                }}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
                  accountRoleTab === tab.id
                    ? 'bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/60 text-gray-800 dark:text-gray-100 shadow-xs'
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                <div className={`w-2 h-2 rounded-full bg-current ${tab.color}`} />
                {tab.label}
                <span className="px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-[9px] font-mono font-bold text-gray-500">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Action Bar for accounts */}
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder={`Cari nama, email atau kredensial ${accountRoleTab}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-100 dark:border-gray-800/60 rounded-xl focus:outline-none focus:border-[#696cff] dark:text-gray-100 text-xs"
              />
            </div>

            <button
              onClick={openAddModal}
              className="px-4.5 py-2.5 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#696cff]/15 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Akun Baru
            </button>
          </div>

          {/* Accounts Grid / Table */}
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl overflow-hidden shadow-xs">
            {currentFilteredData.length === 0 ? (
              <div className="p-16 text-center text-gray-400 flex flex-col items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-gray-50 dark:bg-gray-800/40 flex items-center justify-center mb-4">
                  <UserX className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="font-bold text-sm text-gray-700 dark:text-gray-300">Tidak ada akun terdaftar</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-sm">
                  Belum ada akun di kategori ini atau tidak cocok dengan filter pencarian. Klik "Tambah Akun Baru" di atas untuk mendaftarkannya.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-50 dark:border-gray-800/40 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 bg-gray-50/50 dark:bg-[#191926]/40">
                      <th className="py-4 px-6">Identitas Pengguna</th>
                      <th className="py-4 px-6">Email / Username</th>
                      <th className="py-4 px-6">Nomor Sandi (Password)</th>
                      <th className="py-4 px-6">Detail Kontak / ID</th>
                      <th className="py-4 px-6 text-center">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 text-xs text-gray-600 dark:text-gray-300">
                    {currentFilteredData.map((item: any) => (
                      <tr key={item.id} className="hover:bg-gray-50/40 dark:hover:bg-[#1c1c2b]/30 transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#696cff]/10 dark:bg-[#696cff]/20 flex items-center justify-center text-[#696cff] font-bold text-sm font-sans overflow-hidden shrink-0">
                              {item.photoUrl ? (
                                <img src={item.photoUrl} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                (item.name || item.fullName || item.parentName || 'U').charAt(0).toUpperCase()
                              )}
                            </div>
                            <div>
                              <span className="block font-semibold text-gray-800 dark:text-gray-100">
                                {item.name || item.fullName || item.parentName}
                              </span>
                              {accountRoleTab === 'perwalian' && (
                                <span className="block text-[10px] text-gray-400">
                                  Wali dari: <span className="font-semibold text-[#03c3ec]">{item.studentName}</span>
                                </span>
                              )}
                              {accountRoleTab === 'siswa' && (
                                <span className="block text-[10px] text-gray-400">
                                  Status: {item.isVerified !== false ? (
                                    <span className="text-green-600 font-bold">Terverifikasi</span>
                                  ) : (
                                    <span className="text-amber-500 font-bold animate-pulse">Menunggu Persetujuan</span>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 font-mono font-semibold text-gray-700 dark:text-gray-300">
                          {item.email || '-'}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2 font-mono">
                            <span>
                              {showPasswords[item.id] ? (item.password || '••••••') : '••••••••'}
                            </span>
                            <button
                              onClick={() => togglePasswordVisibility(item.id)}
                              className="p-1 rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                            >
                              {showPasswords[item.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="space-y-0.5 text-[11px]">
                            {item.nip && <span className="block text-gray-500 dark:text-gray-400">NIP. <span className="font-mono">{item.nip}</span></span>}
                            {item.nis && <span className="block text-gray-500 dark:text-gray-400">NIS. <span className="font-mono">{item.nis}</span></span>}
                            {item.studentNis && <span className="block text-gray-500 dark:text-gray-400">NIS Anak: <span className="font-mono">{item.studentNis}</span></span>}
                            {item.phone && <span className="block text-gray-500 dark:text-gray-400">Telp. <span className="font-mono">{item.phone}</span></span>}
                            {item.birthDate && <span className="block text-gray-500 dark:text-gray-400">Tgl Lahir: {item.birthDate}</span>}
                            {item.birthPlace && <span className="block text-gray-500 dark:text-gray-400">Tpt Lahir: {item.birthPlace}</span>}
                            {item.address && <span className="block text-gray-500 dark:text-gray-400 truncate max-w-[180px]">Alamat: {item.address}</span>}
                            {!item.nip && !item.nis && !item.studentNis && !item.phone && !item.birthDate && !item.birthPlace && !item.address && <span className="text-gray-400 italic">Tidak ada rincian</span>}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-center gap-2">
                            {accountRoleTab === 'siswa' && item.isVerified === false && (
                              <button
                                onClick={() => handleApproveStudent(item)}
                                className="px-2 py-1 bg-[#71dd37] hover:bg-[#64c430] text-white rounded-lg font-bold text-[10px] transition-colors"
                              >
                                Setujui
                              </button>
                            )}
                            {accountRoleTab === 'siswa' && item.isVerified === false && (
                              <button
                                onClick={() => handleRejectStudent(item)}
                                className="px-2 py-1 bg-red-50 text-red-600 rounded-lg font-bold text-[10px] transition-colors"
                              >
                                Tolak
                              </button>
                            )}

                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 dark:bg-gray-800/40 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
                              title="Edit Akun"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => initiateDelete(item.id, item.name || item.fullName || item.parentName, accountRoleTab)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-500 hover:text-red-600 transition-colors cursor-pointer"
                              title="Hapus Akun"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBMENU CONTENT: 2. SYSTEM & SYNC CONFIG */}
      {activeSubMenu === 'system' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cloud Synchronization Panel */}
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-gray-50 dark:border-gray-800/40">
              <Database className="w-5 h-5 text-[#696cff]" />
              <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm">Integrasi Database Supabase</h3>
            </div>
            
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              Konfigurasikan integrasi database dual-storage. Data lokal pada browser akan disinkronisasikan secara aman dengan database cloud Postgres untuk ketahanan jangka panjang dan real-time.
            </p>

            <form onSubmit={handleSaveSupabase} className="space-y-4 pt-2">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Supabase URL</label>
                <input
                  type="text"
                  placeholder="https://your-project-id.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Supabase Anon Key API</label>
                <input
                  type="password"
                  placeholder="ey... (kunci anonim)"
                  value={supabaseAnonKey}
                  onChange={(e) => setSupabaseAnonKey(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-bold shadow-md shadow-[#696cff]/10 cursor-pointer"
                >
                  Simpan Konfigurasi Sinkronisasi
                </button>
              </div>
            </form>

            {/* Sync status widget */}
            <div className="p-3.5 bg-gray-50 dark:bg-[#151521] rounded-xl border border-gray-100 dark:border-gray-800 text-xs flex items-center justify-between mt-4">
              <div>
                <span className="block font-semibold text-gray-600 dark:text-gray-400">Status Koneksi Cloud:</span>
                <span className="block text-[11px] text-gray-400 font-mono">
                  {syncStatus === 'connected' ? '● Sinkronisasi Berjalan Aktif' : syncStatus === 'syncing' ? '● Sedang Menghubungkan...' : '● Lokal (Stand-Alone)'}
                </span>
              </div>
              <div className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${syncStatus === 'connected' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                {syncStatus}
              </div>
            </div>
            {syncError && <p className="text-[10px] text-red-500 font-mono leading-normal mt-1">{syncError}</p>}
          </div>

          {/* Maintenance / Disaster Recovery */}
          <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-gray-50 dark:border-gray-800/40">
              <ShieldAlert className="w-5 h-5 text-red-500" />
              <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm text-red-500">Pemeliharaan & Pemulihan Sistem</h3>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              Utilitas pemulihan darurat sistem. Diperlukan saat data lokal mengalami korupsi atau tidak selaras dengan file template asli. Harap gunakan tindakan di bawah secara bijaksana.
            </p>

            <div className="space-y-3 pt-2">
              <div className="p-4 rounded-xl border border-red-100 dark:border-red-950/20 bg-red-50/10 space-y-2">
                <span className="block font-bold text-red-500 text-xs">Kosongkan Semua Data Lokal (Reset Pabrik)</span>
                <span className="block text-[11px] text-gray-400 leading-normal">
                  Semua data registrasi siswa, absensi harian, nilai akademik, dan pengaturan kustom akan dihilangkan seluruhnya dari peramban Anda.
                </span>
                <button
                  onClick={handleResetAppDatabase}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-lg text-xs cursor-pointer"
                >
                  Lakukan Reset Database Lokal
                </button>
              </div>
            </div>
          </div>

          {/* Identity & Logo Customization Panel */}
          <div className="md:col-span-2 bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-6 shadow-xs space-y-6">
            <div className="flex items-center gap-2.5 pb-2 border-b border-gray-50 dark:border-gray-800/40">
              <SlidersHorizontal className="w-5 h-5 text-[#696cff]" />
              <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm">Kustomisasi Nama & Logo Aplikasi</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Form Nama Aplikasi */}
              <div className="md:col-span-1 space-y-4">
                <form onSubmit={handleSaveAppName} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">Nama Aplikasi Utama</label>
                    <input
                      type="text"
                      placeholder="Contoh: POUHE (Platform Optimalisasi Uji Hasil Evaluasi)"
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                    />
                    <p className="text-[10px] text-gray-400 leading-normal">
                      Nama aplikasi utama yang akan tampil di sidebar, halaman login, tab browser, serta rekap cetak.
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-bold shadow-md shadow-[#696cff]/10 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    Simpan Nama Aplikasi
                  </button>
                </form>
              </div>

              {/* Upload Logo & Watermark Aplikasi */}
              <div className="md:col-span-2 space-y-4">
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">
                  Logo Sekolah & Watermark PDF (SMA Negeri 1 Popayato)
                </label>
                
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
                  {/* Current Logo Preview */}
                  <div className="sm:col-span-1 flex flex-col items-center justify-center p-4 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-2xl h-36">
                    {appLogo ? (
                      <div className="relative group">
                        <img 
                          src={appLogo} 
                          alt="Logo Aplikasi" 
                          className="max-h-24 max-w-full object-contain rounded-xl"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-center">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#696cff] to-[#7f82ff] flex items-center justify-center text-white font-black text-2xl shadow-md shadow-[#696cff]/20">
                          {appName.split(' ')[0]?.charAt(0) || 'P'}
                        </div>
                        <span className="text-[9px] text-gray-400 mt-2 font-semibold">Logo Default</span>
                      </div>
                    )}
                  </div>

                  {/* Drag-and-Drop / Upload Area */}
                  <div className="sm:col-span-3 space-y-3">
                    <div className="relative border-2 border-dashed border-gray-200 dark:border-gray-800 hover:border-[#696cff] dark:hover:border-[#696cff] rounded-2xl p-6 transition-colors group flex flex-col items-center justify-center text-center cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <Upload className="w-8 h-8 text-gray-300 group-hover:text-[#696cff] mb-2 transition-colors animate-pulse" />
                      <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 block">
                        Pilih Gambar atau Seret ke Sini
                      </span>
                      <span className="text-[10px] text-gray-400 mt-1 block">
                        Mendukung PNG, JPG, JPEG, SVG (Maks. 2MB)
                      </span>
                    </div>

                    {appLogo && (
                      <button
                        type="button"
                        onClick={handleResetLogo}
                        className="py-1.5 px-3 bg-gray-50 hover:bg-gray-100 dark:bg-[#151521] dark:hover:bg-[#1c1c30] text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 w-fit cursor-pointer transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Kembalikan ke Default
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBMENU CONTENT: 3. SECURITY AUDIT LOGS */}
      {activeSubMenu === 'logs' && (
        <div className="bg-white dark:bg-[#1e1e2d] border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 border-b border-gray-50 dark:border-gray-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm">Buku Catatan Keamanan (Audit Trail)</h3>
              <p className="text-[11px] text-gray-400 mt-0.5">Semua tindakan otentikasi login, manipulasi data guru/siswa, dan penulisan jurnal terekam otomatis di bawah.</p>
            </div>
            <button
              onClick={() => {
                dbInstance.addLog('profile', 'Log dibersihkan oleh Administrator.');
                dbInstance.logs = [];
                localStorage.setItem('guruku_logs', '[]');
                reloadData();
                triggerAlert('success', 'Buku audit berhasil dibersihkan.');
              }}
              className="px-3.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-800/80 text-gray-600 dark:text-gray-300 font-semibold text-xs cursor-pointer"
            >
              Bersihkan Log
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-50 dark:border-gray-800/40 text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-50/50 dark:bg-[#191926]/40">
                  <th className="py-4 px-6">Waktu Kejadian</th>
                  <th className="py-4 px-6">Kategori</th>
                  <th className="py-4 px-6">Pesan Aktivitas Log</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40 font-mono text-[11px] text-gray-500">
                {[...logsList].reverse().slice(0, 100).map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/20 dark:hover:bg-[#191926]/20">
                    <td className="py-3 px-6 whitespace-nowrap text-gray-400 font-semibold">
                      {new Date(log.timestamp).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-6">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        log.category === 'auth' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400' :
                        log.category === 'system' ? 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400' :
                        'bg-purple-50 text-purple-600 dark:bg-purple-950/20 dark:text-purple-400'
                      }`}>
                        {log.category}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-gray-600 dark:text-gray-300 font-sans font-medium">
                      {log.message}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ADD ACCOUNT */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 z-10 text-left overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-50 dark:border-gray-800/40 mb-4">
                <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm flex items-center gap-1.5 uppercase tracking-wider">
                  <UserPlus className="w-4.5 h-4.5 text-[#696cff]" />
                  Tambah Akun {accountRoleTab === 'admin' ? 'Guru' : accountRoleTab}
                </h3>
                <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddSubmit} className="space-y-4">
                {/* Conditionals fields based on role selected */}
                {accountRoleTab !== 'perwalian' && accountRoleTab !== 'siswa' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Contoh: Haris Saleh, M.Pd"
                      className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                    />
                  </div>
                )}

                {(accountRoleTab === 'kepsek' || accountRoleTab === 'guru') && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">NIP / NUPTK</label>
                    <input
                      type="text"
                      required
                      value={formNip}
                      onChange={(e) => setFormNip(e.target.value)}
                      placeholder="Masukkan NIP resmi"
                      className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                    />
                  </div>
                )}

                {accountRoleTab === 'perwalian' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap Orang Tua / Wali</label>
                      <input
                        type="text"
                        required
                        value={formParentName}
                        onChange={(e) => setFormParentName(e.target.value)}
                        placeholder="Contoh: Hendra Pratama"
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nama Siswa (Anak Didik)</label>
                      <input
                        type="text"
                        required
                        value={formStudentName}
                        onChange={(e) => setFormStudentName(e.target.value)}
                        placeholder="Contoh: Aditya Pratama"
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">NIS Siswa (Anak Didik)</label>
                      <input
                        type="text"
                        required
                        value={formStudentNis}
                        onChange={(e) => setFormStudentNis(e.target.value)}
                        placeholder="Contoh: 10201"
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                      />
                    </div>
                  </>
                )}

                {accountRoleTab === 'siswa' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap Siswa</label>
                      <input
                        type="text"
                        required
                        value={formStudentName}
                        onChange={(e) => setFormStudentName(e.target.value)}
                        placeholder="Contoh: Aditya Pratama"
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nomor Induk Siswa (NIS)</label>
                      <input
                        type="text"
                        required
                        value={formStudentNis}
                        onChange={(e) => setFormStudentNis(e.target.value)}
                        placeholder="Contoh: 10201"
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Kelas Pembelajaran</label>
                      <select
                        value={formClassId}
                        onChange={(e) => setFormClassId(e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100"
                      >
                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Alamat Email / Username</label>
                  <input
                    type="text"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="Contoh: user@sekolah.sch.id atau ronalhasan644@gmail.com"
                    className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Sandi Akses (Password)</label>
                  <input
                    type="text"
                    required
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                {accountRoleTab !== 'admin' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nomor Telepon / WhatsApp</label>
                    <input
                      type="text"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                    />
                  </div>
                )}

                <div className="flex gap-2.5 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-bold shadow-md shadow-[#696cff]/10 cursor-pointer"
                  >
                    Tambah Akun
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: EDIT ACCOUNT */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsEditModalOpen(false);
                setEditingId(null);
              }}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 z-10 text-left overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-50 dark:border-gray-800/40 mb-4">
                <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm flex items-center gap-1.5 uppercase tracking-wider">
                  <Edit2 className="w-4.5 h-4.5 text-[#696cff]" />
                  Edit Kredensial {accountRoleTab === 'admin' ? 'Guru' : accountRoleTab}
                </h3>
                <button onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingId(null);
                }} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-4">
                {accountRoleTab !== 'perwalian' && accountRoleTab !== 'siswa' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                    />
                  </div>
                )}

                {(accountRoleTab === 'kepsek' || accountRoleTab === 'guru') && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">NIP / NUPTK</label>
                    <input
                      type="text"
                      required
                      value={formNip}
                      onChange={(e) => setFormNip(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                    />
                  </div>
                )}

                {accountRoleTab === 'perwalian' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap Orang Tua</label>
                      <input
                        type="text"
                        required
                        value={formParentName}
                        onChange={(e) => setFormParentName(e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nama Siswa (Anak Didik)</label>
                      <input
                        type="text"
                        required
                        value={formStudentName}
                        onChange={(e) => setFormStudentName(e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">NIS Siswa (Anak Didik)</label>
                      <input
                        type="text"
                        required
                        value={formStudentNis}
                        onChange={(e) => setFormStudentNis(e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                      />
                    </div>
                  </>
                )}

                {accountRoleTab === 'siswa' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nama Lengkap Siswa</label>
                      <input
                        type="text"
                        required
                        value={formStudentName}
                        onChange={(e) => setFormStudentName(e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nomor Induk Siswa (NIS)</label>
                      <input
                        type="text"
                        required
                        value={formStudentNis}
                        onChange={(e) => setFormStudentNis(e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Kelas</label>
                      <select
                        value={formClassId}
                        onChange={(e) => setFormClassId(e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100"
                      >
                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Email / Username Login</label>
                  <input
                    type="text"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Password Baru</label>
                  <input
                    type="text"
                    required
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                  />
                </div>

                {accountRoleTab !== 'admin' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nomor Telepon</label>
                    <input
                      type="text"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#f8f9fa] dark:bg-[#151521] border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#696cff] dark:text-gray-100 transition-colors font-mono"
                    />
                  </div>
                )}

                <div className="flex gap-2.5 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditModalOpen(false);
                      setEditingId(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-[#696cff] hover:bg-[#5b5ef0] text-white rounded-xl text-xs font-bold shadow-md shadow-[#696cff]/10 cursor-pointer"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRM DELETE MODAL */}
      <AnimatePresence>
        {showDeleteModal && deleteTarget && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#1e1e2d] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xl p-6 z-10 text-left"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/40 flex items-center justify-center text-red-500">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">
                    Konfirmasi Hapus Akun
                  </h3>
                  <p className="text-[10px] text-gray-400">
                    Kategori: {deleteTarget.type === 'admin' ? 'GURU' : deleteTarget.type.toUpperCase()}
                  </p>
                </div>
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-4">
                Apakah Anda yakin ingin menghapus akun milik <span className="font-bold text-gray-700 dark:text-gray-200">"{deleteTarget.name}"</span> secara permanen dari database? Tindakan ini tidak bisa dibatalkan.
              </p>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2 rounded-xl border border-gray-200 dark:border-gray-800 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={executeDelete}
                  className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Ya, Hapus Akun
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
