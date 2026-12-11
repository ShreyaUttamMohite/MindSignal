import { StudentInput, MilestoneBadge } from '../types';

export const PRESET_PROFILES: { name: string; tag: string; description: string; data: StudentInput }[] = [
  {
    name: 'Balanced Scholar',
    tag: 'Optimal Balance',
    description: '8h sleep, daily workouts, moderate study, low stress, and disciplined screen time.',
    data: {
      age: 21,
      gender: 'Female',
      country: 'Canada',
      academic_level: 'Undergraduate',
      most_used_platform: 'LinkedIn',
      purpose_of_use: 'Education',
      avg_daily_usage_hours: 2.5,
      daily_unlocks: 85,
      study_hours: 4.5,
      physical_activity_hours: 2.2,
      sleep_hours_per_night: 8.5,
      stress_level: 'Low',
    },
  },
  {
    name: 'Midterm Burnout Risk',
    tag: 'High Strain',
    description: 'Less than 5h sleep, heavy screen time, excessive phone unlocks, and very high exam stress.',
    data: {
      age: 20,
      gender: 'Male',
      country: 'USA',
      academic_level: 'Undergraduate',
      most_used_platform: 'TikTok',
      purpose_of_use: 'Entertainment',
      avg_daily_usage_hours: 7.8,
      daily_unlocks: 245,
      study_hours: 6.5,
      physical_activity_hours: 0.4,
      sleep_hours_per_night: 4.8,
      stress_level: 'Very High',
    },
  },
  {
    name: 'Digital Overload',
    tag: 'Compulsive Screen Use',
    description: 'High social media doomscrolling, sedentary day, irregular late-night sleep schedule.',
    data: {
      age: 19,
      gender: 'Female',
      country: 'India',
      academic_level: 'Undergraduate',
      most_used_platform: 'Instagram',
      purpose_of_use: 'News',
      avg_daily_usage_hours: 8.2,
      daily_unlocks: 260,
      study_hours: 1.5,
      physical_activity_hours: 0.5,
      sleep_hours_per_night: 5.2,
      stress_level: 'High',
    },
  },
  {
    name: 'Graduate Research Cram',
    tag: 'Heavy Workload',
    description: 'High study load, moderate physical activity, medium stress, managing intense deadlines.',
    data: {
      age: 23,
      gender: 'Male',
      country: 'Germany',
      academic_level: 'Graduate',
      most_used_platform: 'YouTube',
      purpose_of_use: 'Education',
      avg_daily_usage_hours: 4.2,
      daily_unlocks: 130,
      study_hours: 7.0,
      physical_activity_hours: 1.6,
      sleep_hours_per_night: 7.2,
      stress_level: 'Medium',
    },
  },
];

export const WELLNESS_RESOURCES = [
  {
    id: 'res-1',
    category: 'Sleep Hygiene',
    title: 'The Collegiate Sleep Architecture Guide',
    read_time: '4 min read',
    summary:
      'Understanding slow-wave sleep and REM phases. How consistent wake-up times prevent Sunday-night social jetlag.',
    key_takeaway: 'Waking up within a 45-minute window every day synchronizes cortisol cycles more effectively than catch-up sleeping.',
  },
  {
    id: 'res-2',
    category: 'Digital Wellbeing',
    title: 'Dopamine Fasting & The Digital Sunset Protocol',
    read_time: '5 min read',
    summary:
      'Blue light melatonin suppression and psychological arousal from algorithmic feeds. Practical steps for phone-free bedrooms.',
    key_takeaway: 'Placing your phone outside arm’s reach 60 minutes before bed adds an average of 42 minutes to restorative sleep.',
  },
  {
    id: 'res-3',
    category: 'Stress Mastery',
    title: 'Physiological Sighs & The 25/5 Pomodoro Cycle',
    read_time: '3 min read',
    summary:
      'Two quick nasal inhales followed by an extended oral exhale activate the parasympathetic vagal nerve brake in under 30 seconds.',
    key_takeaway: 'Three physiological sighs during high-stress exams immediately lower systemic heart rate and blood pressure.',
  },
  {
    id: 'res-4',
    category: 'Crisis & Professional Support',
    title: 'Accessing Campus Counseling & 24/7 Crisis Support',
    read_time: '2 min read',
    summary:
      'MindSignal is an informational wellness tracker and not a clinical diagnosis. Immediate confidential support resources.',
    key_takeaway: 'National Crisis & Suicide Lifeline: Call or text 988 (USA/Canada). Crisis Text Line: Text HOME to 741741.',
  },
];

export const INITIAL_MILESTONE_BADGES: MilestoneBadge[] = [
  {
    id: 'badge-1',
    title: 'First Signal',
    description: 'Completed your first comprehensive wellness baseline assessment.',
    icon: 'Sparkles',
    is_unlocked: true,
    unlocked_at: '2026-10-01',
  },
  {
    id: 'badge-2',
    title: 'Sleep Guardian',
    description: 'Logged 7+ hours of restorative sleep for 5 consecutive days.',
    icon: 'Moon',
    is_unlocked: true,
    unlocked_at: '2026-10-08',
  },
  {
    id: 'badge-3',
    title: 'Digital Sunset',
    description: 'Kept daily recreational screen time under 4.0 hours for 3 days.',
    icon: 'Smartphone',
    is_unlocked: false,
  },
  {
    id: 'badge-4',
    title: 'Active Mover',
    description: 'Achieved 30+ minutes of daily physical movement for 7 days.',
    icon: 'Activity',
    is_unlocked: false,
  },
  {
    id: 'badge-5',
    title: 'Study Zen Master',
    description: 'Completed 10 structured Pomodoro study-break sessions without burnout.',
    icon: 'Brain',
    is_unlocked: false,
  },
];
