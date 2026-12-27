import { type DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      username: string | null
      sellingEnabled: boolean
      onboardingComplete: boolean
      bannedUntil: string | null  // ISO string or null
      needsBirthday?: boolean     // true until the account has a date of birth
    } & DefaultSession["user"]
  }

  interface User {
    username: string | null
    sellingEnabled: boolean
    onboardingComplete: boolean
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    username: string | null
    sellingEnabled: boolean
    onboardingComplete: boolean
    bannedUntil: string | null  // ISO string or null
    needsBirthday?: boolean     // missing on cookies made before this was added
  }
}
