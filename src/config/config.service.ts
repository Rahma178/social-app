import { config } from 'dotenv';
import { resolve } from 'node:path';

const NODE_ENV = process.env.NODE_ENV!;

const envPath = {
  development: '.env.development',
  production: '.env.production',
}

config({ path: resolve(envPath[NODE_ENV as keyof typeof envPath]) as string });

export const PORT = +process.env.PORT!;
export const DB_URI = process.env.DB_URI!;
export const REDIS_URL = process.env.REDIS_URL!;
export const EMAIL = process.env.EMAIL!;
export const PASSWORD = process.env.PASSWORD!;
export const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY!;
export const ACCESS_TOKEN_SIGNATURE = process.env.ACCESS_TOKEN_SIGNATURE!;
export const REFRESH_TOKEN_SIGNATURE = process.env.REFRESH_TOKEN_SIGNATURE!;
export const AUDIANCE_GMAIL = process.env.AUDIANCE_GMAIL!;
export const FIREBASE_SERVICE_ACCOUNT_PATH = process.env.FIREBASE_SERVICE_ACCOUNT_PATH!;

export const AWS_REGION = process.env.AWS_REGION!;
export const AWS_BUCKET_NAME = process.env.AWS_BUCKET_NAME!;
export const AWS_SECRET_KEY = process.env.AWS_SECRET_KEY!;
export const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY!;