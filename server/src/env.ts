import 'dotenv/config';

const list = (v: string | undefined) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

export const env = {
  port: Number(process.env.PORT ?? 8787),
  corsOrigins: list(process.env.CORS_ORIGINS ?? 'http://localhost:5173'),
  supabaseUrl: process.env.SUPABASE_URL ?? '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? '',
  storeName: process.env.STORE_NAME ?? 'KARAIKUDI Heritage Gallery',
};

/** Without Supabase the API serves the bundled, clearly-marked sample catalogue read-only. */
export const databaseConfigured = () => Boolean(env.supabaseUrl && env.supabaseServiceKey);
export const paymentsConfigured = () => Boolean(env.razorpayKeyId && env.razorpayKeySecret);
