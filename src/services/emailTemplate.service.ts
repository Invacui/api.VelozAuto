import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import EmailTemplate, { IEmailTemplate, IEmailTemplateVariable } from '../models/EmailTemplate.model';
import envConfig from '../config/environment';
import logger from '../logger/index';

export interface EmailTemplateDefinition {
  name: string;
  subject: string;
  htmlBody: string;
  variables: IEmailTemplateVariable[];
}

export interface ResolvedEmail {
  subject: string;
  html: string;
  resendTemplateId?: string;
  variables: Record<string, string | number>;
}

const DEFINITIONS_PATH = path.resolve(
  __dirname,
  '../../md/email-generator/email_templates_redesigned.json'
);

let cachedDefinitions: EmailTemplateDefinition[] | null = null;

const toSlug = (name: string): string => name.toLowerCase().replace(/_/g, '-');

export const getEmailTemplateDefinitions = (): EmailTemplateDefinition[] => {
  if (cachedDefinitions) return cachedDefinitions;
  const raw = fs.readFileSync(DEFINITIONS_PATH, 'utf-8');
  cachedDefinitions = JSON.parse(raw) as EmailTemplateDefinition[];
  return cachedDefinitions;
};

export const toTemplateKey = (key: string): string =>
  key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();

export const renderTemplateVariables = (
  content: string,
  vars: Record<string, any>
): string => {
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(vars || {})) {
    values[toTemplateKey(key)] = value === undefined || value === null ? '' : String(value);
  }
  return content.replace(/\{\{\{?\s*([a-zA-Z0-9_]+)\s*\}?\}\}/g, (match, key: string) => {
    const value = values[toTemplateKey(key)];
    return value === undefined ? match : value;
  });
};

export const resolveEmailTemplate = async (
  templateName: string,
  vars: Record<string, any> = {}
): Promise<ResolvedEmail> => {
  const name = templateName.toUpperCase();
  let doc: IEmailTemplate | null = null;
  try {
    doc = await EmailTemplate.findOne({ name }).lean();
  } catch {
    doc = null;
  }

  const definition =
    doc || getEmailTemplateDefinitions().find((item) => item.name === name);

  if (!definition) {
    return {
      subject: 'Veloz Auto',
      html: '<p>Veloz Auto notification</p>',
      variables: {},
    };
  }

  const incomingVars: Record<string, any> = {};
  for (const [key, value] of Object.entries(vars || {})) {
    incomingVars[toTemplateKey(key)] = value;
  }
  const resolvedVars: Record<string, any> = {};
  for (const variable of definition.variables || []) {
    const key = toTemplateKey(variable.key);
    resolvedVars[key] =
      incomingVars[key] !== undefined ? incomingVars[key] : (variable.fallbackValue ?? '');
  }

  return {
    subject: renderTemplateVariables(definition.subject, resolvedVars),
    html: renderTemplateVariables(definition.htmlBody, resolvedVars),
    resendTemplateId:
      doc?.status === 'PUBLISHED' && doc.resendTemplateId
        ? doc.resendTemplateId
        : undefined,
    variables: Object.fromEntries(
      (definition.variables || [])
        .filter((variable) => resolvedVars[variable.key] !== undefined)
        .map((variable) => [
          variable.key,
          typeof resolvedVars[variable.key] === 'number'
            ? resolvedVars[variable.key]
            : String(resolvedVars[variable.key]),
        ])
    ),
  };
};

const toResendVariables = (variables: IEmailTemplateVariable[] = []) =>
  variables.map((variable) =>
    variable.type === 'number'
      ? {
          key: variable.key,
          type: 'number' as const,
          fallbackValue:
            typeof variable.fallbackValue === 'number' ? variable.fallbackValue : null,
        }
      : {
          key: variable.key,
          type: 'string' as const,
          fallbackValue:
            variable.fallbackValue === undefined || variable.fallbackValue === null
              ? null
              : String(variable.fallbackValue),
        }
  );

export const syncResendEmailTemplates = async (
  options: { updateExisting?: boolean; publish?: boolean } = {}
): Promise<void> => {
  const { templateApiKey, defaultSenderEmail } = envConfig.getResendConfig();
  if (!templateApiKey || envConfig.isTest()) {
    logger.info('Resend template API key missing — skipped Resend template sync', {
      fileName: 'emailTemplate.service.ts',
      methodName: 'syncResendEmailTemplates',
    });
    return;
  }

  const { Resend } = await import('resend');
  const resend = new Resend(templateApiKey);
  const list = await resend.templates.list({ limit: 100 });
  if (list.error) {
    logger.warn('Failed to list Resend templates — skipping sync', {
      fileName: 'emailTemplate.service.ts',
      methodName: 'syncResendEmailTemplates',
      error: list.error.message,
    });
    return;
  }
  const existingByName = new Map<string, string>();
  for (const item of list.data?.data || []) {
    existingByName.set(item.name, item.id);
  }

  const docs = await EmailTemplate.find({}).lean();
  for (const doc of docs) {
    const slug = toSlug(doc.name);
    let resendTemplateId = existingByName.get(slug) || doc.resendTemplateId;

    if (!resendTemplateId) {
      const created = await resend.templates.create({
        name: slug,
        subject: doc.subject,
        from: defaultSenderEmail,
        html: doc.htmlBody,
        variables: toResendVariables(doc.variables),
      });
      if (created.error || !created.data?.id) {
        logger.warn(`Failed to create Resend template ${slug}`, {
          fileName: 'emailTemplate.service.ts',
          methodName: 'syncResendEmailTemplates',
          error: created.error?.message || 'Unknown Resend error',
        });
        continue;
      }
      resendTemplateId = created.data.id;
      existingByName.set(slug, resendTemplateId);
    }

    if (resendTemplateId && resendTemplateId !== doc.resendTemplateId) {
      await EmailTemplate.updateOne(
        { _id: doc._id },
        { $set: { resendTemplateId } }
      );
    }

    if (options.updateExisting && resendTemplateId) {
      const current = await resend.templates.get(resendTemplateId);
      if (current.error) {
        if (current.error.name === 'not_found') {
          const recreated = await resend.templates.create({
            name: slug,
            subject: doc.subject,
            from: defaultSenderEmail,
            html: doc.htmlBody,
            variables: toResendVariables(doc.variables),
          });
          if (recreated.error || !recreated.data?.id) {
            logger.warn(`Failed to recreate Resend template ${slug}`, {
              fileName: 'emailTemplate.service.ts',
              methodName: 'syncResendEmailTemplates',
              error: recreated.error?.message || 'Unknown Resend error',
            });
            continue;
          }
          resendTemplateId = recreated.data.id;
          await EmailTemplate.updateOne(
            { _id: doc._id },
            { $set: { resendTemplateId } }
          );
          existingByName.set(slug, resendTemplateId);
          if (options.publish || doc.status === 'PUBLISHED') {
            const published = await resend.templates.publish(resendTemplateId);
            if (published.error) {
              logger.warn(`Failed to publish recreated Resend template ${slug}`, {
                fileName: 'emailTemplate.service.ts',
                methodName: 'syncResendEmailTemplates',
                error: published.error.message,
              });
            }
          }
          continue;
        }
        logger.warn(`Failed to fetch Resend template ${slug}`, {
          fileName: 'emailTemplate.service.ts',
          methodName: 'syncResendEmailTemplates',
          error: current.error.message,
        });
        continue;
      }
      const changed =
        current.data.html !== doc.htmlBody || current.data.subject !== doc.subject;
      if (changed) {
        const updated = await resend.templates.update(resendTemplateId, {
          subject: doc.subject,
          html: doc.htmlBody,
          variables: toResendVariables(doc.variables),
        });
        if (updated.error) {
          logger.warn(`Failed to update Resend template ${slug}`, {
            fileName: 'emailTemplate.service.ts',
            methodName: 'syncResendEmailTemplates',
            error: updated.error.message,
          });
          continue;
        }
        if (options.publish || doc.status === 'PUBLISHED') {
          const published = await resend.templates.publish(resendTemplateId);
          if (published.error) {
            logger.warn(`Failed to publish updated Resend template ${slug}`, {
              fileName: 'emailTemplate.service.ts',
              methodName: 'syncResendEmailTemplates',
              error: published.error.message,
            });
          }
        }
      }
    }
  }

  logger.info(`Synced ${docs.length} email templates with Resend`, {
    fileName: 'emailTemplate.service.ts',
    methodName: 'syncResendEmailTemplates',
  });
};

export const seedEmailTemplates = async (): Promise<void> => {
  const definitions = getEmailTemplateDefinitions();
  for (const definition of definitions) {
    await EmailTemplate.updateOne(
      { name: definition.name },
      {
        $set: {
          subject: definition.subject,
          htmlBody: definition.htmlBody,
          variables: definition.variables || [],
        },
        $setOnInsert: {
          name: definition.name,
          status: 'DRAFT',
        },
      },
      { upsert: true }
    );
  }
  logger.info(`Seeded ${definitions.length} email templates into database`, {
    fileName: 'emailTemplate.service.ts',
    methodName: 'seedEmailTemplates',
  });
  await syncResendEmailTemplates();
};

export const publishEmailTemplate = async (
  identifier: string
): Promise<IEmailTemplate> => {
  const { templateApiKey } = envConfig.getResendConfig();
  if (!templateApiKey) {
    throw new Error('RESEND_TEMPLATE_API_KEY is not configured');
  }

  const filter = mongoose.isValidObjectId(identifier)
    ? { _id: identifier }
    : { name: identifier.toUpperCase() };
  let doc = await EmailTemplate.findOne(filter);
  if (!doc) {
    throw new Error(`Email template not found: ${identifier}`);
  }

  if (!doc.resendTemplateId) {
    await syncResendEmailTemplates();
    doc = await EmailTemplate.findOne(filter);
    if (!doc) throw new Error(`Email template not found: ${identifier}`);
  }

  if (!doc.resendTemplateId) {
    throw new Error(`Resend template missing for ${doc.name}`);
  }

  const { Resend } = await import('resend');
  const resend = new Resend(templateApiKey);
  const published = await resend.templates.publish(doc.resendTemplateId);
  if (published.error) {
    throw new Error(published.error.message || 'Failed to publish Resend template');
  }

  doc.status = 'PUBLISHED';
  doc.publishedAt = new Date();
  await doc.save();
  return doc;
};

export const updateEmailTemplates = async (): Promise<void> => {
  await seedEmailTemplates();
  await syncResendEmailTemplates({ updateExisting: true, publish: true });
  logger.info('Updated published email templates in Resend from definitions', {
    fileName: 'emailTemplate.service.ts',
    methodName: 'updateEmailTemplates',
  });
};

export const syncEmailTemplate = async (identifier: string): Promise<IEmailTemplate> => {
  const filter = mongoose.isValidObjectId(identifier)
    ? { _id: identifier }
    : { name: identifier.toUpperCase() };
  let doc = await EmailTemplate.findOne(filter);
  if (!doc) throw new Error(`Email template not found: ${identifier}`);
  await syncResendEmailTemplates({ updateExisting: true, publish: doc.status === 'PUBLISHED' });
  doc = await EmailTemplate.findOne(filter);
  if (!doc) throw new Error(`Email template not found: ${identifier}`);
  return doc;
};

export const publishAllEmailTemplates = async (): Promise<IEmailTemplate[]> => {
  await syncResendEmailTemplates({ updateExisting: true });
  const docs = await EmailTemplate.find({}).sort({ name: 1 });
  const published: IEmailTemplate[] = [];
  for (const doc of docs) {
    published.push(await publishEmailTemplate(String(doc._id)));
  }
  return published;
};

export default {
  getEmailTemplateDefinitions,
  renderTemplateVariables,
  resolveEmailTemplate,
  seedEmailTemplates,
  syncResendEmailTemplates,
  publishEmailTemplate,
  publishAllEmailTemplates,
  updateEmailTemplates,
  syncEmailTemplate,
};
