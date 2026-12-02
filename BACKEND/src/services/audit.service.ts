import { AuditLog } from '../models/AuditLog';

export class AuditService {
  static async log(
    userId: string,
    action: string,
    entityType: string,
    entityId: string = '',
    description: string = '',
    ipAddress: string = ''
  ): Promise<void> {
    try {
      await AuditLog.create({ userId, action, entityType, entityId, description, ipAddress });
    } catch (error) {
      console.error('Audit log error:', error);
    }
  }
}

// Mock notification services (interfaces for future implementation)
export class EmailNotificationService {
  static async send(to: string, subject: string, body: string): Promise<void> {
    console.log(`[MOCK EMAIL] To: ${to}, Subject: ${subject}`);
    // In production, integrate with email service (SendGrid, SES, etc.)
  }
}

export class SMSNotificationService {
  static async send(to: string, message: string): Promise<void> {
    console.log(`[MOCK SMS] To: ${to}, Message: ${message}`);
    // In production, integrate with SMS service (Twilio, etc.)
  }
}
