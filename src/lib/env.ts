import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z
    .string()
    .default('postgresql://postgres:postgres@localhost:5432/ai_calling_system'),
  PORT: z.coerce.number().default(4050),
  APP_URL: z.string().default('http://localhost:4050'),

  // Safe mode flag - when true, no actual SMS sent and no actual Google Calendar modifications made
  DRY_RUN: z
    .string()
    .default('true')
    .transform((val) => val === 'true' || val === '1'),

  // Vapi
  VAPI_API_KEY: z.string().optional().default('vapi_test_key'),
  VAPI_WEBHOOK_SECRET: z
    .string()
    .optional()
    .default(process.env.NODE_ENV === 'production' ? '' : 'vapi_test_secret'),
  CABINET_ASSISTANT_ID: z.string().default('97808c43-384a-4f40-a8dd-9149ba4988f5'),
  BATIMENT_ASSISTANT_ID: z.string().default('38a56410-a3b6-49d5-96f1-8cd572b3f81c'),

  // Twilio
  TWILIO_ACCOUNT_SID: z.string().optional().default('AC_mock_twilio_account_sid'),
  TWILIO_AUTH_TOKEN: z.string().optional().default('mock_twilio_auth_token'),
  TWILIO_PHONE_NUMBER: z.string().default('+33939033663'),

  // Business Phone Numbers
  CABINET_INBOUND_PHONE: z.string().default('+33939033663'),
  BATIMENT_OUTBOUND_PHONE: z.string().default('+33939036462'),
  NURSE_ALERT_PHONE_NUMBER: z.string().default('+33612857915'),
  BATIMENT_ALERT_PHONE_NUMBER: z.string().default('+33612857915'),

  // Google Calendar
  GOOGLE_SERVICE_ACCOUNT_EMAIL: z.string().optional().default('service-account@test.iam.gserviceaccount.com'),
  GOOGLE_PRIVATE_KEY: z.string().optional().default(''),
  CABINET_CALENDAR_ID: z.string().default('monaldi2b@gmail.com'),
  TIMEZONE: z.string().default('Europe/Paris'),

  // OpenAI
  OPENAI_API_KEY: z.string().optional().default('sk-mock-openai-key'),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  OPENAI_LIVE_MODEL: z.string().min(1).default('gpt-live-1.2'),
  OPENAI_LIVE_VOICE: z.string().trim().optional().transform((voice) => voice || 'brise'),
  OPENAI_PLUMBER_VOICE: z.string().trim().optional().transform((voice) => voice || 'sillage'),
  OPENAI_LIVE_BACKEND_MODEL: z.string().min(1).default('gpt-5.6-terra'),

  // Provider Overrides (Native vs External)
  CALENDAR_PROVIDER: z.enum(['internal', 'google']).default('internal'),
  FORM_PROVIDER: z.enum(['internal', 'jotform']).default('internal'),
  JOTFORM_FORM_URL: z.string().optional().default('https://form.jotform.com/260714775432055'),

  // Better Auth
  BETTER_AUTH_SECRET: z.string().optional().default('ai_calling_system_secure_better_auth_secret_2026_xyz987'),
  BETTER_AUTH_URL: z.string().optional().default('http://localhost:4050'),

  // Internal Dashboard
  DASHBOARD_PASSWORD: z.string().optional().default('admin123'),

  // Stripe Payments
  STRIPE_SECRET_KEY: z.string().optional().default(''),
  STRIPE_PUBLISHABLE_KEY: z.string().optional().default(''),
  STRIPE_WEBHOOK_SECRET: z.string().optional().default(''),
  STRIPE_PRICE_STARTER_MONTHLY: z.string().optional().default(''),
  STRIPE_PRICE_STARTER_ANNUAL: z.string().optional().default(''),
  STRIPE_PRICE_PRO_MONTHLY: z.string().optional().default(''),
  STRIPE_PRICE_PRO_ANNUAL: z.string().optional().default(''),
  STRIPE_PRICE_ENTERPRISE_MONTHLY: z.string().optional().default(''),
  STRIPE_PRICE_ENTERPRISE_ANNUAL: z.string().optional().default(''),
});

export type Env = z.infer<typeof envSchema>;

let parsedEnv: Env;
try {
  parsedEnv = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    const formatted = error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    console.warn(`⚠️ Environment variable warnings:\n${formatted}`);
  }
  // Provide safe defaults in non-production
  parsedEnv = envSchema.parse({
    NODE_ENV: process.env.NODE_ENV || 'development',
    DRY_RUN: 'true',
  });
}

export const env = parsedEnv;
