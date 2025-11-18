# BTC-R Business Rules & Implementation Guide

## Overview

This document details all 7 critical business rules that govern BTC-R scheduling. Each rule is non-negotiable and designed to ensure quality care, staff wellbeing, and operational efficiency.

## Staff Roster (23 Total)

### TIER 1: Level 1 Case Managers (6 staff) - O&D FIRST PRIORITY
- Aisha Aden
- Andrew Browns
- Job Esekhade (Only Level 1 CM on Sundays)
- Maryan Abdi
- Mia Geelhoed
- Prudence Nyamayaro

### TIER 2: Assistant Manager - O&D SECOND PRIORITY
- Safia Abu

### TIER 3-4: Level 2 O&D (7 staff) - O&D THIRD PRIORITY
- Abdi Malik Adow
- Abdirahim Adow
- Abdirahman Abdi
- Adam Sheikh
- Ismail Nur
- Mohamed Al Jaali
- Sabriin Kamal

### TIER 5: 1v1 Therapists (8 staff)
- Abdirahman Mohamed
- Ayan Bedri
- Hana Adane
- Mahmoud Weli
- Maria Ndawula
- Mohamed Mohamed (Weekend backup)
- Sabrin Ali
- Sulekha Mohamed / Sulekha Hussen

### TIER 6: Telehealth CM - O&D FOURTH PRIORITY
- Amina Araye (BTC-B) [Limited O&D capacity due to telehealth]

### TIER 7: Center Manager - EMERGENCY ONLY
- Nora Ahmed CM [Should NEVER appear in regular schedules]

---

## Rule 1: Maximum 4 Hours Per Client

**Statement:** No staff member can work more than 4 hours with the same client in one day.

**Why:**
- Prevents burnout for staff
- Enables client exposure to multiple therapists (generalization principle)
- Ensures variety in daily work
- Supports team dynamics

**Implementation:**

For staff working different shift lengths:

```
8-hour staff:     4 hrs Client A → 4 hrs Client B (different clients)
6-hour staff:     4 hrs Client A → 2 hrs Client B OR other roles
4-hour staff:     4 hrs Client A (only one client, within limit)
```

**Validation:**
- When creating/updating schedule entry, check all entries for same staff+client+date
- Sum total hours with that client for that day
- If total > 4 hours, **PREVENT SAVE** and show error
- Display clear recommendation to switch clients

**Example Error Message:**
```
❌ 4-HOUR VIOLATION
Hana Adane exceeds 4-hour limit with Istahil Ali on 2025-11-18
(Total: 4.5 hours)

💡 Recommendation: Assign different client for the second time block
```

**Testing:**
- Try assigning 4.5 hours with same client → Should fail
- Split into 4 hours + 0.5 hours different client → Should pass
- Monitor in weekly reports

---

## Rule 2: Everyone Ends at 6:00 PM

**Statement:** Every staff member must leave at 6:00 PM, regardless of shift length.

**Why:**
- Unified operations and handoff time
- Legal compliance and labor regulations
- Easy shift transitions
- Clean schedule boundaries

**Implementation:**

Calculate backwards from 6 PM (18:00):

```
8-hour shifts:  10:00 AM - 6:00 PM
6-hour shifts:  12:00 PM - 6:00 PM
4-hour shifts:   2:00 PM - 6:00 PM
O&D (7-7.5hr):  10:50 AM - 6:00 PM or 11:00 AM - 6:00 PM
```

**Validation:**
- ALL schedule entries must have `end_time` = "18:00"
- When creating entry, **PREVENT SAVE** if end_time ≠ 18:00
- Show error: "All shifts must end at 6:00 PM"

**Special Cases:**
- Sunday: 4 staff only (shortest shifts)
- Saturday: Reduced staff (11 AM - 5 PM, not 6 PM!)

**Example:**
```
✅ VALID:
Staff A: 10:00 AM - 6:00 PM (8 hours)
Staff B: 12:00 PM - 6:00 PM (6 hours)
Staff C: 2:00 PM - 6:00 PM (4 hours)

❌ INVALID:
Staff D: 10:00 AM - 5:00 PM (ends at 5 PM)
→ Must adjust to 6:00 PM end time
```

**Testing:**
- Try creating entry with different end times
- All should be rejected except 18:00
- Verify Saturday rules are different

---

## Rule 3: O&D Priority Order (RIGID)

**Statement:** When assigning O&D (Observation & Documentation), NEVER skip a tier unless fully justified.

**Priority Order:**

1. **Level 1 Case Managers** (6 staff) - HIGHEST PRIORITY
   - Aisha, Andrew, Job, Maryan, Mia, Prudence
   - Most qualified for O&D
   - Always offer first

2. **Assistant Manager** (Safia Abu) - SECOND PRIORITY
   - Backup if all Level 1 unavailable

3. **Level 2 O&D Staff** (7 staff) - THIRD PRIORITY
   - Abdi Malik, Abdirahim, Abdirahman, Adam, Ismail, Mohamed Al Jaali, Sabriin
   - Dedicated O&D specialists
   - Use only if Levels 1-2 unavailable

4. **Telehealth CM** (Amina Araye) - FOURTH PRIORITY
   - Very limited availability
   - Only use if absolutely necessary
   - Limited O&D capacity due to telehealth duties

5. **1v1 Therapists** (8 staff) - AVOID IF POSSIBLE
   - Abdirahman, Ayan, Hana, Mahmoud, Maria, Mohamed, Sabrin, Sulekha
   - Needed for primary therapy
   - Only assign O&D if no other options

6. **Nora Ahmed CM** - EMERGENCY ONLY
   - **🚨 RED FLAG:** Should almost never appear
   - Only use if all others truly unavailable
   - Indicates understaffing issue

**Implementation:**

When assigning O&D:

```javascript
// Check availability in priority order
let odAssigned = false;

for (const tier of [1, 2, 3, 4, 5, 6, 7]) {
  const availableStaff = getAvailableStaffByTier(tier);
  if (availableStaff.length > 0) {
    assignOD(availableStaff[0]);
    odAssigned = true;
    break;
  }
}

// If still not assigned and tier > 3, WARN USER
if (!odAssigned || assignedTier > 3) {
  showWarning("Higher priority staff available for O&D");
}
```

**Validation:**
- When creating O&D entry, check if higher-priority staff are available
- If yes, show **WARNING** (not error) suggesting reassignment
- Allow user to proceed but with clear alert

**Example Warning:**
```
⚠️ O&D PRIORITY WARNING
O&D assigned to Hana Adane (1v1 Therapist, Priority 5)
But higher priority staff available:
  - Aisha Aden (Level 1 CM, Priority 1)
  - Maryan Abdi (Level 1 CM, Priority 1)

💡 Recommendation: Consider reassigning to higher-tier staff
```

**Special Cases:**
- Job Esekhade is only Level 1 CM on Sundays (plan accordingly)
- Amina Araye has limited capacity (telehealth commitments)

**Testing:**
- Assign O&D to Level 2 when Level 1 available → Should warn
- Assign to therapist when managers available → Should warn
- System should suggest better options

---

## Rule 4: 2:00 PM Break & Client Switch

**Statement:** 2:00 PM is the UNIVERSAL break/switch time.

**Why:**
- Midpoint of 8-hour shift (10 AM - 6 PM)
- Consistent for all staff
- Enables client rotation
- Allows break coverage transitions

**When 2:00 PM is Used:**
- Staff take their breaks (30-40 min depending on shift)
- Clients rotate to new therapists
- O&D might switch roles (break coverage)
- Coverage transitions activate

**Example Daily Schedule:**

```
CLIENT: Istahil Ali
  10:00-2:00 PM (4 hours)
    Primary 1v1: Hana Adane
    O&D Observing: Andrew Browns

  2:00-2:40 PM (40 min break)
    Hana takes break
    Andrew Browns (O&D) becomes acting 1v1
    Covers client interaction

  2:40-6:00 PM (3 hours 20 min)
    Secondary 1v1: Different therapist (e.g., Ayan Bedri)
    O&D continues: Andrew Browns resumes observation

Total therapist hours for client:
  - Hana: 4 hours
  - Ayan: 3.33 hours
  - Total: 7.33 hours (within norms)
```

**Client Perspective:**
```
Morning (4 hours):      Therapy with Therapist A
Midday (40 min):        Brief transition, different support person
Afternoon (3+ hours):   Therapy with Therapist B

Benefits:
- Exposure to 2+ therapists
- Generalization opportunities
- Prevents monotony
- Team-based approach
```

**Implementation:**
- Suggest 2:00 PM as break time in UI
- Allow custom times if needed (with reason)
- Indicate 2:00 PM in reports as "standard"
- Automate break start times

**Testing:**
- Create 8-hour shifts with 2:00 PM break
- Verify schedule shows client switches
- Check break coverage assignment

---

## Rule 5: O&D Delivers Full 6 Hours (Net, Not Scheduled)

**Statement:** O&D must be scheduled for 7-7.5 hours to NET exactly 6 hours after breaks.

**The Problem:**
If you schedule O&D for 6 hours, they only deliver ~4.5 hours O&D time because:
- They take their own break (30-40 min)
- They cover staff breaks (30-40 min)
- Net time = 6 hours - 40 min own - 40 min coverage = 4.4 hours ❌ SHORT!

**The Solution:**
Schedule O&D for 7-7.5 hours to NET exactly 6 hours.

**Formula:**
```
Net O&D Hours = Scheduled Hours - Own Break Time - Break Coverage Time

Example:
O&D scheduled:        7 hours 20 minutes (7:20)
- Own break:           40 minutes
- Covering 1v1 break:  40 minutes
= Net O&D:             6 hours ✓
```

**Calculation Logic:**
```javascript
function calculateNetODHours(scheduledHours, ownBreakMinutes, coverageBreakMinutes) {
  const totalBreakMinutes = ownBreakMinutes + coverageBreakMinutes;
  const netHours = scheduledHours - (totalBreakMinutes / 60);
  return netHours;
}

// Example
const scheduled = 7.33; // 7 hours 20 min
const ownBreak = 40;
const coverageBreak = 40;
const net = calculateNetODHours(scheduled, ownBreak, coverageBreak);
console.log(net); // 6.0 ✓
```

**Start Times for Different Scenarios:**

For 8-hour 1v1 (10 AM - 6 PM):
- O&D start: **10:50 AM**
- Ends: 6:00 PM
- Scheduled: 7 hours 10 min
- Net: ~6 hours ✓

For 6-hour 1v1 (12 PM - 6 PM):
- O&D start: **11:00 AM**
- Ends: 6:00 PM
- Scheduled: 7 hours
- Net: ~6 hours ✓

**Validation:**
- When creating O&D entry, calculate net hours
- If net hours < 6, show **WARNING**:
  ```
  ⚠️ O&D HOURS WARNING
  O&D scheduled for 6.5 hours nets only 5.7 hours
  (after 40-min own break + 40-min coverage break)

  💡 Recommendation: Extend to 7-7.5 hours
  Suggest: Start at 10:50 AM (nets 6 hours)
  ```
- Allow user to proceed but highlight concern

**Tracking:**
- Display both "Scheduled" and "Net" hours in UI
- Report on "Net O&D delivery" weekly
- Verify clients get full 6 hours O&D per week

**Testing:**
- Schedule O&D for 6 hours → Should warn
- Schedule for 7.5 hours → Should confirm as optimal
- Verify break times affect net calculation
- Check weekly O&D totals

---

## Rule 6: Break Requirements

**Statement:** Staff require breaks based on shift length.

**Break Schedule by Hours Worked:**

```
0-4 hours worked    → No break required
5-6 hours worked    → 30-minute break required
7-8 hours worked    → 40-minute break required
```

**Break Timing:**
- **Standard:** 2:00-2:30 PM (30 min) or 2:00-2:40 PM (40 min)
- **Custom:** Can be different if documented

**Break Coverage:**
- Someone must be with client during break
- Typically the O&D person (who becomes acting therapist)
- Or a different therapist if O&D not available

**Examples:**

```
✅ 8-hour shift (10 AM - 6 PM):
   10:00-2:00 PM    Client A (4 hours)
   2:00-2:40 PM     BREAK (O&D covers) (40 min)
   2:40-6:00 PM     Client B (3 hours 20 min)
   ✓ 40-min break required and provided

✅ 6-hour shift (12 PM - 6 PM):
   12:00-2:00 PM    Client A (2 hours)
   2:00-2:30 PM     BREAK (30 min)
   2:30-6:00 PM     Client B (3 hours 30 min)
   ✓ 30-min break required and provided

❌ 7-hour shift without break:
   10:00 AM - 5:00 PM (7 hours)
   ✗ 40-min break REQUIRED
   System prevents save: "7-hour shift requires 40-min break"
```

**Implementation:**

1. Calculate total hours from start_time to end_time
2. If hours >= 7:
   - **REQUIRE** break_start_time and break_end_time
   - Validate break duration = 40 minutes
   - **PREVENT SAVE** if missing
3. If hours >= 5 and < 7:
   - **REQUIRE** break_start_time and break_end_time
   - Validate break duration = 30 minutes
   - **PREVENT SAVE** if missing
4. If hours < 5:
   - Break optional
   - But show confirmation if user skips

**Validation Error:**
```
❌ BREAK REQUIRED
Hana Adane working 8 hours on 2025-11-18
Requires 40-minute break (missing)

💡 Recommendation: Add break from 2:00-2:40 PM
```

**Testing:**
- Create 7-hour shift without break → Should fail
- Add break → Should pass
- Try 30-min break for 7-hour shift → Should fail (needs 40)
- 4-hour shift without break → Should pass

---

## Rule 7: Nora Should Almost Never Appear

**Statement:** Nora Ahmed CM is for emergencies ONLY and should not appear in regular schedules.

**Why:**
- Nora is the Center Manager, not a regular staff member
- Regular scheduling of Nora indicates understaffing
- Presence should trigger alert and investigation
- Signals operational issue

**Emergency Definition:**
- Unexpected staff absence
- Urgent client need
- One-time coverage gap
- Not planned in advance

**Non-Emergency (❌ Wrong):**
- "Nora because we couldn't fill the slot"
- "Nora to save money on staffing"
- "Nora because office was short-staffed"

**Implementation:**

1. When creating schedule with Nora:
   - Show **ALERT:**
     ```
     🚨 EMERGENCY ONLY ALERT
     Nora Ahmed CM scheduled
     Confirm this is a genuine emergency situation
     ```

2. Track weekly occurrences:
   - If Nora appears 1x/week → Warning
   - If Nora appears 2+ times/week → **CRITICAL ALERT**
   - Generate report: "Nora Usage Alert"

3. Override mechanism:
   - Allow with admin note
   - Document reason for use
   - Flag in change log
   - Set expiration (temporary only)

**Weekly Monitoring:**
```
Week of 11/18/2025:
  Nora Ahmed CM scheduled: 2 times
  ⚠️ ALERT: Emergency-only staff appearing regularly

  Action: Review staffing levels
          Consider hiring additional staff
          Check if tier 5-6 staff can be retrained
```

**Validation:**

```javascript
// Check Nora usage
const noraCount = schedule.filter(e => e.staff_name === 'Nora Ahmed CM').length;

if (noraCount > 0) {
  showAlert({
    icon: '🚨',
    title: 'Emergency Staff Scheduled',
    message: 'Nora Ahmed CM should only be used for emergencies',
    action: 'Confirm reason for scheduling'
  });
}

if (noraCount > 1) {
  showCriticalAlert({
    icon: '🚨🚨',
    title: 'Multiple Emergency Assignments',
    message: `Nora scheduled ${noraCount} times this week`,
    recommendation: 'Review staffing levels and fill vacant positions'
  });
}
```

**Testing:**
- Schedule Nora once → Should show alert
- Schedule Nora twice → Should show critical alert
- Verify weekly report highlights usage
- Check that Nora is marked as "Emergency Only" tier

**Documentation:**
- When Nora is used, require notes
- Track: Date, Time, Reason, Approver
- Monthly report: "Is Nora appearing regularly?"
- If yes: "This indicates understaffing"

---

## Validation Rules Summary

### Hard Blocks (Prevent Save)
| Rule | Error | Action |
|------|-------|--------|
| 4-Hour Limit | Staff-Client exceeds 4 hrs/day | **PREVENT SAVE** |
| End Time | Shift doesn't end at 6 PM | **PREVENT SAVE** |
| Break Coverage | No one covering client break | **PREVENT SAVE** |
| Break Duration | Break wrong length for hours worked | **PREVENT SAVE** |
| O&D Hours | O&D scheduled < 7 hours | **WARN** |

### Warnings (Allow Save with Alert)
| Rule | Warning | Action |
|------|---------|--------|
| O&D Priority | Lower tier assigned when higher available | **WARN** |
| Staff Hours | Staff exceeds 40 hrs/week | **WARN** |
| Nora Usage | Emergency staff scheduled | **WARN** |

### Information Messages (Just Notify)
| Rule | Message | Action |
|------|---------|--------|
| Validation | All constraints satisfied | **INFO** |
| Metrics | Schedule metrics summary | **INFO** |

---

## Implementation Checklist

- [ ] Rule 1: Maximum 4 hours per client per staff per day
  - [ ] Validate on entry creation
  - [ ] Sum all entries for staff+client+date
  - [ ] Prevent save if > 4 hours
  - [ ] Show clear error message

- [ ] Rule 2: Everyone ends at 6:00 PM
  - [ ] Validate all entries end at 18:00
  - [ ] Prevent save if different
  - [ ] Exception for Saturday (5 PM OK)

- [ ] Rule 3: O&D Priority Order
  - [ ] Check tier of assigned O&D staff
  - [ ] Look for available higher-tier staff
  - [ ] Warn if skipping tier
  - [ ] Track Nora usage separately

- [ ] Rule 4: 2:00 PM Break & Switch
  - [ ] Suggest 2:00 PM for breaks
  - [ ] Show client switch recommendations
  - [ ] Display in reports

- [ ] Rule 5: O&D Net Hours = 6
  - [ ] Calculate net O&D hours
  - [ ] Warn if < 6 net hours
  - [ ] Suggest optimal start times
  - [ ] Report on net delivery

- [ ] Rule 6: Break Requirements
  - [ ] Check shift length
  - [ ] Require appropriate break
  - [ ] Validate break duration
  - [ ] Confirm break coverage

- [ ] Rule 7: Nora Emergency Only
  - [ ] Alert on Nora scheduling
  - [ ] Track weekly usage
  - [ ] Critical alert if 2+ uses
  - [ ] Report understaffing indicator

---

## Testing Scenarios

### Scenario 1: Monday Full Schedule
- [ ] Assign all 14 clients
- [ ] Assign primary therapists
- [ ] Assign O&D in priority order
- [ ] Verify 4-hour rule
- [ ] Confirm end times all 6 PM
- [ ] Validate break coverage
- [ ] Check no Nora used

### Scenario 2: 4-Hour Rule Violation
- [ ] Try 4 hours Client A
- [ ] Try additional 1 hour Client A (same day)
- [ ] System prevents save
- [ ] Suggest 1 hour with Client B instead
- [ ] Switch and verify pass

### Scenario 3: O&D Priority Test
- [ ] Assign O&D to 1v1 therapist
- [ ] System warns about lower priority
- [ ] Suggests Level 1 CM or Level 2 O&D
- [ ] User can override with note
- [ ] Change log captures decision

### Scenario 4: Break Coverage
- [ ] Create 8-hour shift with no break defined
- [ ] System prevents save
- [ ] Add 40-minute break at 2:00-2:40 PM
- [ ] Assign O&D as coverage
- [ ] Verify O&D can't work 2x4-hour simultaneously
- [ ] Schedule passes

### Scenario 5: Nora Alert
- [ ] Schedule Nora once
- [ ] System shows emergency alert
- [ ] User confirms
- [ ] Schedule Nora again same week
- [ ] System shows critical alert
- [ ] Weekly report flags understaffing

---

## References

- BTC-R Staff Roster: 23 staff across 7 tiers
- Operating Hours: Mon-Fri 10-6, Sat 11-5, Sun 12-4
- Client Load: 14 learners with individual targets
- O&D Requirement: 6 hours/week per client
- Therapy Target: 6-8 hours/week per client

---

**Document Version:** 1.0
**Last Updated:** 2025-11-18
**Status:** Production Ready
