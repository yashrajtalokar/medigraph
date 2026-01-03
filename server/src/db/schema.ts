import { pgTable, serial, text, timestamp, doublePrecision, integer, jsonb, boolean } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

// 1. Users Table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 2. Canonical Biomarkers (The "Master" List)
export const canonicalBiomarkers = pgTable('canonical_biomarkers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  aliases: jsonb('aliases').$type<string[]>().default([]), // Array of strings for aliases
  defaultUnit: text('default_unit'),
});

// 3. Uploads
export const uploads = pgTable('uploads', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  fileUrl: text('file_url').notNull(),
  status: text('status', { enum: ['processing', 'completed', 'failed'] }).default('processing').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  errorMessage: text('error_message'),
  summary: text('summary'),
});

// 4. Lab Records (Normalized Data)
export const labRecords = pgTable('lab_records', {
  id: serial('id').primaryKey(),
  uploadId: integer('upload_id').references(() => uploads.id).notNull(),
  biomarkerId: integer('biomarker_id').references(() => canonicalBiomarkers.id).notNull(),

  value: doublePrecision('value').notNull(),
  unit: text('unit').notNull(),
  recordedAt: timestamp('recorded_at').notNull(), // Collection Date

  refRangeLow: doublePrecision('ref_range_low'),
  refRangeHigh: doublePrecision('ref_range_high'),

  isAbnormal: boolean('is_abnormal').default(false),
});

// Zod Schemas for API Validation
export const insertUserSchema = createInsertSchema(users);
export const insertUploadSchema = createInsertSchema(uploads);
export const insertLabRecordSchema = createInsertSchema(labRecords);

export type User = z.infer<typeof insertUserSchema>;
export type Upload = z.infer<typeof insertUploadSchema>;
export type LabRecord = z.infer<typeof insertLabRecordSchema>;
