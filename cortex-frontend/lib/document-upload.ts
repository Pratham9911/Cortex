import {
  parseDocumentPlanLimit,
  type DocumentPlanLimit,
} from "@/components/documents/upload-status-dialogs"

export type UploadOutcome =
  | { ok: true }
  | { ok: false; limit: DocumentPlanLimit }
  | { ok: false; error: string }

async function parseErrorOutcome(
  response: Response,
  fallbackMessage = "Upload failed"
): Promise<{ limit?: DocumentPlanLimit; error: string }> {
  if (response.status === 413) {
    return {
      error: "File exceeds the server proxy upload size limit (HTTP 413).",
    }
  }
  const data = await response.json().catch(() => null)
  const limit = parseDocumentPlanLimit(data?.detail)
  if (limit) {
    return { limit, error: limit.code }
  }
  const detail =
    typeof data?.detail === "string" ? data.detail : fallbackMessage
  return { error: detail }
}

async function uploadToSignedStorageUrl(
  signedUrl: string,
  file: File
): Promise<void> {
  const form = new FormData()
  form.append("file", file)

  const response = await fetch(signedUrl, {
    method: "PUT",
    body: form,
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    const msg =
      typeof data?.message === "string"
        ? data.message
        : typeof data?.error === "string"
          ? data.error
          : `Storage upload failed (HTTP ${response.status})`
    throw new Error(msg)
  }
}

export async function uploadProjectDocument(params: {
  apiUrl: string
  token: string | null
  projectId: string | null
  file: File
  title: string
  description: string
  tags: string
  downloadAccessLevel: string
  searchAccessLevel: string
  allowedTeamIds: string[]
  folderId?: number | string | null
}): Promise<UploadOutcome> {
  const {
    apiUrl,
    token,
    projectId,
    file,
    title,
    description,
    tags,
    downloadAccessLevel,
    searchAccessLevel,
    allowedTeamIds,
    folderId,
  } = params

  if (!token || !projectId) {
    return { ok: false, error: "Session or project context is missing." }
  }

  const parsedFolderId =
    folderId !== undefined && folderId !== null && folderId !== ""
      ? Number(folderId)
      : null

  const metadataPayload = {
    title: title.trim(),
    file_name: file.name,
    file_size: file.size,
    mime_type: file.type || "application/octet-stream",
    description,
    tags,
    download_access_level: downloadAccessLevel,
    search_access_level: searchAccessLevel,
    allowed_team_ids: allowedTeamIds.join(","),
    folder_id: parsedFolderId,
  }

  // Primary: direct-to-storage presigned upload (bypasses proxy body limits)
  let fallbackToLegacy = false
  try {
    const initRes = await fetch(
      `${apiUrl}/projects/${projectId}/documents/upload-url`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(metadataPayload),
      }
    )

    if (initRes.status === 404 || initRes.status === 405) {
      fallbackToLegacy = true
    } else if (!initRes.ok) {
      const parsed = await parseErrorOutcome(initRes)
      if (parsed.limit) return { ok: false, limit: parsed.limit }
      return { ok: false, error: parsed.error }
    } else {
      const initData = await initRes.json()
      await uploadToSignedStorageUrl(initData.signed_url, file)

      const completeRes = await fetch(
        `${apiUrl}/projects/${projectId}/documents/upload-complete`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...metadataPayload,
            storage_path: initData.storage_path,
          }),
        }
      )

      if (!completeRes.ok) {
        const parsed = await parseErrorOutcome(completeRes)
        if (parsed.limit) return { ok: false, limit: parsed.limit }
        return { ok: false, error: parsed.error }
      }

      return { ok: true }
    }
  } catch (err) {
    if (file.size <= 900 * 1024) {
      fallbackToLegacy = true
    } else {
      return {
        ok: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : "Network error while uploading file.",
      }
    }
  }

  if (!fallbackToLegacy) {
    return { ok: false, error: "Upload failed." }
  }

  // Fallback for older backends / small payloads
  try {
    const form = new FormData()
    form.append("title", title.trim())
    form.append("description", description)
    form.append("tags", tags)
    form.append("download_access_level", downloadAccessLevel)
    form.append("search_access_level", searchAccessLevel)
    form.append("allowed_team_ids", allowedTeamIds.join(","))
    if (parsedFolderId !== null) form.append("folder_id", String(parsedFolderId))
    form.append("file", file)

    const res = await fetch(`${apiUrl}/projects/${projectId}/documents/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    })

    if (!res.ok) {
      const parsed = await parseErrorOutcome(res)
      if (parsed.limit) return { ok: false, limit: parsed.limit }
      return { ok: false, error: parsed.error }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message && err.message !== "Failed to fetch"
          ? err.message
          : "Upload could not complete (file size or connection rejected by server).",
    }
  }
}

export async function uploadDocumentVersion(params: {
  apiUrl: string
  token: string | null
  documentId: number
  file: File
}): Promise<UploadOutcome> {
  const { apiUrl, token, documentId, file } = params

  if (!token) {
    return { ok: false, error: "Session is missing." }
  }

  const metadataPayload = {
    file_name: file.name,
    file_size: file.size,
    mime_type: file.type || "application/octet-stream",
  }

  let fallbackToLegacy = false
  try {
    const initRes = await fetch(
      `${apiUrl}/documents/${documentId}/versions/upload-url`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(metadataPayload),
      }
    )

    if (initRes.status === 404 || initRes.status === 405) {
      fallbackToLegacy = true
    } else if (!initRes.ok) {
      const parsed = await parseErrorOutcome(initRes)
      if (parsed.limit) return { ok: false, limit: parsed.limit }
      return { ok: false, error: parsed.error }
    } else {
      const initData = await initRes.json()
      await uploadToSignedStorageUrl(initData.signed_url, file)

      const completeRes = await fetch(
        `${apiUrl}/documents/${documentId}/versions/upload-complete`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...metadataPayload,
            storage_path: initData.storage_path,
          }),
        }
      )

      if (!completeRes.ok) {
        const parsed = await parseErrorOutcome(completeRes)
        if (parsed.limit) return { ok: false, limit: parsed.limit }
        return { ok: false, error: parsed.error }
      }

      return { ok: true }
    }
  } catch (err) {
    if (file.size <= 900 * 1024) {
      fallbackToLegacy = true
    } else {
      return {
        ok: false,
        error:
          err instanceof Error && err.message
            ? err.message
            : "Network error while uploading version.",
      }
    }
  }

  if (!fallbackToLegacy) {
    return { ok: false, error: "Upload failed." }
  }

  try {
    const form = new FormData()
    form.append("file", file)
    const res = await fetch(`${apiUrl}/documents/${documentId}/versions/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    })

    if (!res.ok) {
      const parsed = await parseErrorOutcome(res)
      if (parsed.limit) return { ok: false, limit: parsed.limit }
      return { ok: false, error: parsed.error }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message && err.message !== "Failed to fetch"
          ? err.message
          : "Upload could not complete (file size or connection rejected by server).",
    }
  }
}

