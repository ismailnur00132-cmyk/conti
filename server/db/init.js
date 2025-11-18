/**
 * Database Initialization Script
 * Creates tables and initializes sample data for BTC-R Scheduling System
 */

const pool = require('./connection');
const fs = require('fs');
const path = require('path');

async function initializeDatabase() {
  try {
    console.log('🚀 Initializing BTC-R Scheduling Database...');

    // Read and execute schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Split by semicolons and execute each statement
    const statements = schema.split(';').filter(stmt => stmt.trim());

    for (const statement of statements) {
      if (statement.trim()) {
        await pool.query(statement);
      }
    }

    console.log('✅ Database tables created successfully');

    // Insert sample data if tables are empty
    await insertSampleData();

    console.log('✅ Database initialization complete');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

async function insertSampleData() {
  try {
    // Check if staff already exists
    const staffCheck = await pool.query('SELECT COUNT(*) FROM staff');
    if (staffCheck.rows[0].count > 0) {
      console.log('📊 Database already contains data. Skipping sample data insertion.');
      return;
    }

    console.log('📋 Inserting sample data...');

    // Insert staff members
    const staffMembers = [
      // Tier 1: Level 1 Case Managers
      { name: 'Aisha Aden', tier: 1, qualifications: 'Certified Case Manager' },
      { name: 'Andrew Browns', tier: 1, qualifications: 'Certified Case Manager' },
      { name: 'Job Esekhade', tier: 1, qualifications: 'Certified Case Manager' },
      { name: 'Maryan Abdi', tier: 1, qualifications: 'Certified Case Manager' },
      { name: 'Mia Geelhoed', tier: 1, qualifications: 'Certified Case Manager' },
      { name: 'Prudence Nyamayaro', tier: 1, qualifications: 'Certified Case Manager' },

      // Tier 3: Assistant Manager
      { name: 'Safia Abu', tier: 3, qualifications: 'Assistant Manager' },

      // Tier 4-5: Level 2 O&D
      { name: 'Abdi Malik Adow', tier: 4, qualifications: 'O&D Specialist' },
      { name: 'Abdirahim Adow', tier: 4, qualifications: 'O&D Specialist' },
      { name: 'Abdirahman Abdi', tier: 4, qualifications: 'O&D Specialist' },
      { name: 'Adam Sheikh', tier: 4, qualifications: 'O&D Specialist' },
      { name: 'Ismail Nur', tier: 5, qualifications: 'O&D Specialist' },
      { name: 'Mohamed Al Jaali', tier: 5, qualifications: 'O&D Specialist' },
      { name: 'Sabriin Kamal', tier: 5, qualifications: 'O&D Specialist' },

      // Tier 6-8: 1v1 Therapists
      { name: 'Abdirahman Mohamed', tier: 6, qualifications: 'Behavioral Therapist' },
      { name: 'Ayan Bedri', tier: 6, qualifications: 'Behavioral Therapist' },
      { name: 'Hana Adane', tier: 6, qualifications: 'Behavioral Therapist' },
      { name: 'Mahmoud Weli', tier: 7, qualifications: 'Behavioral Therapist' },
      { name: 'Maria Ndawula', tier: 7, qualifications: 'Behavioral Therapist' },
      { name: 'Mohamed Mohamed', tier: 7, qualifications: 'Behavioral Therapist, Weekend Backup' },
      { name: 'Sabrin Ali', tier: 8, qualifications: 'Behavioral Therapist' },
      { name: 'Sulekha Mohamed', tier: 8, qualifications: 'Behavioral Therapist' },

      // Tier 9: Telehealth CM
      { name: 'Amina Araye', tier: 9, qualifications: 'Telehealth Case Manager' },

      // Tier 10: Center Manager (Emergency Only)
      { name: 'Nora Ahmed CM', tier: 10, qualifications: 'Center Manager - Emergency Only', notes: 'Should NOT appear in regular schedules' }
    ];

    for (const staff of staffMembers) {
      await pool.query(
        `INSERT INTO staff (name, tier, qualifications, notes, target_weekly_hours)
         VALUES ($1, $2, $3, $4, $5)`,
        [staff.name, staff.tier, staff.qualifications, staff.notes || '', 40]
      );
    }

    console.log(`✅ Inserted ${staffMembers.length} staff members`);

    // Insert sample clients
    const clients = [
      { name: 'Istahil Ali', school_affiliation: 'Lincoln High' },
      { name: 'Nassib Beyle', school_affiliation: 'Lincoln High' },
      { name: 'Ahmed Hassan', school_affiliation: 'Wilson Middle' },
      { name: 'Farah Osman', school_affiliation: 'Wilson Middle' },
      { name: 'Kadir Ibrahim', school_affiliation: 'Jefferson Elementary' },
      { name: 'Leila Ahmed', school_affiliation: 'Jefferson Elementary' },
      { name: 'Mohamed Ali', school_affiliation: 'Lincoln High' },
      { name: 'Noor Hassan', school_affiliation: 'Wilson Middle' },
      { name: 'Omar Ahmed', school_affiliation: 'Jefferson Elementary' },
      { name: 'Samira Hassan', school_affiliation: 'Lincoln High' },
      { name: 'Tariq Ibrahim', school_affiliation: 'Wilson Middle' },
      { name: 'Yasmin Osman', school_affiliation: 'Jefferson Elementary' },
      { name: 'Zahra Hassan', school_affiliation: 'Lincoln High' },
      { name: 'Ali Abdi', school_affiliation: 'Wilson Middle' }
    ];

    for (const client of clients) {
      await pool.query(
        `INSERT INTO clients (name, weekly_hour_target, od_hours_needed, school_affiliation)
         VALUES ($1, $2, $3, $4)`,
        [client.name, 6, 6, client.school_affiliation]
      );
    }

    console.log(`✅ Inserted ${clients.length} clients`);
  } catch (error) {
    console.error('Error inserting sample data:', error);
    throw error;
  }
}

// Run initialization
initializeDatabase();
