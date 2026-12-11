import { StudentInput } from '../types';

/**
 * NOTE: This module no longer computes any wellness score.
 * Scores, explanations and recommendations come exclusively from the trained
 * Random Forest served by FastAPI (see src/services/api.ts -> /api/predict).
 * Only client-side form validation remains here.
 */

/**
 * Validates input fields and returns error map
 */
export function validateStudentInput(input: Partial<StudentInput>): Record<string, string> {
  const errors: Record<string, string> = {};

  if (input.age === undefined || isNaN(input.age)) {
    errors.age = 'Age is required';
  } else if (input.age < 10 || input.age > 100) {
    errors.age = 'Age must be between 10 and 100';
  }

  if (!input.gender) {
    errors.gender = 'Gender is required';
  }

  if (!input.country || input.country.trim() === '') {
    errors.country = 'Country is required';
  }

  if (!input.academic_level) {
    errors.academic_level = 'Academic level is required';
  }

  if (!input.most_used_platform) {
    errors.most_used_platform = 'Most-used platform is required';
  }

  if (!input.purpose_of_use) {
    errors.purpose_of_use = 'Primary purpose of use is required';
  }

  if (input.avg_daily_usage_hours === undefined || isNaN(input.avg_daily_usage_hours)) {
    errors.avg_daily_usage_hours = 'Daily screen time is required';
  } else if (input.avg_daily_usage_hours < 0 || input.avg_daily_usage_hours > 24) {
    errors.avg_daily_usage_hours = 'Daily screen time must be between 0 and 24 hours';
  }

  if (input.daily_unlocks === undefined || isNaN(input.daily_unlocks)) {
    errors.daily_unlocks = 'Daily unlocks count is required';
  } else if (input.daily_unlocks < 0) {
    errors.daily_unlocks = 'Daily unlocks cannot be negative';
  } else if (input.daily_unlocks > 1000) {
    errors.daily_unlocks = 'Daily unlocks exceeds realistic limit (max 1000)';
  }

  if (input.study_hours === undefined || isNaN(input.study_hours)) {
    errors.study_hours = 'Study hours is required';
  } else if (input.study_hours < 0 || input.study_hours > 24) {
    errors.study_hours = 'Study hours must be between 0 and 24 hours';
  }

  if (input.physical_activity_hours === undefined || isNaN(input.physical_activity_hours)) {
    errors.physical_activity_hours = 'Physical activity is required';
  } else if (input.physical_activity_hours < 0 || input.physical_activity_hours > 24) {
    errors.physical_activity_hours = 'Physical activity must be between 0 and 24 hours';
  }

  if (input.sleep_hours_per_night === undefined || isNaN(input.sleep_hours_per_night)) {
    errors.sleep_hours_per_night = 'Sleep hours per night is required';
  } else if (input.sleep_hours_per_night < 0 || input.sleep_hours_per_night > 24) {
    errors.sleep_hours_per_night = 'Sleep hours must be between 0 and 24 hours';
  }

  if (!input.stress_level) {
    errors.stress_level = 'Perceived stress level is required';
  }

  return errors;
}
