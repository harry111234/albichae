import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uuid,
  unique,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================================
// NextAuth.js Required Tables
// ============================================================

export const users = pgTable('users', {
  id: text('id').primaryKey(), // NextAuth uses text PK
  email: text('email').unique(),
  displayName: text('display_name'),
  provider: text('provider'),
  role: text('role').default('USER').notNull(),
  credit: integer('credit').default(0).notNull(),
  creditNyang: integer('credit_nyang').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  // NextAuth fields
  name: text('name'),
  emailVerified: timestamp('email_verified', { withTimezone: true }),
  image: text('image'),
});

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    provider: text('provider').notNull(),
    providerAccountId: text('provider_account_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    expiresAt: integer('expires_at'),
    tokenType: text('token_type'),
    scope: text('scope'),
    idToken: text('id_token'),
    sessionState: text('session_state'),
  },
  (table) => [
    unique('provider_provider_account_id_unique').on(
      table.provider,
      table.providerAccountId,
    ),
  ],
);

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  sessionToken: text('session_token').notNull().unique(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  'verification_tokens',
  {
    identifier: text('identifier').notNull(),
    token: text('token').notNull(),
    expires: timestamp('expires', { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.identifier, table.token] }),
  ],
);

// ============================================================
// Application Tables
// ============================================================

export const members = pgTable('members', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  relation: text('relation').notNull(),
  gender: text('gender').notNull(),
  birthDate: text('birth_date').notNull(),
  birthTime: text('birth_time'),
  calendarType: text('calendar_type').default('solar').notNull(),
  isLeapMonth: boolean('is_leap_month').default(false).notNull(),
  useYajasi: boolean('use_yajasi').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sajuResults = pgTable('saju_results', {
  id: uuid('id').defaultRandom().primaryKey(),
  memberId: uuid('member_id')
    .notNull()
    .unique()
    .references(() => members.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  pipelineStatus: text('pipeline_status').default('ready').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  errorMessage: text('error_message'),
  retryCount: integer('retry_count').default(0).notNull(),
  isPaid: boolean('is_paid').default(false).notNull(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  result: jsonb('result'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const fortunes = pgTable(
  'fortunes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    dateKey: text('date_key').notNull(),
    memberName: text('member_name').notNull(),
    fortuneLevel: text('fortune_level'),
    fortuneTitle: text('fortune_title'),
    message: text('message'),
    isPaidDetail: boolean('is_paid_detail').default(false).notNull(),
    detailResult: jsonb('detail_result'),
    paidDetailAt: timestamp('paid_detail_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('fortunes_member_date_unique').on(table.memberId, table.dateKey),
  ],
);

export const newYearReports = pgTable(
  'new_year_reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    year: integer('year').notNull(),
    pipelineStatus: text('pipeline_status').default('ready').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    errorMessage: text('error_message'),
    retryCount: integer('retry_count').default(0).notNull(),
    isPaid: boolean('is_paid').default(false).notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    result: jsonb('result'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique('new_year_reports_member_year_unique').on(table.memberId, table.year),
  ],
);

export const gunghap = pgTable('gunghap', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  member1Id: uuid('member1_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' }),
  member2Id: uuid('member2_id')
    .notNull()
    .references(() => members.id, { onDelete: 'cascade' }),
  member1Name: text('member1_name').notNull(),
  member2Name: text('member2_name').notNull(),
  pipelineStatus: text('pipeline_status').default('ready').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  errorMessage: text('error_message'),
  retryCount: integer('retry_count').default(0).notNull(),
  isPaid: boolean('is_paid').default(false).notNull(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  result: jsonb('result'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  packageId: text('package_id'),
  packageName: text('package_name'),
  churrAmount: integer('churr_amount').notNull(),
  bonusChurr: integer('bonus_churr').default(0).notNull(),
  nyangAmount: integer('nyang_amount').default(0).notNull(),
  price: integer('price').notNull(),
  status: text('status').default('pending').notNull(),
  pgTransactionId: text('pg_transaction_id'),
  pgProvider: text('pg_provider').default('toss').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
});

export const creditTransactions = pgTable('credit_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // 'earn' | 'spend'
  creditType: text('credit_type').notNull(), // 'churr' | 'nyang'
  amount: integer('amount').notNull(),
  balanceBefore: integer('balance_before').notNull(),
  balanceAfter: integer('balance_after').notNull(),
  reason: text('reason').notNull(),
  refDocId: text('ref_doc_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const creditPackages = pgTable('credit_packages', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  churr: integer('churr').notNull(),
  bonus: integer('bonus').default(0).notNull(),
  nyang: integer('nyang').default(0).notNull(),
  price: integer('price').notNull(),
  isBest: boolean('is_best').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// ============================================================
// Relations
// ============================================================

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  members: many(members),
  sajuResults: many(sajuResults),
  fortunes: many(fortunes),
  newYearReports: many(newYearReports),
  gunghap: many(gunghap),
  payments: many(payments),
  creditTransactions: many(creditTransactions),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const membersRelations = relations(members, ({ one, many }) => ({
  user: one(users, {
    fields: [members.userId],
    references: [users.id],
  }),
  sajuResult: one(sajuResults),
  fortunes: many(fortunes),
  newYearReports: many(newYearReports),
}));

export const sajuResultsRelations = relations(sajuResults, ({ one }) => ({
  member: one(members, {
    fields: [sajuResults.memberId],
    references: [members.id],
  }),
  user: one(users, {
    fields: [sajuResults.userId],
    references: [users.id],
  }),
}));

export const fortunesRelations = relations(fortunes, ({ one }) => ({
  member: one(members, {
    fields: [fortunes.memberId],
    references: [members.id],
  }),
  user: one(users, {
    fields: [fortunes.userId],
    references: [users.id],
  }),
}));

export const newYearReportsRelations = relations(newYearReports, ({ one }) => ({
  member: one(members, {
    fields: [newYearReports.memberId],
    references: [members.id],
  }),
  user: one(users, {
    fields: [newYearReports.userId],
    references: [users.id],
  }),
}));

export const gunghapRelations = relations(gunghap, ({ one }) => ({
  user: one(users, {
    fields: [gunghap.userId],
    references: [users.id],
  }),
  member1: one(members, {
    fields: [gunghap.member1Id],
    references: [members.id],
    relationName: 'gunghap_member1',
  }),
  member2: one(members, {
    fields: [gunghap.member2Id],
    references: [members.id],
    relationName: 'gunghap_member2',
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  user: one(users, {
    fields: [payments.userId],
    references: [users.id],
  }),
}));

export const creditTransactionsRelations = relations(creditTransactions, ({ one }) => ({
  user: one(users, {
    fields: [creditTransactions.userId],
    references: [users.id],
  }),
}));
