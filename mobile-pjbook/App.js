import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator
} from 'react-native';

// Ganti IP ini dengan IP LAN Server Backend PatraBooking saat dijalankan di HP fisik
const API_BASE = 'http://192.168.1.10:5050/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'book' | 'tickets'
  const [courts, setCourts] = useState([]);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [customerName, setCustomerName] = useState('Tomi Saputra');
  const [customerPhone, setCustomerPhone] = useState('081299887766');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('10:00');
  const [durationHours, setDurationHours] = useState(2);
  const [myTickets, setMyTickets] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      const res = await fetch(`${API_BASE}/courts`);
      const data = await res.json();
      if (data.success) {
        setCourts(data.data);
        if (!selectedCourt && data.data.length > 0) setSelectedCourt(data.data[0]);
      }

      const bookRes = await fetch(`${API_BASE}/bookings`);
      const bookData = await bookRes.json();
      if (bookData.success) {
        const list = [];
        for (const b of bookData.data.slice(0, 10)) {
          const detRes = await fetch(`${API_BASE}/bookings/${b.id}`);
          const det = await detRes.json();
          if (det.success && det.data.ticket) list.push(det.data);
        }
        setMyTickets(list);
      }
    } catch (err) {
      console.log('[PJBOOK API]', err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBooking = async () => {
    if (!customerName || !customerPhone || !selectedCourt) {
      Alert.alert('Perhatian', 'Mohon lengkapi nama dan nomor HP / Telegram.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName,
          customer_phone: customerPhone,
          court_id: selectedCourt.id,
          booking_date: bookingDate,
          start_time: startTime,
          duration_hours: durationHours,
          auto_pay: true
        })
      });
      const json = await res.json();
      if (json.success) {
        await loadData();
        setActiveTab('tickets');
        Alert.alert('Pembayaran Otomatis Berhasil!', 'Tiket pintu Hikvision DS-K1T342MFX telah aktif dan notifikasi dikirim via Telegram.');
      } else {
        Alert.alert('Gagal', json.message || 'Jadwal bentrok.');
      }
    } catch (e) {
      Alert.alert('Error', 'Gagal menghubungi server PJBOOK.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />

      {/* Header PJBOOKING */}
      <View style={styles.header}>
        <View style={{ backgroundColor: '#ffffff', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Image
            source={require('./assets/logo-pjbooking.png')}
            style={{ width: 155, height: 34, resizeMode: 'contain' }}
          />
        </View>
      </View>

      <ScrollView style={styles.content}>
        {activeTab === 'home' && (
          <View>
            <View style={styles.heroCard}>
              <Text style={styles.heroGreeting}>Halo, {customerName} 👋</Text>
              <Text style={styles.heroTitle}>Booking Lapangan & Buka Pintu Otomatis</Text>
              <Text style={styles.heroDesc}>
                Pesan lapangan favoritmu dan dapatkan PIN 6 Digit untuk membuka pintu Hikvision DS-K1T342MFX.
              </Text>
            </View>

            <Text style={styles.sectionTitle}>Daftar Lapangan</Text>
            {courts.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={styles.courtCard}
                onPress={() => {
                  setSelectedCourt(c);
                  setActiveTab('book');
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.courtCat}>{c.category}</Text>
                  <Text style={styles.courtName}>{c.name}</Text>
                  <Text style={styles.courtPrice}>
                    Rp {Number(c.hourly_rate).toLocaleString('id-ID')} / jam
                  </Text>
                </View>
                <View style={styles.bookBtnSmall}>
                  <Text style={styles.bookBtnSmallText}>Pesan</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {activeTab === 'book' && (
          <View style={styles.cardBox}>
                <Text style={styles.sectionTitle}>Form Booking PJBOOK</Text>
                <Text style={styles.label}>Lapangan Terpilih</Text>
                <Text style={styles.selectedValue}>{selectedCourt ? selectedCourt.name : '-'}</Text>

                <Text style={styles.label}>Nama Pemesan</Text>
                <TextInput
                  style={styles.input}
                  value={customerName}
                  onChangeText={setCustomerName}
                  placeholderTextColor="#64748b"
                />

                <Text style={styles.label}>Nomor HP / Telegram</Text>
                <TextInput
                  style={styles.input}
                  value={customerPhone}
                  onChangeText={setCustomerPhone}
                  keyboardType="phone-pad"
                  placeholderTextColor="#64748b"
                />

                <Text style={styles.label}>Jam Mulai (HH:00)</Text>
                <TextInput
                  style={styles.input}
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder="10:00"
                  placeholderTextColor="#64748b"
                />

                <TouchableOpacity style={styles.primaryBtn} onPress={handleBooking} disabled={loading}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Bayar Otomatis &amp; Terbitkan Tiket</Text>}
                </TouchableOpacity>
          </View>
        )}

        {activeTab === 'tickets' && (
          <View>
            <Text style={styles.sectionTitle}>E-Tiket & PIN Pintu Saya</Text>
            {myTickets.map((item) => (
              <View key={item.id} style={styles.ticketCard}>
                <View>
                  <Text style={styles.courtName}>{item.court_name}</Text>
                  <Text style={styles.brandSub}>
                    {item.booking_date} ({item.start_time.slice(0, 5)} - {item.end_time.slice(0, 5)})
                  </Text>
                  <Text style={styles.brandSub}>Token QR: {item.ticket?.qr_token}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.brandSub}>PIN PINTU</Text>
                  <Text style={styles.pinText}>{item.ticket?.pin_code}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
        {[
          { id: 'home', label: 'Beranda' },
          { id: 'book', label: 'Booking' },
          { id: 'tickets', label: 'Tiket & PIN' }
        ].map((t) => (
          <TouchableOpacity key={t.id} onPress={() => setActiveTab(t.id)} style={styles.tabItem}>
            <Text style={[styles.tabText, activeTab === t.id && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b'
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10
  },
  logoBadgeText: { color: '#fff', fontWeight: '900', fontSize: 15 },
  brandTitle: { color: '#fff', fontSize: 18, fontWeight: '900' },
  brandSub: { color: '#94a3b8', fontSize: 11 },
  content: { flex: 1, padding: 16 },
  heroCard: {
    backgroundColor: '#059669',
    borderRadius: 16,
    padding: 16,
    marginBottom: 18
  },
  heroGreeting: { color: '#d1fae5', fontSize: 12 },
  heroTitle: { color: '#fff', fontSize: 17, fontWeight: '800', marginVertical: 4 },
  heroDesc: { color: '#ecfdf5', fontSize: 12 },
  sectionTitle: { color: '#fff', fontSize: 15, fontWeight: '800', marginBottom: 10 },
  courtCard: {
    backgroundColor: '#111827',
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center'
  },
  courtCat: { color: '#38bdf8', fontSize: 11, fontWeight: '700' },
  courtName: { color: '#fff', fontSize: 14, fontWeight: '700', marginVertical: 2 },
  courtPrice: { color: '#10b981', fontSize: 13, fontWeight: '800' },
  bookBtnSmall: {
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8
  },
  bookBtnSmallText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  cardBox: { backgroundColor: '#111827', padding: 16, borderRadius: 16 },
  label: { color: '#94a3b8', fontSize: 11, fontWeight: '700', marginTop: 10 },
  selectedValue: { color: '#fff', fontSize: 14, fontWeight: '700', marginTop: 4 },
  input: {
    backgroundColor: '#090d16',
    color: '#fff',
    padding: 10,
    borderRadius: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#1e293b'
  },
  primaryBtn: {
    backgroundColor: '#10b981',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16
  },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  vaNumber: { color: '#38bdf8', fontSize: 22, fontWeight: '900', marginVertical: 10 },
  ticketCard: {
    backgroundColor: '#111827',
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#10b981'
  },
  pinText: { color: '#10b981', fontSize: 22, fontWeight: '900', letterSpacing: 2 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0b1120',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingVertical: 12
  },
  tabItem: { flex: 1, alignItems: 'center' },
  tabText: { color: '#64748b', fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: '#10b981', fontWeight: '800' }
});

