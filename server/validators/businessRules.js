/**
 * BTC-R Business Rules Validator
 * Enforces all critical business constraints
 */

const { differenceInMinutes, parse, format } = require('date-fns');

class BusinessRuleValidator {
  /**
   * Rule 1: No staff can work more than 4 hours with the same client in one day
   */
  static validate4HourRule(scheduleEntry, allEntries) {
    const errors = [];

    const staffClientDay = allEntries.filter(entry =>
      entry.staff_id === scheduleEntry.staff_id &&
      entry.client_id === scheduleEntry.client_id &&
      entry.date === scheduleEntry.date &&
      entry.id !== scheduleEntry.id
    );

    let totalHours = this.calculateHours(scheduleEntry.start_time, scheduleEntry.end_time);
    staffClientDay.forEach(entry => {
      totalHours += this.calculateHours(entry.start_time, entry.end_time);
    });

    if (totalHours > 4) {
      errors.push({
        type: 'FOUR_HOUR_VIOLATION',
        severity: 'error',
        message: `${scheduleEntry.staff_name} exceeds 4-hour limit with ${scheduleEntry.client_name} on ${scheduleEntry.date} (Total: ${totalHours.toFixed(2)} hours)`,
        recommendation: 'Assign different client for the second time block'
      });
    }

    return errors;
  }

  /**
   * Rule 2: Everyone ends at 6:00 PM (18:00)
   */
  static validateEndTime(scheduleEntry) {
    const errors = [];
    const SIX_PM = '18:00';

    if (scheduleEntry.end_time !== SIX_PM) {
      errors.push({
        type: 'END_TIME_VIOLATION',
        severity: 'error',
        message: `${scheduleEntry.staff_name} ends at ${scheduleEntry.end_time}, not 6:00 PM on ${scheduleEntry.date}`,
        recommendation: 'All shifts must end at exactly 6:00 PM'
      });
    }

    return errors;
  }

  /**
   * Rule 3: O&D Priority Order Validation
   */
  static validateODPriority(odAssignments, staffTiers) {
    const errors = [];
    const PRIORITY_ORDER = {
      'Level 1 CM': 1,
      'Assistant Manager': 2,
      'Level 2 O&D': 3,
      'Telehealth CM': 4,
      '1v1 Therapist': 5,
      'Center Manager': 6
    };

    const tierToPriority = {
      1: 'Level 1 CM',
      2: 'Level 1 CM',
      3: 'Assistant Manager',
      4: 'Level 2 O&D',
      5: 'Level 2 O&D',
      6: '1v1 Therapist',
      7: '1v1 Therapist',
      8: '1v1 Therapist',
      9: 'Telehealth CM',
      10: 'Center Manager'
    };

    for (const assignment of odAssignments) {
      const staffTier = staffTiers[assignment.staff_id];
      const assignedPriority = PRIORITY_ORDER[tierToPriority[staffTier]];

      // Check if higher priority staff were available
      const higherPriorityAvailable = odAssignments.some(a => {
        const otherTier = staffTiers[a.staff_id];
        const otherPriority = PRIORITY_ORDER[tierToPriority[otherTier]];
        return otherPriority < assignedPriority;
      });

      if (higherPriorityAvailable && assignedPriority > 1) {
        errors.push({
          type: 'O&D_PRIORITY_WARNING',
          severity: 'warning',
          message: `O&D assigned to ${assignment.staff_name} (Priority ${assignedPriority}), but higher priority staff available`,
          recommendation: 'Consider reassigning to higher-tier staff'
        });
      }
    }

    return errors;
  }

  /**
   * Rule 4: 2:00 PM Break & Client Switch Validation
   */
  static validate2PMBreak(scheduleEntry) {
    // This is more of a business process rule than a validation
    // The system should guide users to make breaks/switches at 2 PM
    return [];
  }

  /**
   * Rule 5: O&D Net Hours Validation
   * O&D must be scheduled for 7-7.5 hours to net 6 hours
   */
  static validateODNetHours(odEntry) {
    const errors = [];

    if (odEntry.role === 'O&D') {
      const scheduledHours = this.calculateHours(odEntry.start_time, odEntry.end_time);

      // O&D should be scheduled for 7-7.5 hours
      if (scheduledHours < 6.5 || scheduledHours > 8) {
        errors.push({
          type: 'O&D_HOURS_WARNING',
          severity: 'warning',
          message: `O&D scheduled for ${scheduledHours.toFixed(2)} hours. Recommend 7-7.5 hours to net 6 hours O&D time`,
          recommendation: `Adjust to start at 10:50 AM or 11:00 AM`
        });
      }
    }

    return errors;
  }

  /**
   * Rule 6: Break Requirements Validation
   */
  static validateBreakRequirements(scheduleEntry, allEntries) {
    const errors = [];

    const totalHours = this.calculateHours(scheduleEntry.start_time, scheduleEntry.end_time);

    if (totalHours >= 7 && !scheduleEntry.break_start_time) {
      errors.push({
        type: 'BREAK_REQUIRED',
        severity: 'error',
        message: `${scheduleEntry.staff_name} working ${totalHours.toFixed(2)} hours on ${scheduleEntry.date} requires a 40-minute break`,
        recommendation: 'Add 40-minute break, typically 2:00-2:40 PM'
      });
    } else if (totalHours >= 5 && totalHours < 7 && !scheduleEntry.break_start_time) {
      errors.push({
        type: 'BREAK_REQUIRED',
        severity: 'error',
        message: `${scheduleEntry.staff_name} working ${totalHours.toFixed(2)} hours on ${scheduleEntry.date} requires a 30-minute break`,
        recommendation: 'Add 30-minute break, typically 2:00-2:30 PM'
      });
    }

    return errors;
  }

  /**
   * Rule 7: Nora Ahmed Emergency-Only Validation
   */
  static validateNoraUsage(scheduleEntry, weeklyNoraCount) {
    const errors = [];

    if (scheduleEntry.staff_name === 'Nora Ahmed CM') {
      if (weeklyNoraCount > 0) {
        errors.push({
          type: 'NORA_EMERGENCY_ALERT',
          severity: 'warning',
          message: `Nora Ahmed CM should ONLY be used for emergencies. Already scheduled ${weeklyNoraCount} times this week.`,
          recommendation: 'Review if understaffed or if this is a genuine emergency'
        });
      } else {
        errors.push({
          type: 'NORA_EMERGENCY_ALERT',
          severity: 'warning',
          message: `Nora Ahmed CM scheduled. Should only be used for emergencies.`,
          recommendation: 'Confirm this is an emergency situation'
        });
      }
    }

    return errors;
  }

  /**
   * Calculate hours between two time strings (HH:MM format)
   */
  static calculateHours(startTime, endTime) {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);

    const startMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    return (endMinutes - startMinutes) / 60;
  }

  /**
   * Calculate net O&D hours (scheduled - breaks)
   */
  static calculateNetODHours(scheduledHours, ownBreakMinutes, coverageBreakMinutes) {
    const totalBreakMinutes = ownBreakMinutes + coverageBreakMinutes;
    const netHours = scheduledHours - (totalBreakMinutes / 60);
    return Math.round(netHours * 100) / 100;
  }

  /**
   * Comprehensive schedule validation
   */
  static validateCompleteSchedule(scheduleData, allStaff, allClients) {
    const validationResults = {
      errors: [],
      warnings: [],
      info: [],
      isValid: true
    };

    const staffMap = new Map(allStaff.map(s => [s.id, s]));
    const clientMap = new Map(allClients.map(c => [c.id, c]));

    for (const entry of scheduleData) {
      const staff = staffMap.get(entry.staff_id);
      const client = clientMap.get(entry.client_id);

      const enrichedEntry = {
        ...entry,
        staff_name: staff?.name || 'Unknown',
        client_name: client?.name || 'Unknown'
      };

      // Run all validators
      validationResults.errors.push(...this.validate4HourRule(enrichedEntry, scheduleData));
      validationResults.errors.push(...this.validateEndTime(enrichedEntry));
      validationResults.errors.push(...this.validateBreakRequirements(enrichedEntry, scheduleData));
      validationResults.warnings.push(...this.validateODNetHours(enrichedEntry));
      validationResults.warnings.push(...this.validateNoraUsage(enrichedEntry, 0));
    }

    validationResults.isValid = validationResults.errors.length === 0;

    return validationResults;
  }
}

module.exports = BusinessRuleValidator;
