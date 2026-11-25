import {
  DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const expiresIn = 300

export interface FileStorage {
  direct: boolean
  signUpload(key: string, size: number): Promise<string>
  signDownload(key: string, filename?: string): Promise<string>
  put(key: string, bytes: Uint8Array): Promise<void>
  size(key: string): Promise<number | undefined>
  remove(key: string): Promise<void>
}

export function createTigrisStorage(options: {
  bucket: string; endpoint: string; region: string; accessKeyId: string; secretAccessKey: string; direct: boolean
}): FileStorage {
  const client = new S3Client({
    endpoint: options.endpoint, region: options.region,
    credentials: { accessKeyId: options.accessKeyId, secretAccessKey: options.secretAccessKey },
    requestChecksumCalculation: 'WHEN_REQUIRED',
  })
  const object = (Key: string) => ({ Bucket: options.bucket, Key })
  const missing = (error: unknown) => (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode === 404
  return {
    direct: options.direct,
    signUpload: (key, size) => getSignedUrl(client,
      new PutObjectCommand({ ...object(key), ContentLength: size, IfNoneMatch: '*' }),
      { expiresIn, signableHeaders: new Set(['content-length', 'if-none-match']) }),
    signDownload: (key, filename) => getSignedUrl(client, new GetObjectCommand({
      ...object(key),
      ...(filename ? {
        ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(filename).replace(/['()*]/g, char => '%' + char.charCodeAt(0).toString(16))}`,
        ResponseContentType: 'application/octet-stream', ResponseCacheControl: 'private, no-store',
      } : {}),
    }), { expiresIn }),
    async put(key, bytes) {
      try {
        await client.send(new PutObjectCommand({ ...object(key), Body: bytes, IfNoneMatch: '*', ContentType: 'application/octet-stream' }),
          { abortSignal: AbortSignal.timeout(20_000) })
      } catch (error) {
        if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 412) throw error
      }
    },
    async size(key) {
      try {
        return (await client.send(new HeadObjectCommand(object(key)), { abortSignal: AbortSignal.timeout(10_000) })).ContentLength
      } catch (error) {
        if (!missing(error)) throw error
      }
    },
    async remove(key) {
      await client.send(new DeleteObjectCommand(object(key)), { abortSignal: AbortSignal.timeout(10_000) })
    },
  }
}
