import { createContext, useContext } from 'react'
import type { User } from '@supabase/supabase-js'

export interface CustomerProfileRecord {
  id: string
  full_name: string
  phone: string | null
  email: string | null
  business_name: string | null
  gst_number: string | null
  default_shipping_address: {
    address?: string
    city?: string
    state?: string
    pincode?: string
  }
}

export interface CustomerAuthContextValue {
  user: User | null
  profile: CustomerProfileRecord | null
  loading: boolean
  error: string | null
  signInWithPassword: (email: string, password: string) => Promise<boolean>
  signUpWithPassword: (payload: {
    email: string
    password: string
    fullName: string
    phone?: string
  }) => Promise<{ ok: boolean; needsEmailConfirmation: boolean; message?: string }>
  sendEmailOtp: (email: string) => Promise<{ ok: boolean; message: string }>
  verifyEmailOtp: (email: string, token: string) => Promise<boolean>
  updateProfile: (updates: Partial<CustomerProfileRecord>) => Promise<{ ok: boolean; error?: string }>
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

export const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null)

export function useCustomerAuth(): CustomerAuthContextValue {
  const ctx = useContext(CustomerAuthContext)
  if (!ctx) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider')
  }
  return ctx
}
