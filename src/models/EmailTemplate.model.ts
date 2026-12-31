/**
 * @file EmailTemplate.model.ts
 * @description Persisted transactional email templates (seeded at boot, publishable).
 * @module Models
 */

import mongoose, { Schema, Model } from 'mongoose';

export interface IEmailTemplateVariable {
  key: string;
  type: 'string' | 'number';
  fallbackValue?: string | number;
  required?: boolean;
}

export interface IEmailTemplate {
  _id: mongoose.Types.ObjectId;
  name: string;
  subject: string;
  htmlBody: string;
  variables: IEmailTemplateVariable[];
  status: 'DRAFT' | 'PUBLISHED';
  resendTemplateId?: string;
  publishedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const EmailTemplateVariableSchema = new Schema<IEmailTemplateVariable>(
  {
    key: { type: String, required: true, trim: true },
    type: { type: String, enum: ['string', 'number'], default: 'string' },
    fallbackValue: { type: Schema.Types.Mixed },
    required: { type: Boolean, default: false },
  },
  { _id: false }
);

const EmailTemplateSchema = new Schema<IEmailTemplate>(
  {
    name: { type: String, required: true, unique: true, trim: true, uppercase: true },
    subject: { type: String, required: true, trim: true },
    htmlBody: { type: String, required: true },
    variables: { type: [EmailTemplateVariableSchema], default: [] },
    status: { type: String, enum: ['DRAFT', 'PUBLISHED'], default: 'DRAFT', index: true },
    resendTemplateId: { type: String, trim: true },
    publishedAt: { type: Date },
  },
  { timestamps: true, strict: true }
);

const EmailTemplate: Model<IEmailTemplate> = mongoose.model<IEmailTemplate>(
  'EmailTemplate',
  EmailTemplateSchema
);

export default EmailTemplate;
