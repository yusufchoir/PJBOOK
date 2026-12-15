import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, X, UserCheck, Calendar, CreditCard, QrCode, DoorOpen, Bell } from 'lucide-react';

const STEPS = [
  {
    num: 1,
    icon: UserCheck,
    title: 'Daftar atau Login Akun Pelanggan',
    desc: 'Masuk menggunakan email dan password Anda. Jika belum memiliki akun, klik tab Registrasi lalu isi nama lengkap, email, nomor WhatsApp aktif, dan password.'
  },
  {
    num: 2,
    icon: Calendar,
    title: 'Pilih Ruangan, Tanggal, Jam & Durasi',
    desc: 'Pilih ruangan yang diinginkan di sisi kiri, lalu tentukan Tanggal Booking, Durasi (1 s/d 8 jam atau 1 Hari / 24 jam), dan Jam Mulai yang tersedia (slot merah berarti sudah dibooking).'
  },
  {
    num: 3,
    icon: CreditCard,
    title: 'Lakukan Pembayaran',
    desc: 'Periksa total biaya lalu klik tombol pesan. Selesaikan pembayaran melalui QRIS atau halaman pembayaran (Xendit / Duitku). Status pembayaran akan terdeteksi otomatis dalam beberapa detik.'
  },
  {
    num: 4,
    icon: QrCode,
    title: 'Dapatkan E-Tiket (QR Code & PIN 6 Digit)',
    desc: 'Setelah pembayaran lunas, layar otomatis menampilkan E-Tiket berisi QR Code dan PIN 6 Digit. Anda juga dapat membuka kembali tiket kapan saja di bagian "History Transaksi Saya".'
  },
  {
    num: 5,
    icon: DoorOpen,
    title: 'Buka Pintu Ruangan Secara Otomatis',
    desc: 'Tunjukkan QR Code ke scanner atau ketik PIN 6 Digit pada keypad pintu ruangan. Akses pintu aktif mulai 15 menit sebelum jam mulai hingga 10 menit setelah jam selesai.'
  },
  {
    num: 6,
    icon: Bell,
    title: 'Pengingat Otomatis Sebelum Sesi Berakhir',
    desc: 'Pastikan alamat email terisi saat reservasi. Sistem akan mengirim email pengingat otomatis ketika sisa waktu sewa Anda tinggal 15 menit.'
  }
];

export default function ManualBookModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '1rem'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '18px',
          maxWidth: '640px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 24px 56px rgba(15, 23, 42, 0.32)',
          color: '#0f172a',
          border: '1px solid #e2e8f0'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          position: 'sticky',
          top: 0,
          background: '#ffffff',
          zIndex: 2
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: '#eff6ff',
              color: '#0f2942',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <BookOpen size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                Manual Book — Cara Order Ruangan
              </h3>
              <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.1rem' }}>
                Panduan singkat pemesanan ruangan, pembayaran, dan akses pintu otomatis
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Steps Body */}
        <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                style={{
                  display: 'flex',
                  gap: '0.85rem',
                  alignItems: 'flex-start',
                  padding: '0.9rem 1rem',
                  borderRadius: '12px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0'
                }}
              >
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  background: '#0f2942',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {step.num}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    color: '#0f172a'
                  }}>
                    <Icon size={15} color="#0f766e" />
                    <span>{step.title}</span>
                  </div>
                  <p style={{ margin: '0.28rem 0 0', fontSize: '0.8rem', color: '#475569', lineHeight: 1.5 }}>
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}

          <div style={{
            padding: '0.75rem 0.95rem',
            borderRadius: '10px',
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: '0.78rem',
            lineHeight: 1.5
          }}>
            <strong>Tips:</strong> Jika mengalami kendala saat pembayaran atau membuka pintu ruangan, silakan hubungi petugas resepsionis di lokasi dengan menyebutkan <strong>Kode Booking</strong> Anda.
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '1rem 1.5rem',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'flex-end',
          background: '#f8fafc',
          borderBottomLeftRadius: '18px',
          borderBottomRightRadius: '18px'
        }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.58rem 1.25rem',
              borderRadius: '10px',
              border: 'none',
              background: '#0f2942',
              color: '#ffffff',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Mengerti, Tutup Panduan
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
