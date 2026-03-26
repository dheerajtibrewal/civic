'use client'

import { createClient } from './client'

/**
 * Sign in with email and password (client-side)
 */
export async function signIn(email: string, password: string) {
  const client = createClient()
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

/**
 * Sign up with email and password (client-side)
 */
export async function signUp(email: string, password: string, fullName: string) {
  const client = createClient()
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  })
  return { data, error }
}

/**
 * Sign in with Google (client-side)
 */
export async function signInWithGoogle() {
  const client = createClient()
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/callback`,
    },
  })
  return { data, error }
}

/**
 * Sign out (client-side)
 */
export async function signOut() {
  const client = createClient()
  const { error } = await client.auth.signOut()
  return { error }
}

/**
 * Get current user session (client-side)
 */
export async function getSession() {
  const client = createClient()
  const { data, error } = await client.auth.getSession()
  return { data, error }
}

/**
 * Get user profile from database
 */
export async function getUserProfile(userId: string) {
  const client = createClient()
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  return { data, error }
}
