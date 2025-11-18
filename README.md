# BTC-R Scheduling System

A comprehensive scheduling web application for **Behavioral Therapy Center - Residential (BTC-R)** serving 14 clients with 23 staff members.

## 🎯 Overview

This system manages complex scheduling requirements with strict business rules including:
- **Max 4 hours per client per staff member per day**
- **Everyone ends at 6:00 PM**
- **O&D Priority ordering** (Level 1 CMs → Assistant Manager → Level 2 O&D → Telehealth CM → 1v1 Therapists → Emergency)
- **Break requirements and coverage**
- **Automatic validation** of all constraints

## 📋 Features

### Core Features
- ✅ **Staff Management** - CRUD operations for 23 staff members across 6 tiers
- ✅ **Client Management** - Manage 14 clients with targets and O&D requirements
- ✅ **Weekly Schedule Builder** - Intuitive UI for creating schedules
- ✅ **Business Rule Validation** - Automatic validation against all 7 critical rules
- ✅ **Conflict Detection** - Real-time error and warning alerts
- ✅ **Reporting Dashboard** - Weekly summaries, staff hours, client coverage
- ✅ **PDF Export** - Generate printable weekly schedules

### Technical Stack
- **Frontend:** React 18 with modern CSS
- **Backend:** Node.js + Express
- **Database:** PostgreSQL
- **Export:** PDF generation with pdfkit
- **Dates:** date-fns for date manipulation

## 🚀 Quick Start

### Prerequisites
- Node.js 14+ and npm
- PostgreSQL 12+ (running locally or remote)
- 8GB+ RAM recommended

### Installation

1. **Clone and setup**
```bash
cd /home/user/conti
npm run install-all
```

2. **Configure environment**
```bash
# Copy example env file
cp .env.example .env

# Edit .env with your database credentials
nano .env
```

3. **Initialize database**
```bash
cd server
node db/init.js
```

4. **Start development servers**
```bash
npm run dev
```

This will start:
- Backend API on http://localhost:5000
- Frontend on http://localhost:3000

## 📁 Project Structure

```
btc-r-scheduling-system/
├── server/
│   ├── db/
│   │   ├── connection.js      # Database connection config
│   │   ├── schema.sql         # Table definitions
│   │   └── init.js            # Database initialization
│   ├── validators/
│   │   └── businessRules.js   # All business rule validators
│   ├── routes/
│   │   ├── staff.js           # Staff CRUD endpoints
│   │   ├── clients.js         # Client CRUD endpoints
│   │   ├── schedule.js        # Schedule entry endpoints
│   │   ├── validation.js      # Validation endpoints
│   │   └── reports.js         # Reporting endpoints
│   ├── package.json
│   └── index.js               # Express server setup
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── App.js         # Main app component
│   │   │   ├── StaffManagement.js
│   │   │   ├── ClientManagement.js
│   │   │   ├── ScheduleBuilder.js
│   │   │   ├── ValidationDashboard.js
│   │   │   └── ReportDashboard.js
│   │   ├── styles/
│   │   │   ├── App.css
│   │   │   ├── Management.css
│   │   │   ├── Schedule.css
│   │   │   └── Dashboard.css
│   │   ├── public/
│   │   │   └── index.html
│   │   └── index.js
│   └── package.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 🎓 Business Rules

### Rule 1: Maximum 4 Hours Per Client
No staff member can work more than 4 hours with the same client in one day.
- **Status:** ENFORCED (prevents save)
- **Validation:** On schedule entry creation/update

### Rule 2: Everyone Ends at 6:00 PM
Every staff member must leave at 6:00 PM, regardless of shift length.
- **Status:** ENFORCED (prevents save)
- **Validation:** On schedule entry creation/update

### Rule 3: O&D Priority Order
When assigning O&D, follow this strict priority:
1. Level 1 Case Managers (6 staff)
2. Assistant Manager (Safia Abu)
3. Level 2 O&D (7 staff)
4. Telehealth CM (Amina Araye)
5. 1v1 Therapists (8 staff)
6. Nora Ahmed CM (EMERGENCY ONLY)

- **Status:** MONITORED (warns but allows)
- **Validation:** On schedule review/validation

### Rule 4: 2:00 PM Break & Client Switch
2:00 PM is the universal break and client switch time.
- **Status:** SUGGESTED (guides user)
- **Timing:** For 8-hour shifts with 2 clients

### Rule 5: O&D Delivers Full 6 Hours (Net)
Schedule O&D for 7-7.5 hours to net exactly 6 hours after breaks.
- **Formula:** Net Hours = Scheduled Hours - Own Break - Coverage Break
- **Status:** MONITORED (warns if not optimal)
- **Calculation:** Automatic

### Rule 6: Break Requirements
- **4 hours worked:** No break required
- **5-6 hours worked:** 30-minute break required
- **7-8 hours worked:** 40-minute break required
- **Status:** ENFORCED (prevents save)
- **Standard timing:** 2:00-2:30 PM or 2:00-2:40 PM

### Rule 7: Nora Should Almost Never Appear
Nora Ahmed CM is the Center Manager and should ONLY be used for emergencies.
- **Status:** ALERT (warns each occurrence)
- **Monitoring:** Weekly count tracked
- **Alert threshold:** >1 usage per week indicates understaffing

## 📊 Data Structure

### Staff Entity
```javascript
{
  id: UUID,
  name: "Staff Name",
  tier: 1-10,              // Priority tier
  work_days: "Mon,Tue,...",
  target_weekly_hours: 40,
  qualifications: "...",
  notes: "...",
  active: true
}
```

### Client Entity
```javascript
{
  id: UUID,
  name: "Client Name",
  primary_therapist_id: UUID,
  weekly_hour_target: 6,
  od_hours_needed: 6,
  school_affiliation: "...",
  notes: "...",
  active: true
}
```

### Schedule Entry Entity
```javascript
{
  id: UUID,
  staff_id: UUID,
  client_id: UUID,
  date: "2025-11-18",
  start_time: "10:00",
  end_time: "18:00",
  role: "1v1|O&D|Break Coverage",
  scheduled_hours: 8.0,
  net_od_hours: 6.0,       // For O&D role
  break_start_time: "14:00",
  break_end_time: "14:40",
  notes: "..."
}
```

## 🔧 API Endpoints

### Staff Management
```
GET    /api/staff              # List all staff
GET    /api/staff/:id          # Get specific staff
POST   /api/staff              # Create staff
PUT    /api/staff/:id          # Update staff
DELETE /api/staff/:id          # Delete staff (soft)
GET    /api/staff/tier/:tier   # Get staff by tier
```

### Client Management
```
GET    /api/clients            # List all clients
GET    /api/clients/:id        # Get specific client
POST   /api/clients            # Create client
PUT    /api/clients/:id        # Update client
DELETE /api/clients/:id        # Delete client (soft)
```

### Schedule Management
```
GET    /api/schedule/week/:date        # Get week schedule
GET    /api/schedule/date/:date        # Get day schedule
POST   /api/schedule                    # Create entry
PUT    /api/schedule/:id                # Update entry
DELETE /api/schedule/:id                # Delete entry
```

### Validation
```
POST   /api/validation/week             # Validate entire week
POST   /api/validation/entry             # Validate single entry
GET    /api/validation/date/:date        # Validate single day
```

### Reports
```
GET    /api/reports/weekly/:date        # Weekly summary
POST   /api/reports/pdf/weekly          # Generate PDF
GET    /api/reports/staff-hours/:date   # Staff hours summary
GET    /api/reports/client-coverage/:date  # Client coverage summary
```

## 🧪 Testing

### Sample Data
The system includes 23 staff members and 14 clients ready for scheduling:

**Staff Tiers:**
- Tier 1: Aisha Aden, Andrew Browns, Job Esekhade, Maryan Abdi, Mia Geelhoed, Prudence Nyamayaro
- Tier 3: Safia Abu
- Tier 4-5: 7 Level 2 O&D specialists
- Tier 6-8: 8 1v1 Therapists
- Tier 9: Amina Araye (Telehealth)
- Tier 10: Nora Ahmed CM (Emergency)

**Clients:**
- 14 clients with 6-hour weekly therapy targets
- 6-hour O&D requirements per week
- School affiliations tracked

### Test Scenarios

1. **Monday Full Schedule**
   - All 14 clients with primary therapist assignments
   - O&D coverage for each client
   - Break coverage validation

2. **4-Hour Rule Testing**
   - Assign 4+ hours of same staff with same client
   - System should prevent or warn
   - Suggest client switch at 2 PM

3. **End-Time Validation**
   - Try creating entry not ending at 6 PM
   - System should prevent save

4. **O&D Priority Testing**
   - Assign O&D to Level 2 when Level 1 available
   - System should warn but allow
   - Recommendation to reassign

5. **Break Coverage Testing**
   - Create 8-hour shift without break
   - System should prevent save
   - Require break definition

## 📈 Deployment

### Production Setup

1. **Install dependencies**
```bash
npm run install-all
```

2. **Build frontend**
```bash
cd client
npm run build
```

3. **Set production environment**
```bash
# Edit .env
NODE_ENV=production
DB_HOST=production-db-host
DB_PASSWORD=secure-password
```

4. **Initialize database**
```bash
cd server
node db/init.js
```

5. **Start server**
```bash
cd server
npm start
```

### Docker (Optional)
```bash
docker-compose up -d
```

## 🔐 Security Notes

- All input is validated server-side
- Database queries use parameterized statements
- Soft deletes prevent accidental data loss
- No sensitive data in logs
- CORS enabled (configure for production)

## 📞 Support & Troubleshooting

### Database Connection Issues
```
Error: connect ECONNREFUSED 127.0.0.1:5432
→ Ensure PostgreSQL is running
→ Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD in .env
```

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
→ Change PORT in .env or kill existing process
```

### CORS Errors
```
Error: Access to XMLHttpRequest blocked by CORS
→ Check REACT_APP_API_URL matches server PORT
→ Verify server CORS configuration
```

## 📝 License

Proprietary - Behavioral Therapy Center - Residential

## 👥 Contact

For questions or support, contact BTC-R Administration.

---

**Version:** 1.0.0
**Last Updated:** 2025-11-18
**Status:** Production Ready
