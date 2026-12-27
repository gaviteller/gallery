/**
 * Returns true if the given ISO date string (YYYY-MM-DD) represents
 * a person who is at least 13 years old today.
 */
export function isAtLeast13(dateStr: string): boolean {
  const dateOfBirth = new Date(dateStr)
  if (isNaN(dateOfBirth.getTime())) return false
  const latestAllowedBirthDate = new Date()
  latestAllowedBirthDate.setFullYear(latestAllowedBirthDate.getFullYear() - 13)
  return dateOfBirth <= latestAllowedBirthDate
}

/** The earliest birthday we accept, to catch typing slips such as the year 0204. */
export const EARLIEST_BIRTHDAY = "1900-01-01"

/** What to tell someone about the birthday (YYYY-MM-DD) they typed, or null if it's fine. */
export function birthdayProblem(dateStr: string): string | null {
  const isRealDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && !isNaN(new Date(dateStr).getTime())
  if (!isRealDate || dateStr < EARLIEST_BIRTHDAY || new Date(dateStr) > new Date()) return "Enter your real date of birth."
  if (!isAtLeast13(dateStr)) return "You must be at least 13 years old to join Gallery."
  return null
}
