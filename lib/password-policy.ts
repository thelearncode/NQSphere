const SYMBOL_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|<>?,./`~]/

export function getMissingPasswordRequirements(password: string): string[] {
  const missing: string[] = []
  if (password.length < 8) missing.push('at least 8 characters')
  if (!/[a-z]/.test(password)) missing.push('a lowercase letter')
  if (!/[A-Z]/.test(password)) missing.push('an uppercase letter')
  if (!/[0-9]/.test(password)) missing.push('a digit')
  if (!SYMBOL_REGEX.test(password)) missing.push('a symbol')
  return missing
}

export function formatPasswordError(password: string): string | null {
  const missing = getMissingPasswordRequirements(password)
  if (missing.length === 0) return null
  return `Password must contain ${missing.join(', ')}.`
}