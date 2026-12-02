import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'fallback_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mqttBrokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  swaggerEnabled: process.env.SWAGGER_ENABLED === 'true',
};

// Vital sign thresholds - configurable reference ranges
// These are decision-support indicators, NOT diagnostic thresholds
export const vitalThresholds = {
  systolicBP: { low: 90, normalLow: 100, normalHigh: 130, high: 140, critical: 160 },
  diastolicBP: { low: 60, normalLow: 65, normalHigh: 85, high: 90, critical: 110 },
  heartRate: { low: 50, normalLow: 60, normalHigh: 100, high: 110, critical: 130 },
  spo2: { critical: 90, low: 94, normal: 95 },
  temperature: { low: 35.5, normalLow: 36.1, normalHigh: 37.2, high: 37.8, critical: 38.5 },
  bloodGlucose: { low: 60, normalLow: 70, normalHigh: 140, high: 180, critical: 250 },
  hemoglobin: { critical: 7, low: 9, normalLow: 11, normalHigh: 15 },
  respiratoryRate: { low: 12, normalLow: 14, normalHigh: 20, high: 24, critical: 30 },
  fetalHeartRate: { critical_low: 100, low: 110, normalLow: 120, normalHigh: 160, high: 170, critical_high: 180 },
};

// Risk score categories
export const riskCategories = {
  LOW: { min: 0, max: 24, label: 'Low' },
  MODERATE: { min: 25, max: 49, label: 'Moderate' },
  HIGH: { min: 50, max: 74, label: 'High' },
  CRITICAL: { min: 75, max: 100, label: 'Critical' },
};
