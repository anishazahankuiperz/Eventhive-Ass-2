import { Pool } from 'pg';
import { env } from './env.js';

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DATABASE_URL.includes('sslmode=require')
    ? { rejectUnauthorized: false }
    : undefined,
});

pool.on('error', (err: Error) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

export const connectDB = async (): Promise<void> => {
  const client = await pool.connect();
  try {
    const result = await client.query<{ current_time: Date }>(
      'SELECT NOW() AS current_time'
    );
    console.log(
      `PostgreSQL connected successfully at ${result.rows[0].current_time.toISOString()}`
    );
  } finally {
    client.release();
  }
};
