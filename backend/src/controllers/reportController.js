const db = require('../db');

class ReportController {
  /**
   * KPI Dashboard Utama
   */
  async getDashboardStats(req, res, next) {
    try {
      const stats = await db.reports.getDashboardStats();
      const allBookings = await db.bookings.findAll();
      const confirmedBookings = allBookings.filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED');

      // Hitung tren 7 hari terakhir
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayBookings = confirmedBookings.filter(b => b.booking_date === dateStr);
        const dayRevenue = dayBookings.reduce((sum, b) => sum + Number(b.total_price), 0);
        const dayHours = dayBookings.reduce((sum, b) => sum + Number(b.duration_hours), 0);

        last7Days.push({
          date: dateStr,
          day: d.toLocaleDateString('id-ID', { weekday: 'short' }),
          revenue: dayRevenue,
          hours: dayHours,
          count: dayBookings.length
        });
      }

      res.json({
        success: true,
        data: {
          ...stats,
          revenueTrend7Days: last7Days
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Ekspor Laporan Bisnis (Harian, Mingguan, Bulanan, Tahunan)
   */
  async exportReport(req, res, next) {
    try {
      const { period = 'daily', format = 'json' } = req.query;
      const allBookings = await db.bookings.findAll();
      const confirmed = allBookings.filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED');
      const courts = await db.courts.findAll();

      const today = new Date().toISOString().split('T')[0];
      let filtered = [];
      let periodTitle = '';

      if (period === 'daily') {
        periodTitle = `Laporan Harian (${today})`;
        filtered = confirmed.filter(b => b.booking_date === today);
      } else if (period === 'weekly') {
        periodTitle = 'Laporan Mingguan (7 Hari Terakhir)';
        const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
        filtered = confirmed.filter(b => b.booking_date >= sevenDaysAgo && b.booking_date <= today);
      } else if (period === 'monthly') {
        const currentMonth = today.slice(0, 7);
        periodTitle = `Laporan Bulanan (${currentMonth})`;
        filtered = confirmed.filter(b => b.booking_date.startsWith(currentMonth));
      } else if (period === 'yearly') {
        const currentYear = today.slice(0, 4);
        periodTitle = `Laporan Tahunan (${currentYear})`;
        filtered = confirmed.filter(b => b.booking_date.startsWith(currentYear));
      }

      const totalRevenue = filtered.reduce((sum, b) => sum + Number(b.total_price), 0);
      const totalHours = filtered.reduce((sum, b) => sum + Number(b.duration_hours), 0);
      const totalTransactions = filtered.length;

      // Breakdown per Court
      const courtBreakdown = courts.map(c => {
        const cBookings = filtered.filter(b => Number(b.court_id) === Number(c.id));
        const cRevenue = cBookings.reduce((sum, b) => sum + Number(b.total_price), 0);
        const cHours = cBookings.reduce((sum, b) => sum + Number(b.duration_hours), 0);
        return {
          court_id: c.id,
          court_name: c.name,
          category: c.category,
          bookings_count: cBookings.length,
          total_hours: cHours,
          revenue: cRevenue
        };
      });

      if (format === 'csv') {
        // Generate CSV string
        let csv = 'ID Booking,Tanggal,Customer,Lapangan,Jam Mulai,Jam Selesai,Durasi (Jam),Sumber,Total (Rp),Status\n';
        filtered.forEach(b => {
          csv += `"${b.id}","${b.booking_date}","${b.customer_name}","${b.court_name}","${b.start_time}","${b.end_time}",${b.duration_hours},"${b.booking_source}",${b.total_price},"${b.status}"\n`;
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="patrabooking_${period}_${today}.csv"`);
        return res.send(csv);
      }

      res.json({
        success: true,
        report: {
          period,
          periodTitle,
          generated_at: new Date().toISOString(),
          summary: {
            totalRevenue,
            totalHours,
            totalTransactions,
            averageRevenuePerBooking: totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0
          },
          courtBreakdown,
          items: filtered
        }
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ReportController();
