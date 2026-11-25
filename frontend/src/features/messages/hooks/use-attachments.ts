import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { Attachment } from '@/types/contract'
import { discardAttachment, uploadAttachment } from '../api/attachments.api'

export function useAttachments(key: string, channelId: string) {
  const [files, setFiles] = useState<Attachment[]>([])
  const upload = useMutation({
    mutationFn: (file: File) => uploadAttachment(key, channelId, file),
    onSuccess: (file) => setFiles((current) => [...current, file]),
  })
  const remove = useMutation({
    mutationFn: (id: string) => discardAttachment(key, channelId, id),
    onSuccess: (_, id) => setFiles((current) => current.filter((file) => file.id !== id)),
  })
  return {
    files,
    pending: upload.isPending || remove.isPending,
    uploading: upload.isPending,
    error: upload.error?.message ?? remove.error?.message,
    add: upload.mutate,
    remove: remove.mutate,
    clear: () => { setFiles([]); upload.reset(); remove.reset() },
  }
}
