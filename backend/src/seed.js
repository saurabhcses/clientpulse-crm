import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function seed() {
  const schemaPath = path.join(__dirname, '..', 'schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  await pool.query(schemaSql);

  const adminHash = await bcrypt.hash('Demo@1234', 10);
  const viewerHash = await bcrypt.hash('Viewer@1234', 10);

  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES
       ('Saurabh Mishra (Admin)', 'demo@clientpulse.dev', $1, 'admin'),
       ('Team Viewer', 'viewer@clientpulse.dev', $2, 'viewer')
     ON CONFLICT (email) DO NOTHING`,
    [adminHash, viewerHash]
  );

  const { rows: existingClients } = await pool.query('SELECT COUNT(*)::int AS count FROM clients');
  if (existingClients[0].count === 0) {
    await pool.query(`
      INSERT INTO clients (company, contact_name, email, plan, status, monthly_value) VALUES
      ('FinScale Labs', 'Aarav Sharma', 'aarav@finscale.io', 'Enterprise', 'Active', 4200),
      ('Cartly Commerce', 'Elena Rostova', 'elena@cartly.co', 'Growth', 'Active', 1800),
      ('PixelCraft Studio', 'Marcus Chen', 'marcus@pixelcraft.dev', 'Growth', 'Active', 1500),
      ('NovaHealth AI', 'Priya Nair', 'priya@novahealth.ai', 'Enterprise', 'Onboarding', 3600),
      ('CloudDock Ops', 'Liam Patel', 'liam@clouddock.net', 'Starter', 'Active', 650),
      ('SwiftLogix', 'Rohan Verma', 'rohan@swiftlogix.in', 'Growth', 'Paused', 1200),
      ('MetricFlow', 'Hannah Kim', 'hannah@metricflow.io', 'Enterprise', 'Active', 4800),
      ('BrightEdu', 'Kabir Mehta', 'kabir@brightedu.org', 'Starter', 'Onboarding', 550)
    `);
  }

  await pool.query(`
    INSERT INTO monthly_revenue (month_label, revenue, sort_order) VALUES
      ('Jul', 9200, 1),
      ('Aug', 11400, 2),
      ('Sep', 12900, 3),
      ('Oct', 14300, 4),
      ('Nov', 16100, 5),
      ('Dec', 18300, 6)
    ON CONFLICT (month_label) DO NOTHING
  `);

  console.log('Database schema applied and seed data inserted.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
