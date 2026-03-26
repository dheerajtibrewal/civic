import { createAdminClient } from './supabase/admin'

interface Location {
  lat: number
  lng: number
}

interface DuplicateResult {
  isDuplicate: boolean
  existingIssueId?: string
  existingIssueTitle?: string
  similarityScore?: number
}

/**
 * Detects duplicate issues using spatial proximity and semantic similarity
 *
 * Process:
 * 1. Query PostGIS for open/in_progress issues within 50m radius + same category
 * 2. If matches found: generate OpenAI embedding for the new report
 * 3. Compare embedding against existing issue embeddings via pgvector
 * 4. Return match if cosine similarity > 0.75
 */
export async function detectDuplicate(
  location: Location,
  categoryId: number,
  title: string,
  description: string
): Promise<DuplicateResult> {
  try {
    const admin = createAdminClient()

    // Step 1: Find issues within 50m + same category
    const { data: spatialMatches, error: spatialError } = await admin.rpc(
      'find_duplicate_issue',
      {
        p_location: `POINT(${location.lng} ${location.lat})`,
        p_category_id: categoryId,
        p_status_filter: 'open,in_progress',
      }
    )

    if (spatialError) {
      console.error('Spatial query error:', spatialError)
      return { isDuplicate: false }
    }

    // If no spatial matches, return early
    if (!spatialMatches || spatialMatches.length === 0) {
      return { isDuplicate: false }
    }

    // Step 2: Generate embedding for new report using OpenAI
    const embedding = await generateEmbedding(`${title}\n${description}`)
    if (!embedding) {
      // If embedding fails, fall back to proximity-only detection
      // Consider it a duplicate if within 30m with same category
      const closestMatch = spatialMatches[0]
      if (closestMatch.distance_meters < 30) {
        return {
          isDuplicate: true,
          existingIssueId: closestMatch.issue_id,
          existingIssueTitle: closestMatch.title,
          similarityScore: 0.85, // Conservative estimate based on proximity
        }
      }
      return { isDuplicate: false }
    }

    // Step 3: Find semantic duplicates using pgvector similarity
    const { data: semanticMatches, error: semanticError } = await admin.rpc(
      'find_duplicate_by_embedding',
      {
        p_embedding: embedding,
        p_category_id: categoryId,
        p_similarity_threshold: 0.75,
      }
    )

    if (semanticError) {
      console.error('Semantic query error:', semanticError)
      return { isDuplicate: false }
    }

    // Step 4: Return the best match
    if (semanticMatches && semanticMatches.length > 0) {
      const topMatch = semanticMatches[0]
      return {
        isDuplicate: true,
        existingIssueId: topMatch.issue_id,
        existingIssueTitle: topMatch.title,
        similarityScore: topMatch.similarity_score,
      }
    }

    return { isDuplicate: false }
  } catch (error) {
    console.error('Duplicate detection error:', error)
    return { isDuplicate: false }
  }
}

/**
 * Generates embedding for text using OpenAI's text-embedding-3-small model
 * Returns a 1536-dimensional vector
 */
async function generateEmbedding(text: string): Promise<number[] | null> {
  if (!process.env.OPENAI_API_KEY) {
    console.warn('OPENAI_API_KEY not configured, skipping semantic duplicate detection')
    return null
  }

  try {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: text,
        encoding_format: 'float',
      }),
    })

    if (!response.ok) {
      console.error('OpenAI API error:', response.statusText)
      return null
    }

    const data = await response.json()
    return data.data[0].embedding as number[]
  } catch (error) {
    console.error('Embedding generation error:', error)
    return null
  }
}

/**
 * Stores embedding in the issues table for a given issue
 * Used after embedding is generated to cache it for future comparisons
 */
export async function storeIssueEmbedding(
  issueId: string,
  title: string,
  description: string
): Promise<boolean> {
  try {
    const admin = createAdminClient()
    const embedding = await generateEmbedding(`${title}\n${description}`)

    if (!embedding) {
      return false
    }

    const { error } = await admin
      .from('issues')
      .update({ embedding })
      .eq('id', issueId)

    return !error
  } catch (error) {
    console.error('Error storing embedding:', error)
    return false
  }
}
