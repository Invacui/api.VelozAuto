/**
 * @file email.service.ts
 * @description Pluggable email service. Uses Resend when RESEND_API_KEY is
 *              configured; otherwise logs to the console so the app runs
 *              without an email provider in development.
 * @module Services
 * @author Veloz Auto Backend
 */

import envConfig from '../config/environment';
import { TemplateName } from '../constants/emailConstants';
import { resolveEmailTemplate } from './emailTemplate.service';
import logger from '../logger/index';

/**
 * Send an email. Never throws — failures are logged so callers can fire-and-forget.
 */
export const sendEmail = async (
  to: string,
  template: TemplateName,
  vars: Record<string, any> = {}
): Promise<void> => {
  const { subject, html, resendTemplateId, variables } =
    await resolveEmailTemplate(template, vars);
  const { apiKey, defaultSenderEmail } = envConfig.getResendConfig();

  if (!apiKey || envConfig.isTest()) {
    logger.info(`[email:stub] "${subject}" → ${to}`, {
      fileName: 'email.service.ts',
      methodName: 'sendEmail',
      template,
    });
    return;
  }

  try {
    const { Resend } = await import('resend');
    const resend = new Resend(apiKey);
    const { error } = resendTemplateId
      ? await resend.emails.send({
        from: defaultSenderEmail,
        to,
        template: { id: resendTemplateId, variables },
      })
      : await resend.emails.send({ from: defaultSenderEmail, to, subject, html });
    if (error) throw new Error(error.message);
    logger.info(`Email sent: ${template} → ${to}`, {
      fileName: 'email.service.ts',
      methodName: 'sendEmail',
    });
  } catch (err: any) {
    logger.error('Failed to send email', {
      fileName: 'email.service.ts',
      methodName: 'sendEmail',
      error: err.message,
      to,
    });
  }
};

export default { sendEmail };
