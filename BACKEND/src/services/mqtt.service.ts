import mqtt, { MqttClient } from 'mqtt';
import { config } from '../config';
import { VitalReading, VitalSource } from '../models/VitalReading';
import { IoTDevice, ConnectionStatus } from '../models/IoTDevice';
import { Patient } from '../models/Patient';
import { RiskEngine } from './risk-engine.service';
import { emitNewVitalReading, emitRiskUpdated, emitNewAlert, emitDeviceStatusChanged } from './socket.service';

let mqttClient: MqttClient | null = null;

export const initializeMQTT = (): void => {
  try {
    mqttClient = mqtt.connect(config.mqttBrokerUrl, {
      clientId: `maternal_health_server_${Date.now()}`,
      reconnectPeriod: 5000,
      connectTimeout: 30000,
    });

    mqttClient.on('connect', () => {
      console.log('✅ MQTT broker connected');
      // Subscribe to all maternal health topics
      mqttClient?.subscribe('maternal/+/vitals', { qos: 1 });
      mqttClient?.subscribe('maternal/+/device-status', { qos: 1 });
      mqttClient?.subscribe('maternal/+/alerts', { qos: 1 });
      console.log('📡 Subscribed to maternal health MQTT topics');
    });

    mqttClient.on('message', async (topic: string, message: Buffer) => {
      try {
        const parts = topic.split('/');
        const patientIdentifier = parts[1]; // patientId from topic
        const messageType = parts[2]; // vitals, device-status, or alerts

        const payload = JSON.parse(message.toString());

        switch (messageType) {
          case 'vitals':
            await handleVitalReading(patientIdentifier, payload);
            break;
          case 'device-status':
            await handleDeviceStatus(patientIdentifier, payload);
            break;
          default:
            console.log(`Unknown MQTT message type: ${messageType}`);
        }
      } catch (error) {
        console.error('Error processing MQTT message:', error);
      }
    });

    mqttClient.on('error', (error) => {
      console.error('MQTT connection error:', error.message);
    });

    mqttClient.on('offline', () => {
      console.log('⚠️ MQTT broker offline - will attempt reconnection');
    });
  } catch (error) {
    console.error('Failed to initialize MQTT:', error);
    console.log('⚠️ MQTT not available - IoT features will work via REST API only');
  }
};

async function handleVitalReading(patientIdentifier: string, payload: any): Promise<void> {
  // Find patient by patientId field
  const patient = await Patient.findOne({ patientId: patientIdentifier });
  if (!patient) {
    console.warn(`MQTT: Unknown patient identifier: ${patientIdentifier}`);
    return;
  }

  // Update device last communication
  if (payload.deviceId) {
    await IoTDevice.findOneAndUpdate(
      { deviceId: payload.deviceId },
      { lastCommunication: new Date(), connectionStatus: ConnectionStatus.ONLINE }
    );
  }

  // Save vital reading
  const reading = await VitalReading.create({
    patientId: patient._id,
    deviceId: payload.deviceId,
    source: VitalSource.IOT,
    systolicBP: payload.systolicBP,
    diastolicBP: payload.diastolicBP,
    heartRate: payload.heartRate,
    spo2: payload.spo2,
    temperature: payload.temperature,
    weight: payload.weight,
    bloodGlucose: payload.bloodGlucose,
    hemoglobin: payload.hemoglobin,
    respiratoryRate: payload.respiratoryRate,
    fetalHeartRate: payload.fetalHeartRate,
    symptoms: payload.symptoms || [],
    notes: payload.notes || '',
    timestamp: new Date(),
  });

  // Run risk engine
  const riskResult = await RiskEngine.updatePatientRisk(patient._id.toString(), reading);

  // Emit real-time updates
  emitNewVitalReading(patient._id.toString(), reading);
  emitRiskUpdated(patient._id.toString(), { riskScore: riskResult.riskScore, riskLevel: riskResult.riskLevel });

  if (riskResult.alerts.length > 0) {
    emitNewAlert({
      patientId: patient._id.toString(),
      patientName: patient.name,
      alerts: riskResult.alerts,
      riskScore: riskResult.riskScore,
      riskLevel: riskResult.riskLevel,
    });
  }
}

async function handleDeviceStatus(patientIdentifier: string, payload: any): Promise<void> {
  if (payload.deviceId) {
    const status = payload.status as ConnectionStatus;
    const update: any = { connectionStatus: status, lastCommunication: new Date() };
    if (payload.batteryLevel !== undefined) update.batteryLevel = payload.batteryLevel;

    await IoTDevice.findOneAndUpdate({ deviceId: payload.deviceId }, update);
    emitDeviceStatusChanged(payload.deviceId, status);
  }
}

export const getMQTTClient = (): MqttClient | null => mqttClient;

export const publishMQTT = (topic: string, payload: any): void => {
  if (mqttClient && mqttClient.connected) {
    mqttClient.publish(topic, JSON.stringify(payload), { qos: 1 });
  }
};
