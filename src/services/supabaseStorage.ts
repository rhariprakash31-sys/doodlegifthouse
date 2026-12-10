import { supabase } from '@/lib/supabase'

export type PrivateBucket = 'customer-uploads-private' | 'customer-designs-private'
export type PublicCatalogBucket = 'product-images' | 'product-models'

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80)
}

/**
 * Uploads customer images/designs strictly into a private bucket under the user's UID folder.
 * Never publicly exposed; requires signed URLs for authorised access.
 */
export async function uploadToPrivateCustomerBucket(
  bucket: PrivateBucket,
  userId: string,
  blob: Blob,
  fileName: string,
): Promise<{ path: string | null; error: string | null }> {
  if (!supabase) {
    return { path: null, error: 'Supabase client is not configured.' }
  }

  const objectPath = `${userId}/${Date.now()}-${sanitizeFileName(fileName)}`
  const { data, error } = await supabase.storage.from(bucket).upload(objectPath, blob, {
    upsert: true,
    contentType: blob.type || undefined,
  })

  if (error) {
    return { path: null, error: error.message }
  }

  return { path: data.path, error: null }
}

/**
 * Generates a short-lived signed URL for an authorised user or admin.
 */
export async function createPrivateSignedUrl(
  bucket: PrivateBucket,
  objectPath: string,
  expiresInSeconds = 300,
): Promise<{ signedUrl: string | null; error: string | null }> {
  if (!supabase) {
    return { signedUrl: null, error: 'Supabase client is not configured.' }
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(objectPath, expiresInSeconds)

  if (error) {
    return { signedUrl: null, error: error.message }
  }

  return { signedUrl: data.signedUrl, error: null }
}

export async function uploadPublicCatalogAsset(
  bucket: PublicCatalogBucket,
  objectPath: string,
  file: Blob,
): Promise<{ publicUrl: string | null; error: string | null }> {
  if (!supabase) {
    return { publicUrl: null, error: 'Supabase client is not configured.' }
  }

  const { data, error } = await supabase.storage.from(bucket).upload(objectPath, file, {
    upsert: true,
    contentType: file.type || undefined,
  })

  if (error) {
    return { publicUrl: null, error: error.message }
  }

  const { data: pub } = supabase.storage.from(bucket).getPublicUrl(data.path)
  return { publicUrl: pub.publicUrl, error: null }
}
