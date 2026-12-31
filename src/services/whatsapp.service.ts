/**
 * @file whatsapp.service.ts
 * @description WhatsApp delivery through Meta WhatsApp Cloud API (official). Uses approved message templates.
 * @module Services
 * @author VehicleMarket Backend
 */

import https from 'https';
import envConfig from '../config/environment';
import logger from '../logger/index';
import { enforceWhatsAppStopLoss } from './whatsappQuota.service';

export class WhatsAppDeliveryError extends Error {
  readonly code: string;
  readonly type?: string;
  readonly statusCode: number;

  constructor(code: string, message: string, type?: string, statusCode = 502) {
    super(message);
    this.name = 'WhatsAppDeliveryError';
    this.code = code;
    this.type = type;
    this.statusCode = statusCode;
  }
}

export const toE164 = (phone: string): string => {
  const value = String(phone || '').trim();
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  if (value.startsWith('+')) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return `+${digits}`;
};

const normalizeTemplateValue = (value: string): string =>
  String(value || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim();

const getMetaConfig = () => {
  if (typeof (envConfig as any).getMetaWhatsAppConfig === 'function') {
    return (envConfig as any).getMetaWhatsAppConfig();
  }
  const zavu = envConfig.getZavuConfig();
  return {
    accessToken: zavu.apiKey,
    phoneNumberId: zavu.senderId,
    version: 'v21.0',
    otpTemplateName: zavu.phoneOtpTemplateId || 'veloz_auth',
    otpTemplateLanguage: 'en_US',
    requestAckTemplateName: zavu.requestAckTemplateId || '',
  };
};

export const isWhatsAppConfigured = (): boolean => {
  const cfg = getMetaConfig();
  return Boolean(cfg.accessToken && cfg.phoneNumberId);
};

export const isWhatsAppOtpConfigured = (): boolean => {
  const cfg = getMetaConfig();
  return Boolean(cfg.accessToken && cfg.phoneNumberId && cfg.otpTemplateName);
};

const sendViaMetaCloudApi = async (
  to: string,
  options: {
    templateName?: string;
    templateLanguageCode?: string;
    templateVariables?: Record<string, string>;
    buttonParameter?: string;
  }
): Promise<string> => {
  const cfg = getMetaConfig();
  const recipient = toE164(to);

  if (!recipient) {
    throw new WhatsAppDeliveryError('INVALID_RECIPIENT', 'Invalid recipient mobile number.', undefined, 400);
  }

  if (envConfig.isTest()) {
    console.log('[whatsapp:stub] triggered (test env)', {
      to: recipient,
      templateName: options.templateName,
      templateVariables: options.templateVariables,
    });
    return 'stub-message-id';
  }

  const allowedByQuota = await enforceWhatsAppStopLoss();
  if (!allowedByQuota) {
    throw new WhatsAppDeliveryError(
      'WHATSAPP_QUOTA_EXCEEDED',
      'WhatsApp monthly quota limit reached. Please try again later.',
      undefined,
      429,
    );
  }

  if (!cfg.accessToken || !cfg.phoneNumberId) {
    throw new WhatsAppDeliveryError(
      'WHATSAPP_NOT_CONFIGURED',
      'WhatsApp credentials are not configured (WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID).',
      undefined,
      503,
    );
  }

  if (!options.templateName) {
    throw new WhatsAppDeliveryError('WHATSAPP_TEMPLATE_MISSING', 'WhatsApp message template is not configured.', undefined, 503);
  }

  const phoneNumberId = cfg.phoneNumberId;
  const accessToken = cfg.accessToken;
  const version = cfg.version || 'v21.0';

  const components: any[] = [];
  const values = Object.values(options.templateVariables || {}).map((v) => normalizeTemplateValue(String(v)));
  if (values.length > 0) {
    components.push({
      type: 'body',
      parameters: values.map((text) => ({ type: 'text', text })),
    });
  }
  if (options.buttonParameter) {
    components.push({
      type: 'button',
      sub_type: 'url',
      index: '0',
      parameters: [{ type: 'text', text: normalizeTemplateValue(options.buttonParameter) }],
    });
  }

  const payload = {
    messaging_product: 'whatsapp',
    to: recipient.replace('+', ''),
    type: 'template',
    template: {
      name: options.templateName,
      language: {
        code: options.templateLanguageCode || cfg.otpTemplateLanguage || 'en_US',
      },
      ...(components.length > 0 ? { components } : {}),
    },
  };

  const data = JSON.stringify(payload);

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: 'graph.facebook.com',
        path: `/${version}/${phoneNumberId}/messages`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
      },
      (res) => {
        let responseBody = '';
        res.on('data', (chunk) => {
          responseBody += chunk;
        });
        res.on('end', () => {
          let parsed: any = null;
          try {
            parsed = JSON.parse(responseBody);
          } catch {
            parsed = null;
          }

          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            const messageId = parsed?.messages?.[0]?.id;
            if (!messageId) {
              reject(
                new WhatsAppDeliveryError(
                  'META_MISSING_MESSAGE_ID',
                  `Meta WhatsApp API accepted the request but returned no message ID: ${responseBody}`,
                  undefined,
                  502,
                ),
              );
              return;
            }
            logger.info(`WhatsApp message sent -> ${recipient}`, {
              fileName: 'whatsapp.service.ts',
              methodName: 'sendWhatsAppOtp',
              templateId: options.templateName,
              messageId,
            });
            resolve(String(messageId));
            return;
          }

          const metaError = parsed?.error;
          const code = String(metaError?.code ?? res.statusCode ?? 'META_UNKNOWN');
          const type = metaError?.type ? String(metaError.type) : undefined;
          const details = metaError?.error_data?.details ? String(metaError.error_data.details) : '';
          const metaMessage = String(metaError?.message || responseBody || `HTTP ${res.statusCode}`) + (details ? ` (${details})` : '');
          const message = `Meta WhatsApp API rejected the request (code ${code}${type ? `, ${type}` : ''}): ${metaMessage}`;
          console.error('[whatsapp] send failed', {
            to: recipient,
            templateName: options.templateName,
            statusCode: res.statusCode,
            code,
            type,
            message: metaMessage,
          });
          logger.error('Failed to send WhatsApp message', {
            fileName: 'whatsapp.service.ts',
            methodName: 'sendWhatsAppOtp',
            error: message,
            templateId: options.templateName,
          });
          reject(new WhatsAppDeliveryError(code, message, type, 502));
        });
      },
    );

    req.on('error', (err: any) => {
      const message = `Meta WhatsApp API request failed: ${err?.message || String(err)}`;
      console.error('[whatsapp] request error', { to: recipient, error: message });
      logger.error('Failed to send WhatsApp message', {
        fileName: 'whatsapp.service.ts',
        methodName: 'sendWhatsAppOtp',
        error: message,
      });
      reject(new WhatsAppDeliveryError('WHATSAPP_NETWORK_ERROR', message, undefined, 502));
    });

    req.write(data);
    req.end();
  });
};

export const sendWhatsAppOtp = async ({
  to,
  code,
}: {
  to: string;
  code: string;
  name?: string;
}): Promise<string> => {
  const cfg = getMetaConfig();
  const templateName =
    cfg.otpTemplateName ||
    process.env.WHATSAPP_OTP_TEMPLATE_NAME ||
    process.env.META_WHATSAPP_OTP_TEMPLATE ||
    'veloz_auth';

  console.log('[whatsapp] OTP/verification trigger requested', { to, templateName });

  return sendViaMetaCloudApi(to, {
    templateName,
    templateLanguageCode: cfg.otpTemplateLanguage || 'en_US',
    templateVariables: { '1': code },
    buttonParameter: code,
  });
};

export const sendWhatsAppAcknowledgement = async ({
  to,
  name,
  message,
}: {
  to: string;
  name: string;
  message: string;
  reference?: string;
}): Promise<void> => {
  const cfg = getMetaConfig();
  const templateName = cfg.requestAckTemplateName || undefined;
  try {
    await sendViaMetaCloudApi(to, {
      templateName,
      templateVariables: templateName ? { '1': name, '2': message } : undefined,
    });
  } catch (err) {
    logger.warn('WhatsApp acknowledgement skipped', {
      fileName: 'whatsapp.service.ts',
      methodName: 'sendWhatsAppAcknowledgement',
      error: err instanceof Error ? err.message : String(err),
    });
  }
};

export default {
  isWhatsAppConfigured,
  isWhatsAppOtpConfigured,
  sendWhatsAppOtp,
  sendWhatsAppAcknowledgement,
  toE164,
  WhatsAppDeliveryError,
};
