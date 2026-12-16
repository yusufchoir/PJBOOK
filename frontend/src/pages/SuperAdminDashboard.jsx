import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Home, CheckSquare, Calendar, Grid, BarChart2, Settings, Users, UserCog
} from 'lucide-react';
import SuperAdminLogin from './superadmin/SuperAdminLogin';
import SuperAdminSidebar from './superadmin/SuperAdminSidebar';
import SuperAdminTopbar from './superadmin/SuperAdminTopbar';
import DashboardOverviewTab from './superadmin/DashboardOverviewTab';
import WalkInBookingTab from './superadmin/WalkInBookingTab';
import ScheduleTab from './superadmin/ScheduleTab';
import FacilitiesTab from './superadmin/FacilitiesTab';
import MembersTab from './superadmin/MembersTab';
import UsersTab from './superadmin/UsersTab';
import ReportsTab from './superadmin/ReportsTab';
import SettingsTab from './superadmin/SettingsTab';
import SuperAdminModals from './superadmin/SuperAdminModals';

export default function SuperAdminDashboard() {
  const { user, isSuperAdmin, logout } = useAuth();

  // Sidebar Menu: 'dashboard' | 'booking-baru' | 'jadwal-saya' | 'fasilitas' | 'member' | 'laporan' | 'pengaturan'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState([]);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [dbStatus, setDbStatus] = useState(null);

  // Data States
  const [stats, setStats] = useState(null);
  const [courts, setCourts] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [scheduleDate, setScheduleDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [scheduleCalOpen, setScheduleCalOpen] = useState(false);
  const [schedCalMonth, setSchedCalMonth] = useState(() => new Date().getMonth());
  const [schedCalYear, setSchedCalYear] = useState(() => new Date().getFullYear());
  const [dateBookings, setDateBookings] = useState([]);
  const [scheduleFilterMode, setScheduleFilterMode] = useState('ALL');
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState('');
  const [iotLogs, setIotLogs] = useState([]);
  const [iotDevices, setIotDevices] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);

  // Reports State
  const [reportPeriod] = useState('weekly');
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportFilterOpen, setReportFilterOpen] = useState(false);
  const [reportFilterDay, setReportFilterDay] = useState('ALL');
  const [reportFilterMonth, setReportFilterMonth] = useState('ALL');
  const [reportFilterYear, setReportFilterYear] = useState(String(new Date().getFullYear()));
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [calViewMonth, setCalViewMonth] = useState(() => new Date().getMonth());
  const [calViewYear, setCalViewYear] = useState(() => new Date().getFullYear());

  // Court Modal State
  const [courtModalOpen, setCourtModalOpen] = useState(false);
  const [editingCourt, setEditingCourt] = useState(null);
  const [uploadingCourtImages, setUploadingCourtImages] = useState(false);
  const [courtForm, setCourtForm] = useState({
    code: 'PADL-01',
    name: 'Lapangan Padel (Panoramic Glass Court)',
    category: 'Padel',
    hourly_rate: 150000,
    open_time: '06:00:00',
    close_time: '23:00:00',
    description: '',
    image_url: '',
    images: [],
    status: 'ACTIVE'
  });

  // Staff Modal State
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'ADMIN',
    phone: ''
  });

  // Booking Baru (Walk-in POS) State
  const [walkInForm, setWalkInForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    court_id: '',
    booking_date: new Date().toISOString().split('T')[0],
    start_time: `${String(Math.min(21, Math.max(8, new Date().getHours()))).padStart(2, '0')}:00`,
    duration_hours: 2
  });
  const [walkInSuccessTicket, setWalkInSuccessTicket] = useState(null);

  // Memberships State
  const [members, setMembers] = useState([]);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [memberQrisModal, setMemberQrisModal] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [memberForm, setMemberForm] = useState({
    name: '',
    phone: '',
    email: '',
    package_name: 'Meeting Room Reguler',
    monthly_price: 850000,
    court_id: 1,
    pin_code: '',
    start_date: new Date().toISOString().split('T')[0],
    notes: 'Langganan bulanan harga flat tetap'
  });

  const loadAllData = async () => {
    if (!isSuperAdmin) return;
    try {
      const [courtsRes, bookAllRes, bookDateRes, statsRes, usersRes, logsRes, devicesRes, membersRes, statusRes] = await Promise.all([
        api.getCourts(),
        api.getBookings(),
        api.getBookings({ date: scheduleDate }),
        api.getDashboardStats(),
        api.getUsers(),
        api.getIoTLogs(25),
        api.getIoTDevices().catch(() => null),
        api.getMembers(),
        api.getStatus().catch(() => null)
      ]);

      if (statusRes?.database) setDbStatus(statusRes.database);
      if (courtsRes?.success && Array.isArray(courtsRes.data)) {
        setCourts(courtsRes.data);
        if (courtsRes.data.length > 0 && !walkInForm.court_id) {
          setWalkInForm(prev => ({ ...prev, court_id: courtsRes.data[0].id }));
        }
      }
      if (bookAllRes?.success && Array.isArray(bookAllRes.data)) setAllBookings(bookAllRes.data);
      if (bookDateRes?.success && Array.isArray(bookDateRes.data)) setDateBookings(bookDateRes.data);
      if (statsRes?.success && statsRes.data) setStats(statsRes.data);
      if (usersRes?.success && Array.isArray(usersRes.data)) setStaffUsers(usersRes.data);
      if (logsRes?.success && Array.isArray(logsRes.data)) setIotLogs(logsRes.data);
      if (devicesRes?.success && Array.isArray(devicesRes.data)) setIotDevices(devicesRes.data);
      if (membersRes?.success && Array.isArray(membersRes.data)) setMembers(membersRes.data);
    } catch (err) {
      console.error('[SuperAdmin Dashboard Load Error]', err);
    }
  };

  useEffect(() => {
    if (!isSuperAdmin) return;
    loadAllData();
    const timer = setInterval(() => {
      loadAllData();
    }, 4000);
    return () => clearInterval(timer);
  }, [scheduleDate, isSuperAdmin, activeTab]);

  useEffect(() => {
    if (activeTab === 'laporan' && isSuperAdmin) {
      setLoadingReport(true);
      api.exportReport(reportPeriod, 'json')
        .then(rep => {
          if (rep.success) setReportData(rep.report);
        })
        .finally(() => setLoadingReport(false));
    }
  }, [activeTab, reportPeriod, isSuperAdmin]);

  if (!isSuperAdmin) {
    return <SuperAdminLogin />;
  }

  // Date & Schedule Helpers
  const shiftScheduleDate = (days) => {
    const d = new Date(`${scheduleDate}T12:00:00`);
    d.setDate(d.getDate() + days);
    setScheduleDate(d.toISOString().split('T')[0]);
  };

  const formattedDateLabel = new Date(`${scheduleDate}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // 24 jam penuh (00:00 - 23:00) agar 100% sinkron dengan Portal Customer
  const timelineHours = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);

  const getBookingAtHour = (courtId, hourStr) => {
    const h = parseInt(String(hourStr || '0').split(':')[0], 10);
    const list = Array.isArray(dateBookings) ? dateBookings : [];
    return list.find(b => {
      if (!b || Number(b.court_id) !== Number(courtId)) return false;
      if (b.status === 'CANCELLED' || b.status === 'EXPIRED') return false;
      const startH = parseInt(String(b.start_time || '0').split(':')[0], 10);
      const rawEndH = parseInt(String(b.end_time || '0').split(':')[0], 10);
      const endH = rawEndH === 0 ? 24 : rawEndH;
      if (endH > startH) {
        return h >= startH && h < endH;
      }
      return h >= startH || h < rawEndH;
    });
  };

  const isBookingStartHour = (booking, hourStr) => {
    if (!booking) return false;
    const h = parseInt(String(hourStr || '0').split(':')[0], 10);
    const startH = parseInt(String(booking.start_time || '0').split(':')[0], 10);
    return h === startH;
  };

  // Action Handlers
  const handleWalkInSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.createWalkInBooking(walkInForm);
      if (res.success) {
        const detail = await api.getBookingById(res.data.booking.id);
        if (detail.success) {
          setWalkInSuccessTicket(detail.data);
          loadAllData();
        }
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert('Gagal memproses booking.');
    }
  };

  const handleCourtImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingCourtImages(true);
    try {
      const readAsDataUrl = (file) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve({ name: file.name, dataUrl: reader.result });
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

      const encoded = await Promise.all(files.map(readAsDataUrl));
      const res = await api.uploadCourtImages(encoded);
      if (res?.success && Array.isArray(res.urls)) {
        setCourtForm(prev => {
          const nextImages = [...(Array.isArray(prev.images) ? prev.images : []), ...res.urls];
          return {
            ...prev,
            images: nextImages,
            image_url: nextImages[0] || prev.image_url || ''
          };
        });
      } else {
        alert(res?.message || 'Gagal mengupload gambar lapangan.');
      }
    } catch (err) {
      alert('Gagal memproses upload gambar.');
    } finally {
      setUploadingCourtImages(false);
      e.target.value = '';
    }
  };

  const handleSaveCourt = async (e) => {
    e.preventDefault();
    try {
      const imagesArr = Array.isArray(courtForm.images) ? courtForm.images.filter(Boolean) : [];
      const payload = {
        ...courtForm,
        hourly_rate: Number(courtForm.hourly_rate),
        iot_device_id: courtForm.iot_device_id || '',
        images: imagesArr,
        image_url: imagesArr[0] || courtForm.image_url || ''
      };
      const res = editingCourt
        ? await api.updateCourt(editingCourt.id, payload)
        : await api.createCourt(payload);
      if (!res?.success) {
        alert(res?.message || 'Gagal menyimpan fasilitas lapangan.');
        return;
      }
      setCourtModalOpen(false);
      setEditingCourt(null);
      loadAllData();
    } catch (err) {
      alert('Gagal menyimpan fasilitas lapangan.');
    }
  };

  const handleDeleteCourt = async (court) => {
    if (!window.confirm(`Hapus jenis lapangan "${court.name}" (${court.category})?`)) return;
    try {
      const res = await api.deleteCourt(court.id);
      if (res?.success) {
        loadAllData();
      } else {
        alert(res?.message || 'Gagal menghapus lapangan.');
      }
    } catch (err) {
      alert('Gagal menghapus lapangan.');
    }
  };

  const handleDeleteBooking = async (booking) => {
    if (!window.confirm(`Hapus jadwal booking ${booking.booking_code || booking.id} atas nama "${booking.customer_name}"?`)) return;
    try {
      const res = await api.deleteBooking(booking.id);
      if (res?.success) {
        if (walkInSuccessTicket?.id === booking.id) setWalkInSuccessTicket(null);
        loadAllData();
      } else {
        alert(res?.message || 'Gagal menghapus data jadwal.');
      }
    } catch (err) {
      alert('Gagal menghapus data jadwal.');
    }
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    try {
      let res;
      if (editingUser) {
        const payload = { name: userForm.name, email: userForm.email, role: userForm.role, phone: userForm.phone };
        if (userForm.password && userForm.password.trim()) payload.password = userForm.password.trim();
        res = await api.updateUser(editingUser.id, payload);
      } else {
        res = await api.createUser(userForm);
      }
      if (res.success) {
        setUserModalOpen(false);
        setEditingUser(null);
        setUserForm({ name: '', email: '', password: '', role: 'ADMIN', phone: '' });
        loadAllData();
      } else {
        alert(res.message || 'Gagal menyimpan data pengguna.');
      }
    } catch (err) {
      alert('Gagal menyimpan data pengguna.');
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Hapus akun pengguna "${u.name}" (${u.email})?`)) return;
    try {
      const res = await api.deleteUser(u.id);
      if (res?.success) loadAllData();
      else alert(res?.message || 'Gagal menghapus akun pengguna.');
    } catch (err) {
      alert('Gagal menghapus akun pengguna.');
    }
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    try {
      const res = editingMember
        ? await api.updateMember(editingMember.id, memberForm)
        : await api.createMember(memberForm);
      if (!res?.success) {
        alert(res?.message || 'Gagal menyimpan data member.');
        return;
      }
      setMemberModalOpen(false);
      setEditingMember(null);
      loadAllData();
      if (!editingMember && res.qrisPayment) {
        setMemberQrisModal({
          title: 'Pembayaran Pendaftaran Member Baru (QRIS)',
          member: res.data,
          qrisPayment: res.qrisPayment
        });
      }
    } catch (err) {
      alert('Gagal menyimpan data member.');
    }
  };

  const handleOpenMemberQris = async (member) => {
    try {
      const res = await api.getMemberQris(member.id, 1);
      if (res?.success && res.data?.qrisPayment) {
        setMemberQrisModal({
          title: 'Pembayaran Langganan Member (QRIS)',
          member: res.data.member,
          qrisPayment: res.data.qrisPayment
        });
      } else {
        alert(res?.message || 'Gagal membuat QRIS member.');
      }
    } catch (err) {
      alert('Gagal membuat QRIS member.');
    }
  };

  const handleRenewMember = async (id, name) => {
    if (!window.confirm(`Perpanjang langganan member ${name} selama 1 bulan berikutnya dengan pembayaran QRIS?`)) return;
    try {
      const res = await api.renewMember(id, 1);
      if (res.success) {
        loadAllData();
        if (res.qrisPayment) {
          setMemberQrisModal({
            title: 'Pembayaran Perpanjangan Member 1 Bulan (QRIS)',
            member: res.data,
            qrisPayment: res.qrisPayment
          });
        } else {
          alert(res.message);
        }
      }
    } catch (err) {
      alert('Gagal memperpanjang langganan member.');
    }
  };

  const handleDeleteMember = async (id, name) => {
    if (!window.confirm(`Hapus member ${name}? Hak akses PIN pada pintu otomatis juga akan dicabut.`)) return;
    try {
      await api.deleteMember(id);
      loadAllData();
    } catch (err) {
      alert('Gagal menghapus member.');
    }
  };

  // Metrics & Derived Data
  const safeBookings = Array.isArray(allBookings) ? allBookings : [];
  const safeCourts = Array.isArray(courts) ? courts : [];

  const displayedScheduleBookings = (scheduleFilterMode === 'ALL' ? safeBookings : (Array.isArray(dateBookings) ? dateBookings : [])).filter(b => {
    if (!b) return false;
    if (!scheduleSearchQuery.trim()) return true;
    const q = scheduleSearchQuery.toLowerCase();
    const cust = (b.customer_name || '').toLowerCase();
    const court = (b.court_name || '').toLowerCase();
    const code = String(b.id || b.booking_code || '').toLowerCase();
    const date = String(b.booking_date || '').toLowerCase();
    const source = String(b.booking_source || '').toLowerCase();
    return cust.includes(q) || court.includes(q) || code.includes(q) || date.includes(q) || source.includes(q);
  });

  const activeBookingsCount = safeBookings.filter(b => b && (b.status === 'CONFIRMED' || b.status === 'COMPLETED')).length;
  const totalRevenueAmount = stats?.totalRevenue !== undefined ? Number(stats.totalRevenue) : safeBookings.reduce((sum, b) => sum + Number(b?.total_price || 0), 0);
  const categoriesSummary = [...new Set(safeCourts.map(c => c?.category).filter(Boolean))].join(', ') || 'Padel';

  const fullMonthNames = [
    { value: '01', label: 'Januari' },
    { value: '02', label: 'Februari' },
    { value: '03', label: 'Maret' },
    { value: '04', label: 'April' },
    { value: '05', label: 'Mei' },
    { value: '06', label: 'Juni' },
    { value: '07', label: 'Juli' },
    { value: '08', label: 'Agustus' },
    { value: '09', label: 'September' },
    { value: '10', label: 'Oktober' },
    { value: '11', label: 'November' },
    { value: '12', label: 'Desember' }
  ];

  const baseCourtsForReport = safeCourts.length > 0
    ? safeCourts
    : (reportData?.courtBreakdown?.length > 0
        ? reportData.courtBreakdown.map(cb => ({
            id: cb.court_id,
            name: cb.court_name,
            category: cb.category
          }))
        : [
            { id: 1, code: 'PADL-01', name: 'Lapangan Padel (Panoramic Glass Court)', category: 'Padel' }
          ]);

  const filteredReportBookings = safeBookings.filter(b => {
    if (!b || !b.booking_date || b.status === 'CANCELLED' || b.status === 'EXPIRED') return false;
    const bDateStr = String(b.booking_date).slice(0, 10);
    if (reportStartDate || reportEndDate) {
      let from = reportStartDate || reportEndDate;
      let to = reportEndDate || reportStartDate;
      if (from && to && from > to) {
        [from, to] = [to, from];
      }
      if (from && bDateStr < from) return false;
      if (to && bDateStr > to) return false;
      return true;
    }
    const parts = bDateStr.split('-');
    if (parts.length < 3) return false;
    const bYear = parts[0];
    const bMonth = parts[1];
    const bDay = parts[2].slice(0, 2);
    if (reportFilterYear !== 'ALL' && bYear !== reportFilterYear) return false;
    if (reportFilterMonth !== 'ALL' && bMonth !== reportFilterMonth) return false;
    if (reportFilterDay !== 'ALL' && bDay !== reportFilterDay) return false;
    return true;
  });

  const filteredCourtBreakdown = baseCourtsForReport.map(c => {
    const cId = c.id || c.court_id;
    const matching = filteredReportBookings.filter(b => Number(b.court_id) === Number(cId));
    const bookings_count = matching.length;
    const total_hours = matching.reduce((sum, b) => {
      if (b.duration_hours) return sum + Number(b.duration_hours);
      const startH = parseInt(String(b.start_time || '0').split(':')[0], 10) || 0;
      const endH = parseInt(String(b.end_time || '0').split(':')[0], 10) || 0;
      return sum + Math.max(1, endH - startH);
    }, 0);
    const revenue = matching.reduce((sum, b) => sum + Number(b.total_price || 0), 0);
    return {
      court_id: cId,
      court_name: c.name || c.court_name,
      category: c.category || 'Lainnya',
      bookings_count,
      total_hours,
      revenue
    };
  });

  const totalFilteredHours = filteredCourtBreakdown.reduce((s, r) => s + r.total_hours, 0);
  const totalFilteredRevenue = filteredCourtBreakdown.reduce((s, r) => s + r.revenue, 0);

  const detailedReportRows = filteredReportBookings.map((b, idx) => {
    const matchedCourt = baseCourtsForReport.find(c => Number(c.id || c.court_id) === Number(b.court_id));
    const courtName = b.court_name || matchedCourt?.name || `Lapangan #${b.court_id}`;
    const categoryName =
      b.category ||
      matchedCourt?.category ||
      (courtName.toLowerCase().includes('padel')
        ? 'Padel'
        : courtName.toLowerCase().includes('futsal')
        ? 'Futsal'
        : courtName.toLowerCase().includes('badminton')
        ? 'Bulutangkis'
        : courtName.toLowerCase().includes('tenis')
        ? 'Tenis'
        : courtName.toLowerCase().includes('basket')
        ? 'Basket'
        : 'Padel');
    const startH = parseInt(String(b.start_time || '0').split(':')[0], 10) || 0;
    const endH = parseInt(String(b.end_time || '0').split(':')[0], 10) || 0;
    const hours = b.duration_hours ? Number(b.duration_hours) : Math.max(1, endH - startH);
    const revenue = Number(b.total_price || 0);

    return {
      id: b.id || `rep-${idx}`,
      booking_code: b.booking_code || '-',
      customer_name: b.customer_name || 'Pelanggan Walk-In',
      court_name: courtName,
      category: categoryName,
      booking_date: b.booking_date || '-',
      time_range: `${String(b.start_time || '').slice(0, 5)} - ${String(b.end_time || '').slice(0, 5)}`,
      total_hours: hours,
      revenue
    };
  });

  const courtBarColors = ['#0d9488', '#2563eb', '#0284c7', '#4f46e5', '#f59e0b'];
  const courtRevenueBars = filteredCourtBreakdown.map((cb, idx) => {
    const shortName = String(cb.court_name || '')
      .replace('Lapangan ', '')
      .split('(')[0]
      .trim()
      .replace('Badminton ', 'Badm ')
      .replace('Tenis Outdoor', 'Tenis')
      .replace('Basket Indoor', 'Basket');
    return {
      id: cb.court_id,
      name: String(cb.court_name || '').split('(')[0].trim(),
      category: cb.category,
      sessions: cb.bookings_count,
      hours: cb.total_hours,
      shortName,
      revenue: Number(cb.revenue || 0),
      color: courtBarColors[idx % courtBarColors.length]
    };
  });
  const maxCourtRevenue = Math.max(...courtRevenueBars.map(item => item.revenue), 300000);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const currentMonthIdx = new Date().getMonth();
  const activeChartYear = reportFilterYear !== 'ALL' ? String(reportFilterYear) : String(new Date().getFullYear());
  const monthlyRevenueBars = monthNames.map((mLabel, mIdx) => {
    const monthCode = String(mIdx + 1).padStart(2, '0');
    const monthBookings = safeBookings.filter(b => {
      if (!b || !b.booking_date || b.status === 'CANCELLED' || b.status === 'EXPIRED') return false;
      const parts = String(b.booking_date).split('-');
      if (parts.length < 3) return false;
      return parts[0] === activeChartYear && parts[1] === monthCode;
    });
    const liveMonthRev = monthBookings.reduce((sum, b) => sum + Number(b?.total_price || 0), 0);
    return {
      month: mLabel,
      monthCode,
      sessions: monthBookings.length,
      revenue: liveMonthRev,
      isCurrent: mIdx === currentMonthIdx
    };
  });
  const maxMonthlyRevenue = Math.max(...monthlyRevenueBars.map(m => m.revenue), 500000);
  const totalYearlyRevenue = monthlyRevenueBars.reduce((sum, m) => sum + m.revenue, 0);

  const notificationsList = [
    ...safeBookings.slice(0, 6).map(b => ({
      id: `booking-${b.id}`,
      type: b.status === 'PENDING' ? 'warning' : 'booking',
      title: b.status === 'PENDING'
        ? `Menunggu Pembayaran: ${b.booking_code || '#' + b.id}`
        : `Booking Terkonfirmasi: ${b.booking_code || '#' + b.id}`,
      desc: `${b.customer_name || 'Pelanggan'} • ${b.court_name || 'Lapangan'} (${String(b.start_time || '').slice(0, 5)}-${String(b.end_time || '').slice(0, 5)})`,
      time: b.booking_date || 'Hari ini',
      bookingObj: b,
      targetTab: 'jadwal-saya'
    })),
    ...(Array.isArray(iotLogs) ? iotLogs : []).slice(0, 4).map((log, idx) => {
      const isGranted = (log?.status || log?.access_status) === 'GRANTED';
      const timeStamp = log?.accessed_at || log?.created_at;
      return {
        id: `iot-${log?.id || idx}`,
        type: isGranted ? 'iot-success' : 'iot-denied',
        title: isGranted
          ? `Akses Pintu Dibuka (${log?.court_code || log?.device_id || 'Gate'})`
          : `Akses Pintu Ditolak (${log?.court_code || log?.device_id || 'Gate'})`,
        desc: `${log?.customer_name || log?.booking_code || 'Terminal Pintu'} • PIN/QR: ${log?.credential_used || '-'}`,
        time: timeStamp ? new Date(timeStamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Baru saja',
        iotObj: log,
        targetTab: 'pengaturan'
      };
    })
  ];

  const unreadCount = notificationsList.filter(n => !readNotifIds.includes(n.id)).length;

  const handleMarkAllRead = () => {
    setReadNotifIds(notificationsList.map(n => n.id));
  };

  const handleClickNotification = (notif) => {
    if (!readNotifIds.includes(notif.id)) {
      setReadNotifIds(prev => [...prev, notif.id]);
    }
    setNotifOpen(false);
    setSelectedNotif(notif);
  };

  const handleExportFilteredCsv = () => {
    const headers = ['Nama Customer', 'Tanggal', 'Jenis Lapangan', 'Kategori', 'Total Jam Sewa', 'Pendapatan (Rp)'];
    const rows = detailedReportRows.map(row => [
      `"${row.customer_name} (${row.booking_code})"`,
      `"${row.booking_date}"`,
      `"${row.court_name}"`,
      `"${row.category}"`,
      `${row.total_hours} Jam (${row.time_range})`,
      row.revenue
    ]);
    rows.push(['"TOTAL KESELURUHAN"', `"${detailedReportRows.length} Transaksi"`, '""', '""', `${totalFilteredHours} Jam`, totalFilteredRevenue]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const fileSuffix = (reportStartDate || reportEndDate)
      ? `${reportStartDate || 'awal'}_sd_${reportEndDate || 'akhir'}`
      : `${reportFilterDay}-${reportFilterMonth}-${reportFilterYear}`;
    link.setAttribute('download', `Laporan_Detail_Customer_PJBooking_${fileSuffix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const calDaysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
  const calFirstDayOfWeek = new Date(calViewYear, calViewMonth, 1).getDay();
  const calMonthStr = String(calViewMonth + 1).padStart(2, '0');
  const calMonthLabel = fullMonthNames[calViewMonth]?.label || 'Bulan';

  const formatShortIndoDate = (isoStr) => {
    if (!isoStr) return '';
    const parts = String(isoStr).slice(0, 10).split('-');
    if (parts.length < 3) return isoStr;
    const mObj = fullMonthNames.find(m => m.value === parts[1]);
    return `${parseInt(parts[2], 10)} ${mObj ? mObj.label.slice(0, 3) : parts[1]} ${parts[0]}`;
  };

  const getActiveFilterLabel = () => {
    if (reportStartDate || reportEndDate) {
      let from = reportStartDate;
      let to = reportEndDate;
      if (from && to && from > to) [from, to] = [to, from];
      if (from && to) {
        return from === to
          ? formatShortIndoDate(from)
          : `${formatShortIndoDate(from)} — ${formatShortIndoDate(to)}`;
      }
      if (from) return `Mulai ${formatShortIndoDate(from)}`;
      return `Hingga ${formatShortIndoDate(to)}`;
    }
    if (reportFilterDay === 'ALL' && reportFilterMonth === 'ALL' && reportFilterYear === 'ALL') {
      return 'Semua Periode';
    }
    const dayPart = reportFilterDay !== 'ALL' ? `${parseInt(reportFilterDay, 10)} ` : '';
    const monthObj = fullMonthNames.find(m => m.value === reportFilterMonth);
    const monthPart = monthObj ? `${monthObj.label} ` : (reportFilterDay !== 'ALL' ? 'Semua Bulan ' : '');
    const yearPart = reportFilterYear !== 'ALL' ? reportFilterYear : 'Semua Tahun';
    return `${dayPart}${monthPart}${yearPart}`.trim();
  };

  const handlePrevCalMonth = () => {
    if (calViewMonth === 0) {
      setCalViewMonth(11);
      setCalViewYear(y => y - 1);
    } else {
      setCalViewMonth(m => m - 1);
    }
  };

  const handleNextCalMonth = () => {
    if (calViewMonth === 11) {
      setCalViewMonth(0);
      setCalViewYear(y => y + 1);
    } else {
      setCalViewMonth(m => m + 1);
    }
  };

  const schedDaysInMonth = new Date(schedCalYear, schedCalMonth + 1, 0).getDate();
  const schedFirstDayOfWeek = new Date(schedCalYear, schedCalMonth, 1).getDay();
  const schedMonthStr = String(schedCalMonth + 1).padStart(2, '0');

  const handlePrevSchedMonth = () => {
    if (schedCalMonth === 0) {
      setSchedCalMonth(11);
      setSchedCalYear(y => y - 1);
    } else {
      setSchedCalMonth(m => m - 1);
    }
  };

  const handleNextSchedMonth = () => {
    if (schedCalMonth === 11) {
      setSchedCalMonth(0);
      setSchedCalYear(y => y + 1);
    } else {
      setSchedCalMonth(m => m + 1);
    }
  };

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'booking-baru', label: 'Booking Baru', icon: CheckSquare },
    { id: 'jadwal-saya', label: 'Jadwal Saya', icon: Calendar },
    { id: 'fasilitas', label: 'Fasilitas', icon: Grid },
    { id: 'member', label: 'Member Bulanan', icon: Users },
    { id: 'pengguna', label: 'Manajemen Pengguna', icon: UserCog },
    { id: 'laporan', label: 'Laporan', icon: BarChart2 },
    { id: 'pengaturan', label: 'Pengaturan', icon: Settings }
  ];

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 50%, #f0fdfa 100%)',
      color: '#1e293b',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      <SuperAdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarItems={sidebarItems}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative' }}>
        <SuperAdminTopbar
          user={user}
          logout={logout}
          dbStatus={dbStatus}
          notifOpen={notifOpen}
          setNotifOpen={setNotifOpen}
          profileMenuOpen={profileMenuOpen}
          setProfileMenuOpen={setProfileMenuOpen}
          unreadCount={unreadCount}
          notificationsList={notificationsList}
          readNotifIds={readNotifIds}
          handleMarkAllRead={handleMarkAllRead}
          handleClickNotification={handleClickNotification}
          loadAllData={loadAllData}
          setActiveTab={setActiveTab}
        />

        <div style={{
          padding: '1.5rem 2rem 2.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.35rem',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          {activeTab === 'dashboard' && (
            <DashboardOverviewTab
              activeBookingsCount={activeBookingsCount}
              totalRevenueAmount={totalRevenueAmount}
              categoriesSummary={categoriesSummary}
              courts={courts}
              allBookings={allBookings}
              formattedDateLabel={formattedDateLabel}
              timelineHours={timelineHours}
              getBookingAtHour={getBookingAtHour}
              isBookingStartHour={isBookingStartHour}
              scheduleDate={scheduleDate}
              setScheduleDate={setScheduleDate}
              shiftScheduleDate={shiftScheduleDate}
              scheduleCalOpen={scheduleCalOpen}
              setScheduleCalOpen={setScheduleCalOpen}
              schedCalMonth={schedCalMonth}
              schedCalYear={schedCalYear}
              setSchedCalMonth={setSchedCalMonth}
              setSchedCalYear={setSchedCalYear}
              schedDaysInMonth={schedDaysInMonth}
              schedFirstDayOfWeek={schedFirstDayOfWeek}
              schedMonthStr={schedMonthStr}
              handlePrevSchedMonth={handlePrevSchedMonth}
              handleNextSchedMonth={handleNextSchedMonth}
              fullMonthNames={fullMonthNames}
              courtRevenueBars={courtRevenueBars}
              maxCourtRevenue={maxCourtRevenue}
              monthlyRevenueBars={monthlyRevenueBars}
              maxMonthlyRevenue={maxMonthlyRevenue}
              totalYearlyRevenue={totalYearlyRevenue}
              activeChartYear={activeChartYear}
              setActiveTab={setActiveTab}
              setWalkInForm={setWalkInForm}
              setWalkInSuccessTicket={setWalkInSuccessTicket}
              setReportFilterDay={setReportFilterDay}
              setReportFilterMonth={setReportFilterMonth}
              setReportFilterYear={setReportFilterYear}
            />
          )}

          {activeTab === 'booking-baru' && (
            <WalkInBookingTab
              courts={courts}
              walkInForm={walkInForm}
              setWalkInForm={setWalkInForm}
              walkInSuccessTicket={walkInSuccessTicket}
              handleWalkInSubmit={handleWalkInSubmit}
            />
          )}

          {activeTab === 'jadwal-saya' && (
            <ScheduleTab
              safeBookings={safeBookings}
              dateBookings={dateBookings}
              displayedScheduleBookings={displayedScheduleBookings}
              scheduleDate={scheduleDate}
              setScheduleDate={setScheduleDate}
              scheduleFilterMode={scheduleFilterMode}
              setScheduleFilterMode={setScheduleFilterMode}
              scheduleSearchQuery={scheduleSearchQuery}
              setScheduleSearchQuery={setScheduleSearchQuery}
              shiftScheduleDate={shiftScheduleDate}
              loadAllData={loadAllData}
              setWalkInSuccessTicket={setWalkInSuccessTicket}
              setActiveTab={setActiveTab}
              handleDeleteBooking={handleDeleteBooking}
            />
          )}

          {activeTab === 'fasilitas' && (
            <FacilitiesTab
              courts={courts}
              iotDevices={iotDevices}
              setEditingCourt={setEditingCourt}
              setCourtForm={setCourtForm}
              setCourtModalOpen={setCourtModalOpen}
              handleDeleteCourt={handleDeleteCourt}
            />
          )}

          {activeTab === 'member' && (
            <MembersTab
              members={members}
              memberSearchQuery={memberSearchQuery}
              setMemberSearchQuery={setMemberSearchQuery}
              setEditingMember={setEditingMember}
              setMemberForm={setMemberForm}
              setMemberModalOpen={setMemberModalOpen}
              handleRenewMember={handleRenewMember}
              handleDeleteMember={handleDeleteMember}
              handleOpenMemberQris={handleOpenMemberQris}
            />
          )}

          {activeTab === 'pengguna' && (
            <UsersTab
              user={user}
              staffUsers={staffUsers}
              setUserModalOpen={setUserModalOpen}
              setEditingUser={setEditingUser}
              setUserForm={setUserForm}
              handleDeleteUser={handleDeleteUser}
            />
          )}

          {activeTab === 'laporan' && (
            <ReportsTab
              allBookings={allBookings}
              loadingReport={loadingReport}
              reportFilterOpen={reportFilterOpen}
              setReportFilterOpen={setReportFilterOpen}
              reportFilterDay={reportFilterDay}
              setReportFilterDay={setReportFilterDay}
              reportFilterMonth={reportFilterMonth}
              setReportFilterMonth={setReportFilterMonth}
              reportFilterYear={reportFilterYear}
              setReportFilterYear={setReportFilterYear}
              reportStartDate={reportStartDate}
              setReportStartDate={setReportStartDate}
              reportEndDate={reportEndDate}
              setReportEndDate={setReportEndDate}
              calViewMonth={calViewMonth}
              setCalViewMonth={setCalViewMonth}
              calViewYear={calViewYear}
              setCalViewYear={setCalViewYear}
              calDaysInMonth={calDaysInMonth}
              calFirstDayOfWeek={calFirstDayOfWeek}
              calMonthLabel={calMonthLabel}
              calMonthStr={calMonthStr}
              fullMonthNames={fullMonthNames}
              getActiveFilterLabel={getActiveFilterLabel}
              handlePrevCalMonth={handlePrevCalMonth}
              handleNextCalMonth={handleNextCalMonth}
              handleExportFilteredCsv={handleExportFilteredCsv}
              detailedReportRows={detailedReportRows}
              totalFilteredHours={totalFilteredHours}
              totalFilteredRevenue={totalFilteredRevenue}
            />
          )}

          {activeTab === 'pengaturan' && (
            <SettingsTab
              user={user}
              staffUsers={staffUsers}
              iotLogs={iotLogs}
              setUserModalOpen={setUserModalOpen}
              setEditingUser={setEditingUser}
              setUserForm={setUserForm}
              handleDeleteUser={handleDeleteUser}
            />
          )}
        </div>
      </div>

      <SuperAdminModals
        courtModalOpen={courtModalOpen}
        setCourtModalOpen={setCourtModalOpen}
        editingCourt={editingCourt}
        courtForm={courtForm}
        setCourtForm={setCourtForm}
        uploadingCourtImages={uploadingCourtImages}
        handleCourtImageUpload={handleCourtImageUpload}
        handleSaveCourt={handleSaveCourt}
        userModalOpen={userModalOpen}
        setUserModalOpen={setUserModalOpen}
        editingUser={editingUser}
        setEditingUser={setEditingUser}
        userForm={userForm}
        setUserForm={setUserForm}
        handleSaveUser={handleSaveUser}
        memberModalOpen={memberModalOpen}
        setMemberModalOpen={setMemberModalOpen}
        memberQrisModal={memberQrisModal}
        setMemberQrisModal={setMemberQrisModal}
        editingMember={editingMember}
        memberForm={memberForm}
        setMemberForm={setMemberForm}
        courts={courts}
        iotDevices={iotDevices}
        handleSaveMember={handleSaveMember}
        selectedNotif={selectedNotif}
        setSelectedNotif={setSelectedNotif}
        setActiveTab={setActiveTab}
      />
    </div>
  );
}
