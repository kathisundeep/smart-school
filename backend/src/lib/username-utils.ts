/**
 * Username utilities — validation, generation, uniqueness check with suggestions.
 */

const USERNAME_REGEX = /^[a-z0-9]+$/;
const MIN_LENGTH = 3;
const MAX_LENGTH = 30;

/**
 * Validate that a username is alphanumeric lowercase.
 */
export function isValidUsername(username: string): { valid: boolean; error?: string } {
  if (!username || username.length < MIN_LENGTH) {
    return { valid: false, error: `Username must be at least ${MIN_LENGTH} characters` };
  }
  if (username.length > MAX_LENGTH) {
    return { valid: false, error: `Username must be at most ${MAX_LENGTH} characters` };
  }
  if (!USERNAME_REGEX.test(username)) {
    return { valid: false, error: 'Username must contain only lowercase letters and numbers' };
  }
  return { valid: true };
}

/**
 * Sanitize a string into a valid username base (e.g. from email or name).
 */
export function sanitizeUsername(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, MAX_LENGTH);
}

/**
 * Generate username suggestions based on a desired username.
 */
function generateCandidates(base: string): string[] {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const random2 = Math.floor(Math.random() * 90 + 10); // 10-99
  const random3 = Math.floor(Math.random() * 900 + 100); // 100-999

  return [
    `${base}1`,
    `${base}${year}`,
    `${base}${random2}`,
    `${base}${random3}`,
    `${base}01`,
    `${base}${Math.floor(Math.random() * 9000 + 1000)}`,
  ];
}

/**
 * Check if a username is available. If not, return suggestions.
 *
 * @param prisma - School PrismaClient
 * @param username - Desired username
 * @returns { available, suggestions? }
 */
export async function checkUsername(
  prisma: any,
  username: string,
): Promise<{ available: boolean; suggestions?: string[] }> {
  const existing = await prisma.user.findUnique({ where: { username } });

  if (!existing) {
    return { available: true };
  }

  // Username taken — find available suggestions
  const candidates = generateCandidates(username);
  const taken = await prisma.user.findMany({
    where: { username: { in: candidates } },
    select: { username: true },
  });
  const takenSet = new Set(taken.map((u: any) => u.username));

  const suggestions = candidates.filter((c) => !takenSet.has(c)).slice(0, 3);

  return { available: false, suggestions };
}

/**
 * Generate a unique username from an email or name.
 * Tries the base, then appends numbers until unique.
 */
export async function generateUniqueUsername(
  prisma: any,
  emailOrName: string,
): Promise<string> {
  const base = sanitizeUsername(emailOrName.split('@')[0]);

  // Try base first
  const existing = await prisma.user.findUnique({ where: { username: base } });
  if (!existing) return base;

  // Try with numbers
  for (let i = 1; i <= 999; i++) {
    const candidate = `${base}${i}`;
    const found = await prisma.user.findUnique({ where: { username: candidate } });
    if (!found) return candidate;
  }

  // Fallback: base + timestamp
  return `${base}${Date.now().toString().slice(-6)}`;
}
