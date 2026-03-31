import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format } from 'date-fns'
import { Upload, FileText, Download, Trash2, Eye } from 'lucide-react'

const BUCKET = 'constitution'

export default function Constitution() {
  const { profile } = useAuth()
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => { loadFiles() }, [])

  async function loadFiles() {
    const { data, error } = await supabase.storage.from(BUCKET).list('', {
      sortBy: { column: 'created_at', order: 'desc' }
    })
    if (error) setError('Could not load files. Make sure the "constitution" storage bucket exists in Supabase.')
    else setFiles(data ?? [])
    setLoading(false)
  }

  async function handleUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 20 * 1024 * 1024) { setError('File must be under 20MB'); return }

    setUploading(true)
    setError(null)

    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(fileName, file)

    if (uploadError) setError(uploadError.message)
    else loadFiles()

    setUploading(false)
    e.target.value = ''
  }

  async function handleDelete(fileName) {
    if (!confirm(`Delete "${fileName}"?`)) return
    await supabase.storage.from(BUCKET).remove([fileName])
    if (previewUrl && previewUrl.includes(fileName)) setPreviewUrl(null)
    loadFiles()
  }

  async function getUrl(fileName) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(fileName, 3600)
    return data?.signedUrl
  }

  async function handlePreview(fileName) {
    const url = await getUrl(fileName)
    if (url) setPreviewUrl(url)
  }

  async function handleDownload(fileName) {
    const url = await getUrl(fileName)
    if (url) {
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
    }
  }

  function getDisplayName(fileName) {
    // Strip the timestamp prefix added on upload
    return fileName.replace(/^\d+-/, '')
  }

  function isPDF(fileName) {
    return fileName.toLowerCase().endsWith('.pdf')
  }

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Constitution</h1>
          <p className="text-gray-500 text-sm mt-1">Forum governing documents</p>
        </div>
        {profile?.is_admin && (
          <label className={`flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
            <Upload size={16} />
            {uploading ? 'Uploading...' : 'Upload Document'}
            <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleUpload} />
          </label>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 text-sm text-red-600">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* File list */}
        <div className="md:col-span-1 space-y-2">
          {files.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">
              No documents uploaded yet.
              {profile?.is_admin && <div className="mt-1">Use the Upload button above.</div>}
            </div>
          ) : (
            files.map(file => {
              const displayName = getDisplayName(file.name)
              const isActive = previewUrl && previewUrl.includes(file.name)
              return (
                <div
                  key={file.name}
                  className={`bg-white border rounded-xl px-4 py-3 flex items-center gap-3 ${isActive ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200'}`}
                >
                  <FileText size={18} className={isActive ? 'text-indigo-500' : 'text-gray-400'} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate" title={displayName}>{displayName}</div>
                    {file.metadata?.size && (
                      <div className="text-xs text-gray-400">{(file.metadata.size / 1024).toFixed(0)} KB</div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isPDF(file.name) && (
                      <button onClick={() => handlePreview(file.name)} title="Preview" className="text-gray-400 hover:text-indigo-500 transition-colors p-1">
                        <Eye size={15} />
                      </button>
                    )}
                    <button onClick={() => handleDownload(file.name)} title="Download" className="text-gray-400 hover:text-indigo-500 transition-colors p-1">
                      <Download size={15} />
                    </button>
                    {profile?.is_admin && (
                      <button onClick={() => handleDelete(file.name)} title="Delete" className="text-gray-300 hover:text-red-400 transition-colors p-1">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* PDF Preview */}
        <div className="md:col-span-2">
          {previewUrl ? (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden" style={{ height: '75vh' }}>
              <iframe
                src={previewUrl}
                className="w-full h-full"
                title="Document preview"
              />
            </div>
          ) : (
            <div className="bg-white border border-dashed border-gray-200 rounded-xl flex items-center justify-center text-gray-300 text-sm" style={{ height: '75vh' }}>
              Select a PDF to preview it here
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
