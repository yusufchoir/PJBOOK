function isDemoModeEnabled() {
  if (process.env.ALLOW_DEMO_LOGIN === 'true') return true;
  if (process.env.ALLOW_DEMO_LOGIN === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

function isPaymentSimulationEnabled() {
  if (process.env.ALLOW_PAYMENT_SIMULATION === 'true') return true;
  if (process.env.ALLOW_PAYMENT_SIMULATION === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

function isMemoryFallbackAllowed() {
  if (process.env.ALLOW_MEMORY_FALLBACK === 'true') return true;
  if (process.env.ALLOW_MEMORY_FALLBACK === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

module.exports = {
  ROLES: {
    SUPER_ADMIN: 'SUPER_ADMIN',
    ADMIN: 'ADMIN',
    CUSTOMER: 'CUSTOMER'
  },
  BOOKING_STATUS: {
    PENDING: 'PENDING',
    CONFIRMED: 'CONFIRMED',
    CANCELLED: 'CANCELLED',
    COMPLETED: 'COMPLETED',
    EXPIRED: 'EXPIRED'
  },
  PAYMENT_STATUS: {
    UNPAID: 'UNPAID',
    PAID: 'PAID',
    EXPIRED: 'EXPIRED',
    FAILED: 'FAILED'
  },
  ACCESS_STATUS: {
    GRANTED: 'GRANTED',
    DENIED: 'DENIED'
  },
  ACCESS_METHOD: {
    QR_CODE: 'QR_CODE',
    PIN: 'PIN',
    MANUAL_OVERRIDE: 'MANUAL_OVERRIDE'
  },
  SETTINGS: {
    ACCESS_GRACE_BEFORE_MINUTES: parseInt(process.env.ACCESS_GRACE_BEFORE_MINUTES || '15', 10),
    ACCESS_GRACE_AFTER_MINUTES: parseInt(process.env.ACCESS_GRACE_AFTER_MINUTES || '10', 10),
    VA_EXPIRY_MINUTES: parseInt(process.env.VA_EXPIRY_MINUTES || '30', 10)
  },
  isDemoModeEnabled,
  isPaymentSimulationEnabled,
  isMemoryFallbackAllowed
};
