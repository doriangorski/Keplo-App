import { Pool } from '@neondatabase/serverless';
import ws from 'ws';
import { neonConfig } from '@neondatabase/serverless';

neonConfig.webSocketConstructor = ws;
neonConfig.useSecureWebSocket = true;
neonConfig.pipelineConnect = false;

const DEV_DATABASE_URL = process.env.DEV_DATABASE_URL;
const PROD_DATABASE_URL = process.env.DATABASE_URL;

if (!DEV_DATABASE_URL || !PROD_DATABASE_URL) {
  console.error('❌ Missing database URLs');
  console.log('DEV_DATABASE_URL:', DEV_DATABASE_URL ? '✓ Set' : '✗ Missing');
  console.log('DATABASE_URL:', PROD_DATABASE_URL ? '✓ Set' : '✗ Missing');
  process.exit(1);
}

const devPool = new Pool({ connectionString: DEV_DATABASE_URL });
const prodPool = new Pool({ connectionString: PROD_DATABASE_URL });

interface MigrationStats {
  table: string;
  devCount: number;
  prodCount: number;
  missing: number;
  migrated: number;
}

const stats: MigrationStats[] = [];

async function getRowCount(pool: Pool, table: string): Promise<number> {
  const result = await pool.query(`SELECT COUNT(*) FROM ${table}`);
  return parseInt(result.rows[0].count, 10);
}

async function getMissingIds(devPool: Pool, prodPool: Pool, table: string, idColumn: string = 'id'): Promise<any[]> {
  const devResult = await devPool.query(`SELECT ${idColumn} FROM ${table}`);
  const prodResult = await prodPool.query(`SELECT ${idColumn} FROM ${table}`);
  
  const prodIds = new Set(prodResult.rows.map(r => r[idColumn]));
  const missingIds = devResult.rows.filter(r => !prodIds.has(r[idColumn])).map(r => r[idColumn]);
  
  return missingIds;
}

async function migrateTable(
  devPool: Pool, 
  prodPool: Pool, 
  table: string, 
  idColumn: string = 'id',
  dryRun: boolean = true
): Promise<MigrationStats> {
  console.log(`\n📋 Processing table: ${table}`);
  
  const devCount = await getRowCount(devPool, table);
  const prodCount = await getRowCount(prodPool, table);
  const missingIds = await getMissingIds(devPool, prodPool, table, idColumn);
  
  console.log(`   Dev: ${devCount} rows | Prod: ${prodCount} rows | Missing: ${missingIds.length}`);
  
  let migrated = 0;
  let errors = 0;
  
  if (missingIds.length > 0 && !dryRun) {
    for (const id of missingIds) {
      try {
        const rowResult = await devPool.query(`SELECT * FROM ${table} WHERE ${idColumn} = $1`, [id]);
        if (rowResult.rows.length > 0) {
          const row = rowResult.rows[0];
          const columns = Object.keys(row);
          const values = Object.values(row).map(val => {
            if (val !== null && typeof val === 'object' && !(val instanceof Date)) {
              return JSON.stringify(val);
            }
            return val;
          });
          const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
          const columnsStr = columns.map(c => `"${c}"`).join(', ');
          
          await prodPool.query(
            `INSERT INTO ${table} (${columnsStr}) VALUES (${placeholders}) ON CONFLICT (${idColumn}) DO NOTHING`,
            values
          );
          migrated++;
        }
      } catch (error: any) {
        errors++;
        if (errors <= 5) {
          console.error(`   ❌ Error migrating ${table} id=${id}: ${error.message}`);
        } else if (errors === 6) {
          console.error(`   ... (suppressing further errors)`);
        }
      }
    }
    console.log(`   ✅ Migrated ${migrated} rows${errors > 0 ? ` (${errors} errors)` : ''}`);
  } else if (missingIds.length > 0) {
    console.log(`   🔍 Would migrate ${missingIds.length} rows (dry run)`);
    if (missingIds.length <= 10) {
      console.log(`   Missing IDs: ${missingIds.join(', ')}`);
    } else {
      console.log(`   First 10 missing IDs: ${missingIds.slice(0, 10).join(', ')}...`);
    }
  }
  
  return { table, devCount, prodCount, missing: missingIds.length, migrated };
}

async function resetSequence(pool: Pool, table: string, idColumn: string = 'id'): Promise<void> {
  try {
    const result = await pool.query(`SELECT MAX(${idColumn}) as max_id FROM ${table}`);
    const maxId = result.rows[0].max_id;
    if (maxId) {
      const sequenceName = `${table}_${idColumn}_seq`;
      await pool.query(`SELECT setval('${sequenceName}', $1, true)`, [maxId]);
      console.log(`   🔄 Reset sequence ${sequenceName} to ${maxId}`);
    }
  } catch (error: any) {
    console.log(`   ⚠️ Could not reset sequence for ${table}: ${error.message}`);
  }
}

async function runMigration(dryRun: boolean = true) {
  console.log('═══════════════════════════════════════════════════════════════');
  console.log(dryRun ? '🔍 DRY RUN MODE - No changes will be made' : '🚀 LIVE MODE - Data will be migrated');
  console.log('═══════════════════════════════════════════════════════════════');
  
  try {
    const devUrl = new URL(DEV_DATABASE_URL!);
    const prodUrl = new URL(PROD_DATABASE_URL!);
    console.log(`\n📊 Database Connections:`);
    console.log(`   Dev:  ${devUrl.host}`);
    console.log(`   Prod: ${prodUrl.host}`);
    
    if (devUrl.host === prodUrl.host) {
      console.error('\n❌ ERROR: Dev and Prod are the same database! Aborting.');
      process.exit(1);
    }
    
    const tables = [
      { name: 'users', idColumn: 'id' },
      { name: 'analyses', idColumn: 'id' },
      { name: 'design_briefs', idColumn: 'id' },
      { name: 'brief_elements', idColumn: 'id' },
      { name: 'creative_direction_history', idColumn: 'id' },
      { name: 'brief_feedback', idColumn: 'id' },
      { name: 'content_revisions', idColumn: 'id' },
      { name: 'token_purchases', idColumn: 'id' },
      { name: 'feedback_messages', idColumn: 'id' },
      { name: 'error_reports', idColumn: 'id' },
      { name: 'video_storyboards', idColumn: 'id' },
      { name: 'video_scenes', idColumn: 'id' },
      { name: 'team_members', idColumn: 'id' },
      { name: 'comment_authors', idColumn: 'id' },
      { name: 'brief_comments', idColumn: 'id' },
      { name: 'content_plan_assistant_requests', idColumn: 'id' },
    ];
    
    for (const { name, idColumn } of tables) {
      try {
        const stat = await migrateTable(devPool, prodPool, name, idColumn, dryRun);
        stats.push(stat);
      } catch (error: any) {
        console.log(`   ⚠️ Table ${name} skipped: ${error.message}`);
      }
    }
    
    if (!dryRun) {
      console.log('\n🔄 Resetting sequences...');
      for (const { name, idColumn } of tables) {
        if (idColumn === 'id') {
          await resetSequence(prodPool, name, idColumn);
        }
      }
    }
    
    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('📊 MIGRATION SUMMARY');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('Table                          | Dev   | Prod  | Missing | Migrated');
    console.log('-------------------------------|-------|-------|---------|----------');
    for (const s of stats) {
      const name = s.table.padEnd(30);
      const dev = s.devCount.toString().padStart(5);
      const prod = s.prodCount.toString().padStart(5);
      const missing = s.missing.toString().padStart(7);
      const migrated = s.migrated.toString().padStart(8);
      console.log(`${name} | ${dev} | ${prod} | ${missing} | ${migrated}`);
    }
    
    const totalMissing = stats.reduce((sum, s) => sum + s.missing, 0);
    const totalMigrated = stats.reduce((sum, s) => sum + s.migrated, 0);
    console.log('═══════════════════════════════════════════════════════════════');
    console.log(`Total missing: ${totalMissing} | Total migrated: ${totalMigrated}`);
    
    if (dryRun && totalMissing > 0) {
      console.log('\n💡 To perform the actual migration, run:');
      console.log('   npx tsx scripts/migrate-dev-to-prod.ts --live');
    }
    
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await devPool.end();
    await prodPool.end();
  }
}

const isLive = process.argv.includes('--live');
runMigration(!isLive);
