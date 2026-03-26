/**
 * Geocoding utilities for Civic
 * Uses Nominatim API (free, rate-limited)
 */

export async function reverseGeocode(lat: number, lng: number): Promise<{ address: string; error?: string }> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      { headers: { 'User-Agent': 'Civic/1.0' } }
    )

    if (!response.ok) {
      return { address: '', error: 'Geocoding service unavailable' }
    }

    const data = (await response.json()) as { address?: Record<string, string> }
    const addr = data.address

    if (!addr) {
      return { address: '', error: 'Address not found' }
    }

    const street = addr.road || addr.neighbourhood || addr.suburb || ''
    const city = addr.city || addr.town || 'Mumbai'
    const postcode = addr.postcode || ''

    const fullAddress = [street, city, postcode].filter(Boolean).join(', ').trim()
    return { address: fullAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}` }
  } catch (error) {
    console.error('Reverse geocoding error:', error)
    return {
      address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      error: 'Failed to reverse geocode',
    }
  }
}

/**
 * Detect ward from coordinates
 * In MVP, returns null (requires PostGIS RPC setup)
 * TODO: Implement when nearby_issues() RPC is available
 */
export async function detectWard(_lat: number, _lng: number): Promise<number | null> {
  // Placeholder - ward detection via PostGIS requires RPC function setup
  return null
}

/**
 * Extract EXIF GPS from image
 * TODO: Implement with piexifjs library
 */
export async function extractGPSFromImage(_file: File): Promise<{ lat: number; lng: number } | null> {
  return null
}
