#!/usr/bin/env node

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL');
  process.exit(1);
}

// Extract project reference from Supabase URL
const urlObj = new URL(supabaseUrl);
const dbHost = urlObj.hostname;

console.log('📋 Connection Details:');
console.log(`  URL: ${supabaseUrl}`);
console.log(`  Host: ${dbHost}`);

const client = new Client({
  host: dbHost,
  database: 'postgres',
  user: 'postgres',
  password: serviceRoleKey,
  port: 6543,
  ssl: true,
});

async function runMigrations() {
  try {
    console.log('\n🔌 Connecting to Supabase...');
    await client.connect();
    console.log('✅ Connected\n');

    const migrationsDir = path.join(__dirname, '../supabase/migrations');
    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql') && !f.includes('run_all'))
      .sort();

    console.log(`📂 Found ${files.length} migration files\n`);

    for (const file of files) {
      console.log(`📄 Running ${file}...`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');

      try {
        const statements = sql
          .split(';')
          .map(s => s.trim())
          .filter(s => s.length > 0 && !s.startsWith('--'));

        let stmtCount = 0;
        for (const statement of statements) {
          try {
            await client.query(statement);
            stmtCount++;
          } catch (err) {
            if (!err.message.includes('already exists') &&
                !err.message.includes('duplicate') &&
                !err.message.includes('Undefined table')) {
              console.warn(`  ⚠️  ${err.message.split('\n')[0]}`);
            }
          }
        }

        console.log(`  ✅ ${file} (${stmtCount} statements)\n`);
      } catch (error) {
        console.error(`  ❌ Error: ${error.message}\n`);
        throw error;
      }
    }

    console.log('🌱 Seeding data...');
    const seedSql = fs.readFileSync(path.join(migrationsDir, '003_run_all.sql'), 'utf-8');
    const seedPart = seedSql.split('-- PART 2:')[1] || seedSql;
    const seedStatements = seedPart
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    let seedCount = 0;
    for (const statement of seedStatements) {
      try {
        const result = await client.query(statement);
        if (result && result.rowCount) {
          seedCount += result.rowCount;
        }
      } catch (err) {
        if (!err.message.includes('duplicate')) {
          console.warn(`  ⚠️  ${err.message.split('\n')[0]}`);
        }
      }
    }

    console.log(`  ✅ Seeded ${seedCount} records\n`);

    console.log('📊 Verification:');
    const tables = ['issues', 'reports', 'notifications', 'upvotes'];

    for (const table of tables) {
      const result = await client.query(`SELECT COUNT(*) as count FROM ${table}`);
      const count = result.rows[0]?.count || 0;
      console.log(`  ${table}: ${count} records`);
    }

    console.log('\n✅ All migrations completed successfully!\n');
    return true;
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Stack:', error.code);
    return false;
  } finally {
    await client.end();
  }
}

runMigrations().then(success => {
  process.exit(success ? 0 : 1);
});
