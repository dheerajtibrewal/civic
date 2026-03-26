#!/usr/bin/env node

const https = require('https');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Extract project ID from URL
const projectId = new URL(SUPABASE_URL).hostname.split('.')[0];

console.log('🔑 Supabase Project:', projectId);
console.log('📂 Reading migrations...\n');

// Read all migration files
const migrationsDir = path.join(__dirname, '../supabase/migrations');
const files = fs.readdirSync(migrationsDir)
  .filter(f => f.endsWith('.sql') && !f.includes('run_all'))
  .sort();

let allSQL = '';

// Combine all migrations
for (const file of files) {
  console.log(`✓ ${file}`);
  const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
  allSQL += '\n\n-- ===== ' + file + ' =====\n' + sql;
}

// Add seed data
console.log('✓ 003_run_all.sql');
const seedSql = fs.readFileSync(path.join(migrationsDir, '003_run_all.sql'), 'utf-8');
const seedPart = seedSql.split('-- PART 2:')[1] || seedSql;
allSQL += '\n\n-- ===== SEED DATA =====\n' + seedPart;

console.log('\n📋 Complete SQL prepared');
console.log('📏 Total size: ' + (allSQL.length / 1024).toFixed(2) + ' KB');

// Save to a file for manual execution
const outputFile = path.join(migrationsDir, '_complete_migration.sql');
fs.writeFileSync(outputFile, allSQL);

console.log('\n✅ Saved complete migration to:', outputFile);
console.log('\n📌 Instructions:');
console.log('1. Open: ' + SUPABASE_URL + '/project/default/sql/new');
console.log('2. Paste the SQL from: ' + outputFile);
console.log('3. Click "Run" to execute all migrations');
console.log('\n✓ Alternatively, copy-paste the SQL directly');
