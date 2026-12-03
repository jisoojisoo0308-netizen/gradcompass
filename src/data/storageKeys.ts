export const STORAGE_KEYS = {
  courses: "gc_courses",
  requirement: "gc_requirement",
  goal: "gc_goal",
  certs: "gc_certs",
  schedules: "gc_schedules",
  settings: "gc_settings",
  holidays: (year: number) => `gc_holidays_${year}`,
} as const;