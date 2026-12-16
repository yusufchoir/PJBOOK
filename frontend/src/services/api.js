const API_BASE = '/api';

export function getPortalType() {
  const port = window.location.port;
  const path = window.location.pathname.toLowerCase();

  if (port === '5052' || path.startsWith('/superadmin') || path.startsWith('/super-admin')) {
    return 'SUPER_ADMIN';
  }
  if (port === '5051' || path.startsWith('/admin')) {
    return 'ADMIN';
  }
  return 'CUSTOMER';
}

export function getStorageKeys() {
  const portal = getPortalType();
  if (portal === 'SUPER_ADMIN') {
    return {
      tokenKey: 'patra_superadmin_token',
      userKey: 'patra_superadmin_user'
    };
  }
  if (portal === 'ADMIN') {
    return {
      tokenKey: 'patra_admin_token',
      userKey: 'patra_admin_user'
    };
  }
  return {
    tokenKey: 'patra_customer_token',
    userKey: 'patra_customer_user'
  };
}

function getAuthHeaders() {
  const { tokenKey } = getStorageKeys();
  const token = localStorage.getItem(tokenKey);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export const api = {
  async getStatus() {
    const res = await fetch(`${API_BASE}/status`);
    return res.json();
  },

  // AUTH
  async login(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return res.json();
  },

  async register({ name, email, password, phone }) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, phone })
    });
    return res.json();
  },

  async loginWithGoogle(payload) {
    const res = await fetch(`${API_BASE}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async getGoogleConfig() {
    const res = await fetch(`${API_BASE}/auth/google-config`);
    return res.json();
  },

  async getGoogleSettings() {
    const res = await fetch(`${API_BASE}/auth/google-settings`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async updateGoogleSettings(data) {
    const res = await fetch(`${API_BASE}/auth/google-settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async updateProfile(data) {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // COURTS
  async getCourts(category) {
    const url = category && category !== 'All' 
      ? `${API_BASE}/courts?category=${encodeURIComponent(category)}`
      : `${API_BASE}/courts`;
    const res = await fetch(url);
    return res.json();
  },

  async getCourtSlots(courtId, date) {
    const res = await fetch(`${API_BASE}/courts/${courtId}/slots?date=${date}`);
    return res.json();
  },

  async createCourt(data) {
    const res = await fetch(`${API_BASE}/courts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async updateCourt(id, data) {
    const res = await fetch(`${API_BASE}/courts/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async deleteCourt(id) {
    const res = await fetch(`${API_BASE}/courts/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async uploadCourtImages(images) {
    const res = await fetch(`${API_BASE}/courts/upload-images`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ images })
    });
    return res.json();
  },

  // BOOKINGS
  async createBooking(data) {
    const res = await fetch(`${API_BASE}/bookings`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async createWalkInBooking(data) {
    const res = await fetch(`${API_BASE}/bookings/walk-in`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async getBookings(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/bookings${query ? `?${query}` : ''}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getBookingById(id) {
    const res = await fetch(`${API_BASE}/bookings/${id}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async deleteBooking(id) {
    const res = await fetch(`${API_BASE}/bookings/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // PAYMENTS
  async getPaymentGatewayStatus() {
    const res = await fetch(`${API_BASE}/payments/gateway-status`);
    return res.json();
  },

  async getPaymentStatus(paymentId) {
    const res = await fetch(`${API_BASE}/payments/${paymentId}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async simulatePayment(paymentId) {
    const res = await fetch(`${API_BASE}/payments/${paymentId}/simulate-pay`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async approveBookingPayment(bookingId) {
    const res = await fetch(`${API_BASE}/payments/approve-booking/${bookingId}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getDuitkuSettings() {
    const res = await fetch(`${API_BASE}/payments/duitku/settings`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async updateDuitkuSettings(data) {
    const res = await fetch(`${API_BASE}/payments/duitku/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async testDuitkuConnection() {
    const res = await fetch(`${API_BASE}/payments/duitku/test`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getXenditSettings() {
    const res = await fetch(`${API_BASE}/payments/xendit/settings`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async updateXenditSettings(data) {
    const res = await fetch(`${API_BASE}/payments/xendit/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async testXenditConnection() {
    const res = await fetch(`${API_BASE}/payments/xendit/test`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getManualPaymentSettings() {
    const res = await fetch(`${API_BASE}/payments/manual/settings`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async updateManualPaymentSettings(data) {
    const res = await fetch(`${API_BASE}/payments/manual/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async uploadManualQrisImage(dataUrl) {
    const res = await fetch(`${API_BASE}/payments/manual/upload-qris`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ dataUrl })
    });
    return res.json();
  },

  // EMAIL NOTIFICATION SETTINGS (PENGINGAT 15 MENIT RUANG MEETING)
  async getEmailSettings() {
    const res = await fetch(`${API_BASE}/notifications/email-settings`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async updateEmailSettings(data) {
    const res = await fetch(`${API_BASE}/notifications/email-settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async sendTestReminderEmail(to) {
    const res = await fetch(`${API_BASE}/notifications/email-settings/test`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ to })
    });
    return res.json();
  },

  async triggerReminderCheck() {
    const res = await fetch(`${API_BASE}/notifications/check-reminders`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // IOT ACCESS CONTROL (HIKVISION DS-K1T342MFX ISAPI & WEBHOOK)
  async validateIoTAccess({ device_id, access_method, credential, device_key, bypass_time_window = false }) {
    const authHeaders = getAuthHeaders();
    const res = await fetch(`${API_BASE}/iot/access/validate`, {
      method: 'POST',
      headers: {
        ...authHeaders,
        ...(device_id ? { 'X-Device-Id': device_id } : {}),
        ...(device_key ? { 'X-Device-Key': device_key } : {})
      },
      body: JSON.stringify({ device_id, access_method, credential, bypass_time_window })
    });
    return res.json();
  },

  async remoteControlHikvisionDoor(device_id, command = 'open') {
    const res = await fetch(`${API_BASE}/iot/hikvision/remote-door`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ device_id, command })
    });
    return res.json();
  },

  async syncTicketToHikvision(booking_id) {
    const res = await fetch(`${API_BASE}/iot/hikvision/sync-ticket`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ booking_id })
    });
    return res.json();
  },

  async getIoTLogs(limit = 50) {
    const res = await fetch(`${API_BASE}/iot/logs?limit=${limit}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getIoTDevices({ probe = false } = {}) {
    const query = probe ? '?probe=true' : '';
    const res = await fetch(`${API_BASE}/iot/devices${query}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async checkIoTDevicesStatus() {
    const res = await fetch(`${API_BASE}/iot/devices/check-status`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async createIoTDevice(data) {
    const res = await fetch(`${API_BASE}/iot/devices`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async updateIoTDevice(id, data) {
    const res = await fetch(`${API_BASE}/iot/devices/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async deleteIoTDevice(id) {
    const res = await fetch(`${API_BASE}/iot/devices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // REPORTS (SUPER ADMIN)
  async getDashboardStats() {
    const res = await fetch(`${API_BASE}/reports/dashboard-stats`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async exportReport(period = 'daily', format = 'json') {
    const url = `${API_BASE}/reports/export?period=${period}&format=${format}`;
    if (format === 'csv') {
      const res = await fetch(url, { headers: getAuthHeaders() });
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `patrabooking_report_${period}_${new Date().toISOString().slice(0,10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return { success: true };
    }
    const res = await fetch(url, { headers: getAuthHeaders() });
    return res.json();
  },

  // USERS / STAFF
  async getUsers() {
    const res = await fetch(`${API_BASE}/users`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async createUser(data) {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async updateUser(id, data) {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async deleteUser(id) {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // MEMBERSHIP (Langganan Bulanan & Harga Tetap)
  async getMembers(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/members${query ? `?${query}` : ''}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getMemberById(id) {
    const res = await fetch(`${API_BASE}/members/${id}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async getMemberQris(id, months = 1) {
    const res = await fetch(`${API_BASE}/members/${id}/qris?months=${months}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  async createMember(data) {
    const res = await fetch(`${API_BASE}/members`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async updateMember(id, data) {
    const res = await fetch(`${API_BASE}/members/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async renewMember(id, durationMonths = 1) {
    const res = await fetch(`${API_BASE}/members/${id}/renew`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ duration_months: durationMonths })
    });
    return res.json();
  },

  async deleteMember(id) {
    const res = await fetch(`${API_BASE}/members/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  }
};
