'use client'

import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Truck = {
  id: string; status: string; bought_on: string | null; vin: string
  year: number | null; make: string | null; model: string | null
  colour: string | null; kilometers: number | null; bought_from: string | null
  purchase_price: number | null; recondition_cost: number | null
  date_sold: string | null; customer: string | null; sold_price: number | null
  payment_status: string | null; notes: string | null; photo_url: string | null
  horsepower: number | null; ratio: string | null
  delivered_by: string | null; from_location: string | null; found_by: string | null
  eta_recon: string | null 
  stock_number: string | null; asking_price: number | null
  towed_by: string | null
}
type TruckPhoto = { id: string; truck_id: string; url: string; sort_order: number }
type ReconPhoto = { id: string; truck_id: string; url: string; type: 'before' | 'after'; sort_order: number }
type SortDir = 'asc' | 'desc'
type PhotoTab = 'gallery' | 'comparison'

const TEAM = ['Aamir Javaid','Faiz Aamir', 'Faraz Aamir', 'Umar Aamir', 'Waleed Aamir']
const DELIVERY_METHODS = ['Delivered', 'Towed', 'Driven In']

const statusColors: Record<string, { bg: string; color: string; border: string }> = {
  Intake:              { bg: 'var(--gold-dim)',   color: 'var(--gold)',   border: 'var(--gold)' },
  Purchased:           { bg: 'var(--hover)',      color: 'var(--text2)',  border: 'var(--border)' },
  'In Reconditioning': { bg: 'var(--green-dim)',  color: 'var(--green)',  border: 'var(--green)' },
  'Ready to List':     { bg: 'var(--gold-dim)',   color: 'var(--gold)',   border: 'var(--gold)' },
  Listed:              { bg: 'var(--blue-dim)',   color: 'var(--blue)',   border: 'var(--blue)' },
  'Deal Pending':      { bg: 'var(--orange-dim)', color: 'var(--orange)', border: 'var(--orange)' },
  Sold:                { bg: 'var(--green-dim)',  color: 'var(--green)',  border: 'var(--green)' },
}

const fmt = (d: string | null) => {
  if (!d) return '—'
  const date = new Date(d)
  if (isNaN(date.getTime())) return d
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

const money = (n: number | null) => n != null ? `$${n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'


function Lightbox({ photos, startIndex, onClose }: { photos: { url: string }[]; startIndex: number; onClose: () => void }) {
  const [idx, setIdx] = useState(startIndex)
  const touchStartX = useRef<number | null>(null)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft')  setIdx(i => (i - 1 + photos.length) % photos.length)
      if (e.key === 'ArrowRight') setIdx(i => (i + 1) % photos.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [photos.length, onClose])
  function onTouchStart(e: React.TouchEvent) { touchStartX.current = e.touches[0].clientX }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(dx) > 50) setIdx(i => dx < 0 ? (i + 1) % photos.length : (i - 1 + photos.length) % photos.length)
    touchStartX.current = null
  }
  const photo = photos[idx]
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#000', display: 'flex', flexDirection: 'column' }}
      onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${photo.url})`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'blur(30px) brightness(0.25)', transform: 'scale(1.1)' }} />
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', flexShrink: 0 }}>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>{idx + 1} / {photos.length}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <a href={photo.url} download onClick={e => e.stopPropagation()} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: 99, padding: '6px 14px', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}>⬇ Save</a>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '50%', width: 36, height: 36, fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
        </div>
      </div>
      <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 60px', minHeight: 0 }}>
        {photos.length > 1 && (
          <button onClick={() => setIdx(i => (i - 1 + photos.length) % photos.length)}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '50%', width: 44, height: 44, fontSize: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
        )}
        <img src={photo.url} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 10, boxShadow: '0 24px 80px rgba(0,0,0,0.8)', display: 'block' }} />
        {photos.length > 1 && (
          <button onClick={() => setIdx(i => (i + 1) % photos.length)}
            style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '50%', width: 44, height: 44, fontSize: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>›</button>
        )}
      </div>
      {photos.length > 1 && (
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', gap: 8, padding: '12px 20px', overflowX: 'auto', flexShrink: 0, justifyContent: 'center' }}>
          {photos.map((p, i) => (
            <div key={i} onClick={() => setIdx(i)}
              style={{ width: 52, height: 40, borderRadius: 6, overflow: 'hidden', border: `2px solid ${i === idx ? '#EAB308' : 'rgba(255,255,255,0.2)'}`, cursor: 'pointer', flexShrink: 0, opacity: i === idx ? 1 : 0.55, transition: 'all 0.15s' }}>
              <img src={p.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function PhotoManager({ truck, photos, reconPhotos, onClose, onChanged, onReconChanged, onQueueUpdated }: {
  truck: Truck; photos: TruckPhoto[]; reconPhotos: ReconPhoto[]
  onClose: () => void; onChanged: (p: TruckPhoto[]) => void
  onReconChanged: (p: ReconPhoto[]) => void; onQueueUpdated: () => void
}) {
  const fileRef   = useRef<HTMLInputElement>(null)
  const beforeRef = useRef<HTMLInputElement>(null)
  const afterRef  = useRef<HTMLInputElement>(null)
  const [local, setLocal]                     = useState<TruckPhoto[]>(photos)
  const [localRecon, setLocalRecon]           = useState<ReconPhoto[]>(reconPhotos)
  const [activeTab, setActiveTab]             = useState<PhotoTab>('gallery')
  const [uploading, setUploading]             = useState(false)
  const [uploadingBefore, setUploadingBefore] = useState(false)
  const [uploadingAfter, setUploadingAfter]   = useState(false)
  const [msg, setMsg]                         = useState('')
  const [lightbox, setLightbox]               = useState<{ photos: { url: string }[]; idx: number } | null>(null)
  const [dragIdx, setDragIdx]                 = useState<number | null>(null)
  const [dragOver, setDragOver]               = useState<number | null>(null)
  const beforePhotos = localRecon.filter(p => p.type === 'before').sort((a, b) => a.sort_order - b.sort_order)
  const afterPhotos  = localRecon.filter(p => p.type === 'after').sort((a, b) => a.sort_order - b.sort_order)

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setUploading(true); setMsg(`Uploading ${files.length} photo${files.length > 1 ? 's' : ''}...`)
    const maxOrder = local.length ? Math.max(...local.map(p => p.sort_order)) : -1
    const added: TruckPhoto[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const path = `trucks/${truck.id}-${Date.now()}-${i}.${file.name.split('.').pop() || 'jpg'}`
      const { error: sErr } = await supabase.storage.from('invoices').upload(path, file, { upsert: true })
      if (sErr) { setMsg(`Storage error: ${sErr.message}`); continue }
      const { data: urlData } = supabase.storage.from('invoices').getPublicUrl(path)
      const { data: row, error: dErr } = await supabase.from('truck_photos').insert([{ truck_id: truck.id, url: urlData.publicUrl, sort_order: maxOrder + i + 1 }]).select().single()
      if (dErr) { setMsg(`DB error: ${dErr.message}`); setUploading(false); return }
      added.push(row as TruckPhoto)
    }
    if (local.length === 0 && added.length > 0 && (truck.status === 'Listed' || truck.status === 'Ready to List')) {
      await supabase.from('Inventory Data').update({ photo_url: added[0].url }).eq('id', truck.id)
      await supabase.from('alert_queue').insert([{ truck_id: truck.id, photo_url: added[0].url }])
      onQueueUpdated()
    }
    const updated = [...local, ...added]
    setLocal(updated); onChanged(updated)
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
    setMsg(`✓ ${added.length} photo${added.length > 1 ? 's' : ''} added`)
    setTimeout(() => setMsg(''), 2500)
  }

  async function handleReconFiles(e: React.ChangeEvent<HTMLInputElement>, type: 'before' | 'after') {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    type === 'before' ? setUploadingBefore(true) : setUploadingAfter(true)
    setMsg(`Uploading ${files.length} ${type} photo${files.length > 1 ? 's' : ''}...`)
    const existing = localRecon.filter(p => p.type === type)
    const maxOrder = existing.length ? Math.max(...existing.map(p => p.sort_order)) : -1
    const added: ReconPhoto[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const path = `trucks/${truck.id}-recon-${type}-${Date.now()}-${i}.${file.name.split('.').pop() || 'jpg'}`
      const { error: sErr } = await supabase.storage.from('invoices').upload(path, file, { upsert: true })
      if (sErr) { setMsg(`Storage error: ${sErr.message}`); continue }
      const { data: urlData } = supabase.storage.from('invoices').getPublicUrl(path)
      const { data: row, error: dErr } = await supabase.from('truck_recon_photos').insert([{ truck_id: truck.id, url: urlData.publicUrl, type, sort_order: maxOrder + i + 1 }]).select().single()
      if (dErr) { setMsg(`DB error: ${dErr.message}`); break }
      added.push(row as ReconPhoto)
    }
    const updated = [...localRecon, ...added]
    setLocalRecon(updated); onReconChanged(updated)
    type === 'before' ? setUploadingBefore(false) : setUploadingAfter(false)
    if (type === 'before' && beforeRef.current) beforeRef.current.value = ''
    if (type === 'after'  && afterRef.current)  afterRef.current.value  = ''
    setMsg(`✓ ${added.length} ${type} photo${added.length > 1 ? 's' : ''} added`)
    setTimeout(() => setMsg(''), 2500)
  }

  async function deletePhoto(photoId: string, url: string) {
    if (!confirm('Delete this photo?')) return
    const path = url.split('/invoices/')[1]
    if (path) await supabase.storage.from('invoices').remove([path])
    await supabase.from('truck_photos').delete().eq('id', photoId)
    const remaining = local.filter(p => p.id !== photoId)
    await supabase.from('Inventory Data').update({ photo_url: remaining[0]?.url || null }).eq('id', truck.id)
    setLocal(remaining); onChanged(remaining)
  }

  async function deleteReconPhoto(photoId: string, url: string) {
    if (!confirm('Delete this photo?')) return
    const path = url.split('/invoices/')[1]
    if (path) await supabase.storage.from('invoices').remove([path])
    await supabase.from('truck_recon_photos').delete().eq('id', photoId)
    const remaining = localRecon.filter(p => p.id !== photoId)
    setLocalRecon(remaining); onReconChanged(remaining)
  }

  async function onDragEnd() {
    if (dragIdx === null || dragOver === null || dragIdx === dragOver) { setDragIdx(null); setDragOver(null); return }
    const reordered = [...local]
    const [moved] = reordered.splice(dragIdx, 1)
    reordered.splice(dragOver, 0, moved)
    const updated = reordered.map((p, i) => ({ ...p, sort_order: i }))
    setLocal(updated); onChanged(updated); setDragIdx(null); setDragOver(null)
    for (const p of updated) await supabase.from('truck_photos').update({ sort_order: p.sort_order }).eq('id', p.id)
    if (updated[0]) await supabase.from('Inventory Data').update({ photo_url: updated[0].url }).eq('id', truck.id)
  }

  function ReconGallery({ photos: rPhotos, type }: { photos: ReconPhoto[]; type: 'before' | 'after' }) {
    const color    = type === 'before' ? '#ef4444' : '#22c55e'
    const label    = type === 'before' ? '📥 BEFORE RECON' : '📤 AFTER RECON'
    const isUp     = type === 'before' ? uploadingBefore : uploadingAfter
    const inputRef = type === 'before' ? beforeRef : afterRef
    return (
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color, letterSpacing: '0.1em' }}>{label}</span>
          <button onClick={() => inputRef.current?.click()} disabled={isUp}
            style={{ background: isUp ? 'var(--hover)' : `${color}22`, border: `1px solid ${color}`, color: isUp ? 'var(--text3)' : color, borderRadius: 8, padding: '5px 12px', fontSize: 11, fontWeight: 700, cursor: isUp ? 'default' : 'pointer', whiteSpace: 'nowrap' }}>
            {isUp ? 'Uploading...' : '+ Add'}
          </button>
        </div>
        {rPhotos.length === 0 ? (
          <div onClick={() => inputRef.current?.click()}
            style={{ border: `2px dashed ${color}44`, borderRadius: 10, aspectRatio: '4/3', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', gap: 6, opacity: 0.7 }}>
            <span style={{ fontSize: 24 }}>📷</span>
            <span style={{ fontSize: 11, color: 'var(--text4)' }}>Click to add photos</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
            {rPhotos.map((p, i) => (
              <div key={p.id} style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', aspectRatio: '4/3', border: `1.5px solid ${color}44`, cursor: 'zoom-in' }}
                onClick={() => setLightbox({ photos: rPhotos, idx: i })}>
                <img src={p.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                <button onClick={ev => { ev.stopPropagation(); deleteReconPhoto(p.id, p.url) }}
                  style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.65)', border: 'none', color: '#fff', borderRadius: '50%', width: 22, height: 22, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 10, color: 'var(--text4)', marginTop: 6 }}>{rPhotos.length} photo{rPhotos.length !== 1 ? 's' : ''}</div>
      </div>
    )
  }

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 500, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div onClick={e => e.stopPropagation()} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 32px 80px rgba(0,0,0,0.6)', display: 'flex', flexDirection: 'column', gap: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>Photos</div>
            <button onClick={onClose} style={{ background: 'var(--hover)', border: '1px solid var(--border)', color: 'var(--text2)', borderRadius: '50%', width: 34, height: 34, fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
          </div>
          <div style={{ display: 'flex', gap: 6, background: 'var(--hover)', borderRadius: 10, padding: 4, marginBottom: 20 }}>
            {([['gallery', '🖼 Gallery'], ['comparison', '↔ Before & After']] as const).map(([tab, label]) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: activeTab === tab ? '1px solid var(--gold)' : '1px solid transparent', background: activeTab === tab ? 'var(--active)' : 'transparent', color: activeTab === tab ? 'var(--gold)' : 'var(--text3)', fontSize: 13, fontWeight: activeTab === tab ? 700 : 400, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {label}
                {tab === 'comparison' && (beforePhotos.length > 0 || afterPhotos.length > 0) && (
                  <span style={{ marginLeft: 6, background: 'var(--gold-dim)', color: 'var(--gold)', borderRadius: 99, padding: '0 6px', fontSize: 10, fontWeight: 700 }}>{beforePhotos.length + afterPhotos.length}</span>
                )}
              </button>
            ))}
          </div>
          {activeTab === 'gallery' && (
            <>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
                <button onClick={() => fileRef.current?.click()} disabled={uploading}
                  style={{ background: uploading ? 'var(--hover)' : 'linear-gradient(135deg,#EAB308,#d97706)', border: 'none', color: uploading ? 'var(--text3)' : '#000', borderRadius: 10, padding: '10px 20px', fontSize: 14, fontWeight: 800, cursor: uploading ? 'default' : 'pointer', minHeight: 44 }}>
                  {uploading ? 'Uploading...' : '+ Add Photos'}
                </button>
                <button onClick={() => beforeRef.current?.click()} disabled={uploadingBefore}
                  style={{ background: uploadingBefore ? 'var(--hover)' : 'rgba(239,68,68,0.12)', border: '1px solid #ef4444', color: uploadingBefore ? 'var(--text3)' : '#ef4444', borderRadius: 10, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: uploadingBefore ? 'default' : 'pointer', minHeight: 44 }}>
                  {uploadingBefore ? 'Uploading...' : '📥 Before Recon'}
                </button>
                <button onClick={() => afterRef.current?.click()} disabled={uploadingAfter}
                  style={{ background: uploadingAfter ? 'var(--hover)' : 'rgba(34,197,94,0.12)', border: '1px solid #22c55e', color: uploadingAfter ? 'var(--text3)' : '#22c55e', borderRadius: 10, padding: '10px 16px', fontSize: 13, fontWeight: 700, cursor: uploadingAfter ? 'default' : 'pointer', minHeight: 44 }}>
                  {uploadingAfter ? 'Uploading...' : '📤 After Recon'}
                </button>
                {msg && <div style={{ fontSize: 12, color: msg.startsWith('✓') ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{msg}</div>}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text4)', marginBottom: 14 }}>Drag to reorder · tap to view full screen</div>
              {local.length === 0
                ? <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text4)', fontSize: 13, fontStyle: 'italic' }}>No photos yet. Click "+ Add Photos" above.</div>
                : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
                    {local.map((p, i) => (
                      <div key={p.id} draggable
                        onDragStart={() => setDragIdx(i)} onDragEnter={() => setDragOver(i)}
                        onDragEnd={onDragEnd} onDragOver={e => e.preventDefault()}
                        style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', aspectRatio: '4/3', border: `2px solid ${dragOver === i ? '#EAB308' : i === 0 ? 'rgba(234,179,8,0.5)' : 'var(--border)'}`, opacity: dragIdx === i ? 0.4 : 1, cursor: 'grab', transition: 'all 0.15s' }}>
                        <img src={p.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onClick={() => setLightbox({ photos: local, idx: i })} />
                        {i === 0 && <div style={{ position: 'absolute', top: 6, left: 6, background: '#EAB308', color: '#000', borderRadius: 4, fontSize: 9, fontWeight: 800, padding: '2px 6px' }}>COVER</div>}
                        <button onClick={() => deletePhoto(p.id, p.url)} style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.65)', border: 'none', color: '#fff', borderRadius: '50%', width: 26, height: 26, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                        <div style={{ position: 'absolute', bottom: 4, right: 6, fontSize: 14, color: 'rgba(255,255,255,0.6)', pointerEvents: 'none' }}>⠿</div>
                      </div>
                    ))}
                  </div>}
            </>
          )}
          {activeTab === 'comparison' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>Compare before and after reconditioning.</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <ReconGallery photos={beforePhotos} type="before" />
                <ReconGallery photos={afterPhotos}  type="after"  />
              </div>
            </div>
          )}
        </div>
      </div>
      <input ref={fileRef}   type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFiles} />
      <input ref={beforeRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => handleReconFiles(e, 'before')} />
      <input ref={afterRef}  type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => handleReconFiles(e, 'after')} />
      {lightbox && <Lightbox photos={lightbox.photos} startIndex={lightbox.idx} onClose={() => setLightbox(null)} />}
    </>
  )
}

function PhotoCell({ truck, photos, reconPhotos, onPhotosChanged, onReconChanged, onQueueUpdated }: {
  truck: Truck; photos: TruckPhoto[]; reconPhotos: ReconPhoto[]
  onPhotosChanged: (p: TruckPhoto[]) => void; onReconChanged: (p: ReconPhoto[]) => void; onQueueUpdated: () => void
}) {
  const [showManager, setShowManager] = useState(false)
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)
  const first = photos[0]
  return (
    <>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        {first && (
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div onClick={e => { e.stopPropagation(); setLightboxIdx(0) }}
              style={{ width: 48, height: 36, borderRadius: 6, overflow: 'hidden', cursor: 'pointer', border: '1px solid var(--border)' }}>
              <img src={first.url} alt="Truck" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            {photos.length > 1 && (
              <div onClick={e => { e.stopPropagation(); setLightboxIdx(0) }}
                style={{ position: 'absolute', top: -5, right: -7, background: '#EAB308', color: '#000', borderRadius: 99, fontSize: 9, fontWeight: 800, padding: '1px 5px', cursor: 'pointer', lineHeight: 1.5, minWidth: 16, textAlign: 'center' }}>
                {photos.length}
              </div>
            )}
          </div>
        )}
        <button onClick={e => { e.stopPropagation(); setShowManager(true) }}
          style={{ width: first ? 28 : 48, height: 36, borderRadius: 6, border: '1px dashed var(--border)', background: 'var(--hover)', color: 'var(--text3)', cursor: 'pointer', fontSize: first ? 13 : 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
          title={first ? 'Manage photos' : 'Add photos'}>
          {first ? '⊕' : '📷'}
        </button>
      </div>
      {showManager && (
        <PhotoManager truck={truck} photos={photos} reconPhotos={reconPhotos}
          onClose={() => setShowManager(false)} onChanged={onPhotosChanged}
          onReconChanged={onReconChanged} onQueueUpdated={onQueueUpdated} />
      )}
      {lightboxIdx !== null && photos.length > 0 && (
        <Lightbox photos={photos} startIndex={lightboxIdx} onClose={() => setLightboxIdx(null)} />
      )}
    </>
  )
}

function getUnique(trucks: Truck[], key: keyof Truck): string[] {
  const vals = trucks.map(t => { const v = t[key]; return v != null ? String(v) : null }).filter(Boolean) as string[]
  return Array.from(new Set(vals)).sort()
}

export default function InventoryPage() {
  const [trucks,        setTrucks]        = useState<Truck[]>([])
  const [photoMap,      setPhotoMap]      = useState<Record<string, TruckPhoto[]>>({})
  const [reconMap,      setReconMap]      = useState<Record<string, ReconPhoto[]>>({})
  const [profitMap, setProfitMap] = useState<Record<string, number | null>>({})
  const [loading,       setLoading]       = useState(true)
  const [error,         setError]         = useState<string | null>(null)
  const [search,        setSearch]        = useState('')
  const [showAddModal,  setShowAddModal]  = useState(false)
  const [isMobile,      setIsMobile]      = useState(false)
  const [viewMode,      setViewMode]      = useState<'cards' | 'table' | 'quarters'>('table')
  const [sortCol,       setSortCol]       = useState('stock_number')
  const [selectedQuarter, setSelectedQuarter] = useState('all')
  const [sortDir,          setSortDir]       = useState<SortDir>('desc')
  const [colFilters,    setColFilters]    = useState<Partial<Record<keyof Truck, string>>>({})
  const [filterPopup,   setFilterPopup]   = useState<{ col: keyof Truck; x: number; y: number } | null>(null)
  const [filterSearch,  setFilterSearch]  = useState('')
  const popupRef = useRef<HTMLDivElement>(null)
  const [newTruck, setNewTruck] = useState({
    status: 'Purchased', bought_on: new Date().toISOString().split('T')[0],
    vin: '', year: '', make: '', model: '', colour: '', kilometers: '',
    horsepower: '', ratio: '', bought_from: '', purchase_price: '',
    recondition_cost: '0', notes: '', stock_number: '',
    delivered_by: '', from_location: '', found_by: '', asking_price: '', towed_by: '',
  })
  const [editTruck,     setEditTruck]     = useState<Truck | null>(null)
  const [editForm,      setEditForm]      = useState<Partial<Truck>>({})
  const [alertQueue,    setAlertQueue]    = useState(0)
  const [sendingAlerts, setSendingAlerts] = useState(false)
  const [quickFilter,   setQuickFilter]   = useState('')

  useEffect(() => {
    loadAll()
    const check = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (mobile) setViewMode('cards')
    }
    check(); window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) { setFilterPopup(null); setFilterSearch('') }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function loadAll() {
    setLoading(true)
    const [{ data: truckData, error: truckErr }, { data: photoData }, { data: reconData }, { data: profitData }] = await Promise.all([
      supabase.from('Inventory Data').select('*'),
      supabase.from('truck_photos').select('*').order('sort_order'),
      supabase.from('truck_recon_photos').select('*').order('sort_order'),
      supabase.from('truck_profit_summary').select('truck_id, net_profit'),
    ])
    if (truckErr) { setError(truckErr.message); setLoading(false); return }
    setTrucks(truckData || [])
    const pMap: Record<string, TruckPhoto[]> = {}
    for (const p of (photoData || []) as TruckPhoto[]) {
      if (!pMap[p.truck_id]) pMap[p.truck_id] = []
      pMap[p.truck_id].push(p)
    }
    setPhotoMap(pMap)

    const rMap: Record<string, ReconPhoto[]> = {}
    for (const p of (reconData || []) as ReconPhoto[]) {
      if (!rMap[p.truck_id]) rMap[p.truck_id] = []
      rMap[p.truck_id].push(p)
    }
    setReconMap(rMap)

    const pftMap: Record<string, number | null> = {}
    for (const p of (profitData || []) as any[]) { pftMap[p.truck_id] = p.net_profit }
    setProfitMap(pftMap)

    const { count } = await supabase.from('alert_queue').select('*', { count: 'exact', head: true })
    setAlertQueue(count || 0)
    setLoading(false)
}

  function updatePhotosForTruck(truckId: string, newPhotos: TruckPhoto[]) { setPhotoMap(prev => ({ ...prev, [truckId]: newPhotos })) }
  function updateReconForTruck(truckId: string, newPhotos: ReconPhoto[]) { setReconMap(prev => ({ ...prev, [truckId]: newPhotos })) }

  async function generateStockNumber(): Promise<string> {
    const { data } = await supabase
      .from('Inventory Data')
      .select('stock_number')
      .not('stock_number', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1)
    const last = data?.[0]?.stock_number
    if (last && /^A&S-\d{6}$/.test(last)) {
      const num = parseInt(last.replace('A&S-', '')) + 1
      return `A&S-${String(num).padStart(6, '0')}`
    }
    // fallback: count all trucks
    const { count } = await supabase.from('Inventory Data').select('*', { count: 'exact', head: true })
    return `A&S-${String((count || 0) + 1).padStart(6, '0')}`
  }

  async function addTruck() {
    if (!newTruck.vin) return alert('VIN is required')
    let stockNum = newTruck.stock_number || null
    if (!stockNum) stockNum = await generateStockNumber()
    const { error } = await supabase.from('Inventory Data').insert([{
      status: newTruck.status, bought_on: newTruck.bought_on, vin: newTruck.vin,
      year: parseInt(newTruck.year) || null, make: newTruck.make || null,
      model: newTruck.model || null, colour: newTruck.colour || null,
      kilometers: parseInt(newTruck.kilometers) || null, bought_from: newTruck.bought_from || null,
      purchase_price: parseFloat(newTruck.purchase_price) || 0,
      recondition_cost: parseFloat(newTruck.recondition_cost) || 0,
      payment_status: 'N/A', notes: newTruck.notes || null,
      horsepower: parseInt(newTruck.horsepower) || null,
      ratio: newTruck.ratio || null,
      delivered_by: newTruck.delivered_by || null,
      from_location: newTruck.from_location || null,
      found_by: newTruck.found_by || null,
      stock_number: stockNum,
      asking_price: parseFloat(newTruck.asking_price) || null,
      towed_by: newTruck.delivered_by === 'Towed' ? (newTruck.towed_by || null) : null,
    }])
    if (error) return alert('Error: ' + error.message)
    setShowAddModal(false)
    setNewTruck({ status: 'Purchased', bought_on: new Date().toISOString().split('T')[0], vin: '', year: '', make: '', model: '', colour: '', kilometers: '', horsepower: '', ratio: '', bought_from: '', purchase_price: '', recondition_cost: '0', notes: '', stock_number: '', delivered_by: '', from_location: '', found_by: '', asking_price: '', towed_by: '' })
    loadAll()
  }
  async function deleteTruck(id: string) {
    if (!confirm('Delete this truck?')) return
    await supabase.from('Inventory Data').delete().eq('id', id)
    loadAll()
  }

  function openEdit(truck: Truck, e: React.MouseEvent) {
    e.stopPropagation()
    setEditTruck(truck)
    setEditForm({
      status: truck.status, bought_on: truck.bought_on, vin: truck.vin,
      year: truck.year, make: truck.make, model: truck.model,
      colour: truck.colour, kilometers: truck.kilometers,
      bought_from: truck.bought_from, purchase_price: truck.purchase_price,
      recondition_cost: truck.recondition_cost, sold_price: truck.sold_price,
      date_sold: truck.date_sold, customer: truck.customer,
      payment_status: truck.payment_status, notes: truck.notes,
      stock_number: truck.stock_number, horsepower: truck.horsepower,
      ratio: truck.ratio, found_by: truck.found_by,
      delivered_by: truck.delivered_by, from_location: truck.from_location,
      asking_price: truck.asking_price,
      towed_by: truck.towed_by || null,
      eta_recon: truck.eta_recon || null,
    })
  }

  async function saveEdit() {
    if (!editTruck) return
    const payload = {
      ...editForm,
      year: editForm.year ? Number(editForm.year) : null,
      kilometers: editForm.kilometers ? Number(editForm.kilometers) : null,
      purchase_price: editForm.purchase_price ? Number(editForm.purchase_price) : null,
      recondition_cost: editForm.recondition_cost ? Number(editForm.recondition_cost) : null,
      sold_price: editForm.sold_price ? Number(editForm.sold_price) : null,
      horsepower: editForm.horsepower ? Number(editForm.horsepower) : null,
      asking_price: editForm.asking_price ? Number(editForm.asking_price) : null,
      date_sold: editForm.date_sold || null,
      customer: editForm.customer || null,
      bought_from: editForm.bought_from || null,
      colour: editForm.colour || null,
      notes: editForm.notes || null,
      stock_number: editForm.stock_number || null,
      ratio: editForm.ratio || null,
      found_by: editForm.found_by || null,
      delivered_by: editForm.delivered_by || null,
      from_location: editForm.from_location || null,
      towed_by: editForm.delivered_by === 'Towed' ? (editForm.towed_by || null) : null,
      eta_recon: editForm.eta_recon || null,
    }
    const { error } = await supabase.from('Inventory Data').update(payload).eq('id', editTruck.id)
    if (error) { alert('Error: ' + error.message); return }
    setTrucks(prev => prev.map(t => t.id === editTruck.id ? { ...t, ...payload } : t))
    setEditTruck(null)  
  }

  function handleSort(col: keyof Truck) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('asc') }
  }

  async function sendAlerts() {
    if (!confirm(`Send email to all subscribers with ${alertQueue} truck${alertQueue > 1 ? 's' : ''}?`)) return
    setSendingAlerts(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/send-alerts', {
        method: 'POST',
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
      })
      const data = await res.json().catch(() => ({ success: false, error: `Server returned ${res.status}` }))
      if (data.success) { alert(`✅ Email sent with ${data.trucksSent} truck${data.trucksSent > 1 ? 's' : ''}!`); setAlertQueue(0) }
      else {
        if (data.details) console.error('Brevo response:', data.details)
        alert('Error: ' + data.error)
      }
    } catch (e) {
      alert('Error: ' + String(e))
    } finally {
      setSendingAlerts(false)
    }
  }

const filtered = trucks
    .filter(t => {
      const q = search.toLowerCase()
      if (q && ![t.vin, t.make, t.model, t.customer, t.bought_from, t.stock_number].some(v => v?.toLowerCase().includes(q))) return false
      for (const [col, val] of Object.entries(colFilters)) {
        if (!val) continue; const tv = (t as any)[col]
        if (tv == null || String(tv) !== val) return false
      }
      return true
    })
    .filter(t => {
      if (quickFilter === 'instock') return t.status !== 'Sold'
      if (quickFilter === 'sold') return t.status === 'Sold'
      if (quickFilter === 'pending') return t.payment_status === 'Unpaid'
      if (quickFilter.startsWith('Q')) return getQuarter(t.bought_on) === quickFilter
      return true
    })
    .sort((a, b) => {
      const av = (a as any)[sortCol]; const bv = (b as any)[sortCol]
      if (av == null && bv == null) return 0
      if (av == null) return 1; if (bv == null) return -1
      const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv))
      return sortDir === 'asc' ? cmp : -cmp
    })

  const inStock = trucks.filter(t => t.status !== 'Sold').length
  const sold    = trucks.filter(t => t.status === 'Sold').length
  const pend    = trucks.filter(t => t.payment_status === 'Unpaid').length
  const activeFilterCount = Object.values(colFilters).filter(Boolean).length
  function clearAllFilters() { setColFilters({}) }

function getQuarter(dateStr: string | null): string | null {
    if (!dateStr) return null
    const d = new Date(dateStr + 'T12:00:00')
    if (isNaN(d.getTime())) return null
    return `Q${Math.ceil((d.getMonth() + 1) / 3)} ${d.getFullYear()}`
  }

  const quarterMap: Record<string, Truck[]> = {}
  for (const t of filtered) {
    const q = getQuarter(t.bought_on) || 'Unknown'
    if (!quarterMap[q]) quarterMap[q] = []
    quarterMap[q].push(t)
  }
  const quarters = Object.keys(quarterMap).sort((a, b) => {
    if (a === 'Unknown') return 1; if (b === 'Unknown') return -1
    const [qa, ya] = a.split(' '); const [qb, yb] = b.split(' ')
    return Number(ya) !== Number(yb) ? Number(yb) - Number(ya) : Number(qb[1]) - Number(qa[1])
  })
  const IS: React.CSSProperties = { background: 'var(--input-bg)', border: '1px solid var(--input-border)', borderRadius: 8, padding: '10px 14px', color: 'var(--text)', fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box', fontFamily: 'system-ui,sans-serif' }
  const LS: React.CSSProperties = { fontSize: 13, color: 'var(--text2)', marginBottom: 6, display: 'block', fontWeight: 500 }
  const TD: React.CSSProperties = { padding: '12px 14px', color: 'var(--text)', whiteSpace: 'nowrap', fontSize: 15 }

type Col = { key: keyof Truck | 'allIn' | 'profit'; label: string; sortKey?: keyof Truck; filterable?: boolean }
const cols: Col[] = [
  { key: 'status',           label: 'Status',        sortKey: 'status',           filterable: true },
  { key: 'bought_on',        label: 'Bought On',     sortKey: 'bought_on',        filterable: true },
  { key: 'vin',              label: 'VIN',           sortKey: 'vin' },
  { key: 'year',             label: 'Year',          sortKey: 'year',             filterable: true },
  { key: 'make',             label: 'Make',          sortKey: 'make',             filterable: true },
  { key: 'model',            label: 'Model',         sortKey: 'model',            filterable: true },
  { key: 'colour',           label: 'Colour',        sortKey: 'colour',           filterable: true },
  { key: 'kilometers',       label: 'KMs',           sortKey: 'kilometers' },
  { key: 'horsepower',       label: 'Horsepower',    sortKey: 'horsepower' },
  { key: 'ratio',            label: 'Ratio',         sortKey: 'ratio' },
  { key: 'found_by',         label: 'Found By',      sortKey: 'found_by',         filterable: true },
  { key: 'delivered_by',     label: 'Brought In',    sortKey: 'delivered_by',     filterable: true },
  { key: 'towed_by',         label: 'Towed By',      sortKey: 'towed_by' },        
  { key: 'from_location',    label: 'From (Location)',          sortKey: 'from_location' },
  { key: 'bought_from',      label: 'Bought From',   sortKey: 'bought_from',      filterable: true },
  { key: 'purchase_price',   label: 'Purchase',      sortKey: 'purchase_price' },
  { key: 'recondition_cost', label: 'Recon',         sortKey: 'recondition_cost' },
  { key: 'eta_recon',        label: 'ETA Recon',     sortKey: 'eta_recon' },
  { key: 'allIn',            label: 'All-In' },
  { key: 'asking_price',     label: 'Asking Price',  sortKey: 'asking_price' },
  { key: 'date_sold',        label: 'Date Sold',     sortKey: 'date_sold',        filterable: true },
  { key: 'customer',         label: 'Customer',      sortKey: 'customer',         filterable: true },
  { key: 'sold_price',       label: 'Sold Price',    sortKey: 'sold_price' },
  { key: 'profit',           label: 'Profit' },
  { key: 'payment_status',   label: 'Payment',       sortKey: 'payment_status',   filterable: true },
]

  const popupValues = filterPopup
    ? getUnique(trucks, filterPopup.col).filter(v => !filterSearch || v.toLowerCase().includes(filterSearch.toLowerCase()))
    : []

  return (
    <>
      <style>{`
        @keyframes spin { to { transform:rotate(360deg) } }
        .inv-card { background:var(--card-bg); border:1px solid var(--card-border); border-radius:14px; padding:16px; cursor:pointer; transition:all 0.18s; }
        .inv-card:hover { border-color:var(--gold); }
        .inv-card:active { transform:scale(0.99); }
        .th-btn { display:flex; align-items:center; gap:4px; background:none; border:none; color:var(--text); cursor:pointer; font-size:14px; font-weight:600; letter-spacing:0.06em; padding:0; white-space:nowrap; transition:color 0.15s; }
        .th-btn:hover { color:var(--gold); }
        .th-btn.active { color:var(--gold); }
        @media (max-width:767px) { .inv-card { border-radius:12px; padding:14px; } }
      `}</style>

      <main style={{ padding: isMobile ? '16px' : '24px 20px', background: 'var(--bg)', minHeight: '100vh', color: 'var(--text)', fontFamily: 'system-ui,sans-serif' }}>

        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom: isMobile ? 14 : 20 }}>
          <div>
            <div style={{ fontSize:11, color:'var(--gold)', letterSpacing:'0.15em', fontWeight:700, marginBottom:4, opacity:0.7 }}>FLEET</div>
            <h1 style={{ fontSize: isMobile ? 22 : 28, fontWeight:800, color:'var(--text)', letterSpacing:'-0.03em' }}>Inventory</h1>
          </div>
          <div style={{ display:'flex', gap:8, alignItems:'center' }}>
            {alertQueue > 0 && (
              <button onClick={sendAlerts} disabled={sendingAlerts}
                style={{ background: sendingAlerts ? 'var(--hover)' : 'linear-gradient(135deg,#22c55e,#16a34a)', border:'none', color:'#000', borderRadius:99, padding:'9px 20px', fontSize:13, fontWeight:800, cursor: sendingAlerts ? 'default' : 'pointer', boxShadow:'0 4px 16px rgba(34,197,94,0.35)', minHeight:44 }}>
                {sendingAlerts ? 'Sending...' : `📬 Send Alerts (${alertQueue})`}
              </button>
            )}
            <button onClick={() => setShowAddModal(true)} style={{ background:'linear-gradient(135deg,#EAB308,#d97706)', border:'none', color:'#000', borderRadius:99, padding: isMobile ? '10px 18px' : '9px 20px', fontSize: isMobile ? 14 : 13, fontWeight:800, cursor:'pointer', boxShadow:'0 4px 16px rgba(234,179,8,0.35)', minHeight:44 }}>+ Add</button>
          </div>
        </div>

        <div style={{ height:1, background:'linear-gradient(90deg,var(--gold),transparent)', marginBottom: isMobile ? 14 : 20 }} />

        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap', alignItems:'center' }}>
          {[{ label:'Total', value:trucks.length, color:'var(--text2)', filter: '' }, { label:'In Stock', value:inStock, color:'var(--gold)', filter: 'instock' }, { label:'Sold', value:sold, color:'var(--green)', filter: 'sold' }, { label:'Pending', value:pend, color:'var(--orange)', filter: 'pending' }].map(s => (
            <div key={s.label} onClick={() => setQuickFilter(qf => qf === s.filter ? '' : s.filter)}
              style={{ background:'var(--card-bg)', border:`1px solid ${quickFilter === s.filter ? s.color : 'var(--card-border)'}`, borderRadius:99, padding:'5px 12px', fontSize:14, color:'var(--text2)', cursor:'pointer', transition:'all 0.15s' }}>
              {s.label} <span style={{ color:s.color, fontWeight:700 }}>{s.value}</span>
            </div>
          ))}
          </div>
          {activeFilterCount > 0 && (
            <button onClick={clearAllFilters} style={{ background:'var(--gold-dim)', border:'1px solid var(--gold)', borderRadius:99, padding:'5px 12px', fontSize:11, color:'var(--gold)', fontWeight:700, cursor:'pointer' }}>
              {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} × clear
            </button>
          )}
          {!isMobile && (
            <div style={{ marginLeft:'auto', display:'flex', background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:8, overflow:'hidden' }}>
          {(['cards','table','quarters'] as const).map(m => (
            <button key={m} onClick={() => setViewMode(m)} style={{ padding:'6px 14px', fontSize:13, cursor:'pointer', border:'none', background: viewMode===m ? 'var(--gold)' : 'transparent', color: viewMode===m ? '#000' : 'var(--text3)', fontWeight: viewMode===m ? 700 : 400, transition:'all 0.15s' }}>
            {m === 'cards' ? '▦' : m === 'table' ? '☰' : '⊞'}
            </button>
          ))}
            </div>
          )}

        <div style={{ display:'flex', gap:8, marginBottom:12, flexWrap:'wrap' }}>
          <div style={{ position:'relative', flex:1, minWidth: isMobile ? '100%' : 200 }}>
            <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'var(--text3)', fontSize:15 }}>🔍</span>
            <input style={{ ...IS, paddingLeft:36, minHeight:44 }} placeholder="Search VIN, Make, Model, Stock #..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        {!loading && !error && viewMode === 'quarters' && (
          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            {/* Quarter dropdown filter */}
            <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
              <span style={{ fontSize:13, color:'var(--text3)' }}>Showing</span>
              <select
                value={selectedQuarter}
                onChange={e => setSelectedQuarter(e.target.value)}
                style={{ background:'var(--input-bg)', border:'1px solid var(--input-border)', borderRadius:8, padding:'8px 14px', color:'var(--text)', fontSize:13, outline:'none', cursor:'pointer', minHeight:38 }}>
                <option value="all">All quarters</option>
                {quarters.map(q => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
              <span style={{ fontSize:12, color:'var(--text4)', background:'var(--hover)', border:'1px solid var(--border)', borderRadius:99, padding:'2px 10px' }}>
                {selectedQuarter === 'all' ? `${quarters.length} quarters` : `${quarterMap[selectedQuarter]?.length || 0} trucks`}
              </span>
            </div>
            {(selectedQuarter === 'all' ? quarters : quarters.filter(q => q === selectedQuarter)).map(q => {
              const qTrucks = quarterMap[q]
              const totalSpend  = qTrucks.reduce((s,t) => s + (t.purchase_price||0) + (t.recondition_cost||0), 0)
              const totalRev    = qTrucks.filter(t => t.sold_price != null).reduce((s,t) => s + (t.sold_price||0), 0)
              const totalProfit = qTrucks.filter(t => t.sold_price != null).reduce((s,t) => s + (t.sold_price||0) - (t.purchase_price||0) - (t.recondition_cost||0), 0)
              const soldCount   = qTrucks.filter(t => t.status === 'Sold').length
              const inStockQ    = qTrucks.filter(t => t.status !== 'Sold').length
              return (
                <div key={q} style={{ background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:14, overflow:'hidden' }}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 18px', borderBottom:'1px solid var(--border)', background:'var(--surface)' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                      <span style={{ fontSize:16, fontWeight:800, color:'var(--gold)', letterSpacing:'-0.02em' }}>{q}</span>
                      <span style={{ fontSize:12, color:'var(--text4)', fontWeight:500 }}>{qTrucks.length} truck{qTrucks.length !== 1 ? 's' : ''}</span>
                      {inStockQ > 0 && <span style={{ background:'var(--gold-dim)', color:'var(--gold)', border:'1px solid var(--gold)', borderRadius:99, padding:'2px 8px', fontSize:10, fontWeight:700 }}>{inStockQ} in stock</span>}
                      {soldCount > 0 && <span style={{ background:'var(--green-dim)', color:'var(--green)', border:'1px solid var(--green)', borderRadius:99, padding:'2px 8px', fontSize:10, fontWeight:700 }}>{soldCount} sold</span>}
                    </div>
                    <div style={{ display:'flex', gap:20, alignItems:'center' }}>
                      {[
                        { l:'SPEND',   v: `$${totalSpend.toLocaleString('en-CA',{minimumFractionDigits:0})}`, c:'var(--text2)' },
                        { l:'REVENUE', v: totalRev > 0 ? `$${totalRev.toLocaleString('en-CA',{minimumFractionDigits:0})}` : '—', c:'var(--blue)' },
                        { l:'PROFIT',  v: soldCount > 0 ? `${totalProfit<0?'-':''}$${Math.abs(totalProfit).toLocaleString('en-CA',{minimumFractionDigits:0})}` : '—', c: totalProfit>=0 ? 'var(--green)' : 'var(--red)' },
                      ].map(s => (
                        <div key={s.l} style={{ textAlign:'right' }}>
                          <div style={{ fontSize:9, color:'var(--text4)', letterSpacing:'0.1em', fontWeight:700, marginBottom:2 }}>{s.l}</div>
                          <div style={{ fontSize:14, fontWeight:800, color:s.c }}>{s.v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(260px, 1fr))', gap:1, background:'var(--border2)' }}>
                    {qTrucks.sort((a,b) => (a.bought_on||'').localeCompare(b.bought_on||'')).map(truck => {
                      const allIn  = (truck.purchase_price||0) + (truck.recondition_cost||0)
                      const profit = truck.sold_price != null
                        ? truck.sold_price - (truck.purchase_price || 0) - (truck.recondition_cost || 0)
                        : null                 
                      const sc     = statusColors[truck.status] || { bg:'rgba(255,255,255,0.04)', color:'#888', border:'rgba(255,255,255,0.1)' }
                      const photos = photoMap[truck.id] || []
                      return (
                        <div key={truck.id} onClick={() => window.location.href = `/inventory/${truck.id}`}
                          style={{ background:'var(--card-bg)', padding:'12px 14px', cursor:'pointer', transition:'background 0.15s' }}
                          onMouseEnter={e => (e.currentTarget.style.background='var(--hover)')}
                          onMouseLeave={e => (e.currentTarget.style.background='var(--card-bg)')}>
                          <div style={{ display:'flex', alignItems:'flex-start', gap:10, marginBottom:8 }}>
                            {photos[0] && <img src={photos[0].url} alt="" style={{ width:48, height:36, objectFit:'cover', borderRadius:6, flexShrink:0, border:'1px solid var(--border)' }} />}
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:2, flexWrap:'wrap' }}>
                                {truck.stock_number && <span style={{ fontSize:9, fontFamily:'monospace', fontWeight:800, color:'var(--gold)', background:'var(--gold-dim)', border:'1px solid var(--gold)', borderRadius:4, padding:'1px 5px' }}>{truck.stock_number}</span>}
                                <span style={{ background:sc.bg, color:sc.color, border:`1px solid ${sc.border}`, borderRadius:99, padding:'1px 7px', fontSize:9, fontWeight:600 }}>{truck.status}</span>
                              </div>
                              <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{truck.year} {truck.make} {truck.model}</div>
                              <div style={{ fontSize:11, color:'var(--text4)', fontFamily:'monospace', marginTop:1 }}>{truck.vin}</div>
                            </div>
                          </div>
                          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:6 }}>
                            {[
                              { l:'ALL-IN', v:`$${allIn.toLocaleString('en-CA',{minimumFractionDigits:0})}`, c:'var(--text2)' },
                              { l:'SOLD',   v: truck.sold_price ? `$${truck.sold_price.toLocaleString('en-CA',{minimumFractionDigits:0})}` : '—', c:'var(--text2)' },
                              { l:'PROFIT', v: profit==null ? '—' : `${profit<0?'-':''}$${Math.abs(profit).toLocaleString('en-CA',{minimumFractionDigits:0})}`, c: profit==null?'var(--text4)':profit>=0?'var(--green)':'var(--red)' },
                            ].map(s => (
                              <div key={s.l} style={{ background:'var(--hover)', borderRadius:6, padding:'5px 7px' }}>
                                <div style={{ fontSize:8, color:'var(--text4)', letterSpacing:'0.08em', fontWeight:700, marginBottom:2 }}>{s.l}</div>
                                <div style={{ fontSize:12, fontWeight:700, color:s.c }}>{s.v}</div>
                              </div>
                            ))}
                          </div>
                          {truck.customer && <div style={{ fontSize:11, color:'var(--text3)', marginTop:6 }}>→ {truck.customer}</div>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
            <div style={{ textAlign:'center', padding:'12px 0', fontSize:12, color:'var(--text4)' }}>{filtered.length} of {trucks.length} trucks across {quarters.length} quarters</div>
          </div>
        )}
        {loading ? (
          <div style={{ display:'flex', justifyContent:'center', padding:60 }}>
            <div style={{ width:36, height:36, border:'2px solid transparent', borderTopColor:'var(--gold)', borderRadius:'50%', animation:'spin 0.7s linear infinite' }} />
          </div>
        ) : error ? (
          <div style={{ textAlign:'center', padding:60, color:'var(--red)' }}>Error: {error}</div>
        ) : (viewMode === 'cards' || isMobile) ? (

          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {filtered.length === 0
              ? <div style={{ textAlign:'center', padding:48, color:'var(--text4)' }}>No trucks found</div>
              : filtered.map(truck => {
                const photos      = photoMap[truck.id] || []
                const reconPhotos = reconMap[truck.id] || []
                const allIn  = (truck.purchase_price||0) + (truck.recondition_cost||0)
                const profit = profitMap[truck.id] !== undefined ? profitMap[truck.id] : (truck.sold_price != null ? truck.sold_price - allIn : null)
                const sc = statusColors[truck.status] || { bg:'rgba(255,255,255,0.04)', color:'#888', border:'rgba(255,255,255,0.1)' }
                return (
                  <div key={truck.id} className="inv-card" onClick={() => window.location.href = `/inventory/${truck.id}`}>
                    <div style={{ display:'flex', gap:12, alignItems:'flex-start', marginBottom:12 }}>
                      <div onClick={e => e.stopPropagation()} style={{ flexShrink:0 }}>
                        <PhotoCell truck={truck} photos={photos} reconPhotos={reconPhotos}
                          onPhotosChanged={p => updatePhotosForTruck(truck.id, p)}
                          onReconChanged={p => updateReconForTruck(truck.id, p)}
                          onQueueUpdated={async () => { const { count } = await supabase.from('alert_queue').select('*', { count: 'exact', head: true }); setAlertQueue(count || 0) }} />
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8 }}>
                          <div style={{ minWidth:0 }}>
                            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:2 }}>
                              {truck.stock_number && (
                                <span style={{ fontSize:10, fontFamily:'monospace', fontWeight:800, color:'var(--gold)', background:'var(--gold-dim)', border:'1px solid var(--gold)', borderRadius:6, padding:'2px 7px', flexShrink:0, letterSpacing:'0.05em' }}>
                                  {truck.stock_number}
                                </span>
                              )}
                              <span style={{ fontSize: isMobile ? 16 : 18, fontWeight:700, color:'var(--text)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                                {truck.year} {truck.make} {truck.model}
                              </span>
                            </div>
                            <div style={{ fontSize:14, color:'var(--text3)', marginTop:3, fontFamily:'monospace' }}>{truck.vin}</div>
                          </div>
                          <div style={{ display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
                            <span style={{ background:sc.bg, color:sc.color, border:`1px solid ${sc.border}`, borderRadius:99, padding:'3px 10px', fontSize:11, fontWeight:600, whiteSpace:'nowrap' }}>{truck.status}</span>
                            {!isMobile && (<>
                              <button onClick={e => openEdit(truck,e)} style={{ background:'none', border:'none', color:'var(--text4)', cursor:'pointer', fontSize:13, padding:4, minWidth:32, minHeight:32 }}>✏️</button>
                              <button onClick={e => { e.stopPropagation(); deleteTruck(truck.id) }} style={{ background:'none', border:'none', color:'var(--text4)', cursor:'pointer', fontSize:14, padding:4, minWidth:32, minHeight:32 }}>🗑</button>
                            </>)}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap: isMobile ? 8 : 12, marginBottom:10 }}>
                      {[
                      { l:'PURCHASE', v: money(truck.purchase_price||0), c:'var(--text)' },
                      { l:'ALL-IN',   v: money(allIn), c:'var(--text)' },
                      { l:'PROFIT',   v: profit==null ? '—' : `${profit<0?'-':''}${money(Math.abs(profit))}`, c: profit==null ? 'var(--text4)' : profit>=0 ? 'var(--green)' : 'var(--red)' },
                      ].map(s => (
                        <div key={s.l} style={{ background:'var(--hover)', borderRadius:8, padding:'8px 10px' }}>
                          <div style={{ fontSize:9, color:'var(--text4)', marginBottom:3, letterSpacing:'0.1em', fontWeight:600 }}>{s.l}</div>
                          <div style={{ fontSize: isMobile ? 15 : 16, fontWeight:700, color:s.c }}>{s.v}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
                      {truck.kilometers && <span style={{ fontSize:11, color:'var(--text3)' }}>🚛 {truck.kilometers.toLocaleString()} km</span>}
                      {truck.bought_on && <span style={{ fontSize:11, color:'var(--text3)' }}>📅 {fmt(truck.bought_on)}</span>}
                      {truck.found_by && <span style={{ fontSize:11, color:'var(--gold)', fontWeight:600 }}>🔍 {truck.found_by}</span>}
                      {truck.customer && <span style={{ fontSize:11, color:'var(--text2)', fontWeight:500 }}>→ {truck.customer}</span>}
                      {truck.asking_price && <span style={{ fontSize:11, color:'var(--blue)', fontWeight:600 }}>Ask: ${truck.asking_price.toLocaleString()}</span>}
                      {truck.payment_status && truck.payment_status !== 'N/A' && (
                        <span style={{ background: truck.payment_status==='Paid' ? 'var(--green-dim)' : 'var(--red-dim)', color: truck.payment_status==='Paid' ? 'var(--green)' : 'var(--red)', borderRadius:99, padding:'2px 8px', fontSize:10, fontWeight:600 }}>{truck.payment_status}</span>
                      )}
                      {isMobile && (
                        <div style={{ marginLeft:'auto', display:'flex', gap:4 }}>
                          <button onClick={e => openEdit(truck,e)} style={{ background:'var(--hover)', border:'1px solid var(--border)', color:'var(--text3)', cursor:'pointer', fontSize:13, padding:'6px 10px', borderRadius:6, minHeight:36 }}>✏️</button>
                          <button onClick={e => { e.stopPropagation(); deleteTruck(truck.id) }} style={{ background:'var(--hover)', border:'1px solid var(--border)', color:'var(--red)', cursor:'pointer', fontSize:13, padding:'6px 10px', borderRadius:6, minHeight:36 }}>🗑</button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            <div style={{ textAlign:'center', padding:'12px 0', fontSize:12, color:'var(--text4)' }}>{filtered.length} of {trucks.length} trucks</div>
          </div>

        ) : (

          <div style={{ background:'var(--card-bg)', border:'1px solid var(--card-border)', borderRadius:14, overflow:'hidden' }}>
          <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 'calc(100vh - 260px)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
                <thead>
                <tr style={{ borderBottom:'2px solid var(--gold)', position:'sticky', top:0, zIndex:10, background:'var(--surface)', boxShadow:'0 2px 8px rgba(0,0,0,0.18)' }}><th style={{ padding:'12px 12px', textAlign:'left', color:'var(--text)', fontWeight:600, fontSize:14, letterSpacing:'0.06em', whiteSpace:'nowrap' }}>STOCK #</th><th style={{ padding:'12px 12px', textAlign:'left', color:'var(--text)', fontWeight:600, fontSize:14, letterSpacing:'0.06em', whiteSpace:'nowrap' }}>PHOTO</th>{cols.map(col => {
                      const isActive = sortCol === col.sortKey
                      return (
                        <th key={col.key} style={{ padding:'12px 12px', textAlign:'left', whiteSpace:'nowrap', userSelect:'none' }}>
                          {col.sortKey
                            ? <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                                <button className={`th-btn${isActive ? ' active' : ''}`} onClick={() => handleSort(col.sortKey!)}>
                                  {col.label}
                                  {isActive && <span style={{ fontSize:9, marginLeft:2 }}>{sortDir==='asc' ? '▲' : '▼'}</span>}
                                </button>
                                {col.filterable && (
                                  <button
                                    onClick={e => {
                                      e.stopPropagation()
                                      const rect = (e.target as HTMLElement).getBoundingClientRect()
                                      setFilterPopup(prev =>
                                        prev?.col === col.sortKey ? null : { col: col.sortKey as keyof Truck, x: rect.left, y: rect.bottom + 4 }
                                      )
                                      setFilterSearch('')
                                    }}
                                    style={{
                                      background: colFilters[col.sortKey as keyof Truck] ? 'var(--gold-dim)' : 'none',
                                      border: `1px solid ${colFilters[col.sortKey as keyof Truck] ? 'var(--gold)' : 'var(--border)'}`,
                                      color: colFilters[col.sortKey as keyof Truck] ? 'var(--gold)' : 'var(--text4)',
                                      borderRadius: 4, width: 18, height: 18, fontSize: 10, cursor: 'pointer',
                                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                      fontWeight: 700, lineHeight: 1,
                                    }}
                                    title={`Filter by ${col.label}`}
                                  >
                                    {colFilters[col.sortKey as keyof Truck] ? '●' : '▾'}
                                  </button>
                                )}
                              </div>
                            : <span style={{ fontSize:14, color:'var(--text)', fontWeight:600, letterSpacing:'0.06em' }}>{col.label}</span>}
                        </th>
                      )
                    })}
                  <th style={{ padding:'12px 12px' }} />
                    </tr>
                  </thead>
                <tbody>
                  {filtered.length === 0
                    ? <tr><td colSpan={cols.length+3} style={{ padding:48, textAlign:'center', color:'var(--text4)' }}>No trucks found</td></tr>
                    : filtered.map(truck => {
                      const photos      = photoMap[truck.id] || []
                      const reconPhotos = reconMap[truck.id] || []
                      const allIn  = (truck.purchase_price||0) + (truck.recondition_cost||0)
                      const profit = profitMap[truck.id] !== undefined ? profitMap[truck.id] : (truck.sold_price != null ? truck.sold_price - allIn : null)
                      const sc = statusColors[truck.status] || { bg:'rgba(255,255,255,0.04)', color:'#888', border:'rgba(255,255,255,0.1)' }
                      return (
                        <tr key={truck.id} onClick={() => window.location.href = `/inventory/${truck.id}`} style={{ borderBottom:'1px solid var(--border2)', cursor:'pointer', transition:'background 0.15s' }} onMouseEnter={e => (e.currentTarget.style.background='var(--hover)')} onMouseLeave={e => (e.currentTarget.style.background='transparent')}><td style={{ padding:'10px 12px', fontFamily:'monospace', fontSize:13, fontWeight:700, color:'var(--gold)', whiteSpace:'nowrap' }}>
                            {truck.stock_number || '—'}
                          </td>
                          <td style={{ padding:'8px 12px' }} onClick={e => e.stopPropagation()}>
                            <PhotoCell truck={truck} photos={photos} reconPhotos={reconPhotos}
                              onPhotosChanged={p => updatePhotosForTruck(truck.id, p)}
                              onReconChanged={p => updateReconForTruck(truck.id, p)}
                              onQueueUpdated={async () => { const { count } = await supabase.from('alert_queue').select('*', { count: 'exact', head: true }); setAlertQueue(count || 0) }} />
                          </td>
                          <td style={{ padding:'10px 12px' }}>
                            <span style={{ background:sc.bg, color:sc.color, border:`1px solid ${sc.border}`, borderRadius:99, padding:'2px 8px', fontSize:11, fontWeight:600, whiteSpace:'nowrap' }}>{truck.status}</span>
                          </td>
                          <td style={TD}>{fmt(truck.bought_on)}</td>
                          <td style={{ ...TD, fontFamily:'monospace', fontSize:15 }}>{truck.vin}</td>
                          <td style={TD}>{truck.year || '—'}</td>
                          <td style={TD}>{truck.make || '—'}</td>
                          <td style={TD}>{truck.model || '—'}</td>
                          <td style={TD}>{truck.colour || '—'}</td>
                          <td style={TD}>{truck.kilometers ? Number(truck.kilometers).toLocaleString() : '—'}</td>
                          <td style={TD}>{truck.horsepower ? truck.horsepower.toLocaleString() : '—'}</td>
                          <td style={TD}>{truck.ratio || '—'}</td>
                          <td style={{ ...TD, color:'var(--gold)', fontWeight:600 }}>{truck.found_by || '—'}</td>
                          <td style={TD}>{truck.delivered_by || '—'}</td>
                          <td style={TD}>{truck.towed_by || '—'}</td>
                          <td style={TD}>{truck.from_location || '—'}</td>
                          <td style={TD}>{truck.bought_from || '—'}</td>
                          <td style={TD}>{money(truck.purchase_price||0)}</td>
                          <td style={TD}>{money(truck.recondition_cost||0)}</td>
                          <td style={TD}>{truck.eta_recon ? fmt(truck.eta_recon) : '—'}</td>
                          <td style={TD}>{money(allIn)}</td>
                          <td style={{ ...TD, color:'var(--blue)', fontWeight:600 }}>{money(truck.asking_price)}</td>
                          <td style={TD}>{truck.date_sold ? fmt(truck.date_sold) : '—'}</td>
                          <td style={TD}>{truck.customer || '—'}</td>
                          <td style={TD}>{money(truck.sold_price)}</td>
                          <td style={{ padding:'10px 12px', whiteSpace:'nowrap', fontWeight:700, color: profit==null ? 'var(--text4)' : profit>=0 ? 'var(--green)' : 'var(--red)' }}>
                            {profit==null ? '—' : `${profit<0?'-':''}${money(Math.abs(profit))}`}
                          </td>
                          <td style={{ padding:'10px 12px' }}>
                            {truck.payment_status && truck.payment_status !== 'N/A'
                              ? <span style={{ background: truck.payment_status==='Paid' ? 'var(--green-dim)' : 'var(--red-dim)', color: truck.payment_status==='Paid' ? 'var(--green)' : 'var(--red)', borderRadius:99, padding:'2px 8px', fontSize:11, fontWeight:600 }}>{truck.payment_status}</span>
                              : <span style={{ color:'var(--text4)', fontSize:11 }}>N/A</span>}
                          </td>
                          <td style={{ padding:'10px 12px' }}>
                            <div style={{ display:'flex', gap:4 }}>
                              <button onClick={e => openEdit(truck,e)} style={{ background:'none', border:'none', color:'var(--text4)', cursor:'pointer', fontSize:13, padding:4 }}>✏️</button>
                              <button onClick={e => { e.stopPropagation(); deleteTruck(truck.id) }} style={{ background:'none', border:'none', color:'var(--text4)', cursor:'pointer', fontSize:14, padding:4 }}>🗑</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </div>
            <div style={{ padding:'10px 16px', borderTop:'1px solid var(--border2)', fontSize:14, color:'var(--text3)' }}>
              Showing {filtered.length} of {trucks.length} trucks
            </div>
          </div>
        )}

        {filterPopup && (
          <div ref={popupRef} style={{ position:'fixed', left:filterPopup.x, top:filterPopup.y, zIndex:300, background:'var(--surface)', border:'1px solid var(--border)', borderRadius:12, boxShadow:'0 12px 40px rgba(0,0,0,0.5)', minWidth:180, maxWidth:240, overflow:'hidden' }}>
            <div style={{ padding:'10px 12px', borderBottom:'1px solid var(--border2)' }}>
              <input autoFocus style={{ ...IS, padding:'6px 10px', fontSize:12 }} placeholder="Search..." value={filterSearch} onChange={e => setFilterSearch(e.target.value)} />
            </div>
            <div style={{ maxHeight:220, overflowY:'auto' }}>
              <div onClick={() => { setColFilters(p => { const n={...p}; delete n[filterPopup.col]; return n }); setFilterPopup(null) }}
                style={{ padding:'9px 14px', cursor:'pointer', fontSize:12, color: colFilters[filterPopup.col] ? 'var(--gold)' : 'var(--text3)', fontWeight:600, borderBottom:'1px solid var(--border2)' }}>
                {colFilters[filterPopup.col] ? '✕ Clear filter' : 'All values'}
              </div>
              {popupValues.map(val => (
                <div key={val} onClick={() => { setColFilters(p => ({...p,[filterPopup.col]:val})); setFilterPopup(null); setFilterSearch('') }}
                  style={{ padding:'9px 14px', cursor:'pointer', fontSize:12, color: colFilters[filterPopup.col]===val ? 'var(--gold)' : 'var(--text)', fontWeight: colFilters[filterPopup.col]===val ? 700 : 400, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                  {val}{colFilters[filterPopup.col]===val && <span style={{ fontSize:10 }}>✓</span>}
                </div>
              ))}
            </div>
          </div>
        )}

{/* ── ADD MODAL ── */}
      {showAddModal && (
        <div onClick={() => setShowAddModal(false)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.8)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:200, backdropFilter:'blur(8px)', padding:20 }}>
          <div onClick={e => e.stopPropagation()} style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:20, padding:28, width:'100%', maxWidth:860, maxHeight:'92vh', overflowY:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
              <h2 style={{ fontSize:20, fontWeight:800, color:'var(--text)' }}>Add New Truck</h2>
              <button onClick={() => setShowAddModal(false)} style={{ background:'var(--hover)', border:'1px solid var(--border)', color:'var(--text2)', cursor:'pointer', fontSize:18, width:36, height:36, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>×</button>
            </div>

            {/* Row 1: Stock, Status, Bought On */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:14 }}>
              <div>
                <label style={LS}>Stock Number <span style={{ color:'var(--text4)', fontWeight:400 }}>(auto if blank)</span></label>
                <input style={{ ...IS, minHeight:44, fontFamily:'monospace' }} placeholder="A&S-000001" value={newTruck.stock_number} onChange={e => setNewTruck(p=>({...p,stock_number:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>Status</label>
                <select style={{ ...IS, minHeight:44, cursor:'pointer' }} value={newTruck.status} onChange={e => setNewTruck(p=>({...p,status:e.target.value}))}>
                  {['Purchased','In Reconditioning','Ready to List','Listed','Deal Pending','Sold'].map(s=><option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={LS}>Bought On</label>
                <input type="date" style={{ ...IS, minHeight:44 }} value={newTruck.bought_on} onChange={e => setNewTruck(p=>({...p,bought_on:e.target.value}))} />
              </div>
            </div>

            {/* Row 2: VIN, Year, Make, Model */}
            <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr', gap:12, marginBottom:14 }}>
              <div>
                <label style={LS}>VIN *</label>
                <input style={{ ...IS, minHeight:44, fontFamily:'monospace' }} placeholder="17-CHARACTER VIN" value={newTruck.vin} onChange={e => setNewTruck(p=>({...p,vin:e.target.value}))} maxLength={17} />
              </div>
              <div>
                <label style={LS}>Year</label>
                <input style={{ ...IS, minHeight:44 }} placeholder="2020" value={newTruck.year} onChange={e => setNewTruck(p=>({...p,year:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>Make</label>
                <input style={{ ...IS, minHeight:44 }} placeholder="Freightliner" value={newTruck.make} onChange={e => setNewTruck(p=>({...p,make:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>Model</label>
                <input style={{ ...IS, minHeight:44 }} placeholder="Cascadia" value={newTruck.model} onChange={e => setNewTruck(p=>({...p,model:e.target.value}))} />
              </div>
            </div>

            {/* Row 3: Colour, KMs, HP, Ratio */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:14 }}>
              <div>
                <label style={LS}>Colour</label>
                <input style={{ ...IS, minHeight:44 }} placeholder="White" value={newTruck.colour} onChange={e => setNewTruck(p=>({...p,colour:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>KMs</label>
                <input style={{ ...IS, minHeight:44 }} type="number" placeholder="450000" value={newTruck.kilometers} onChange={e => setNewTruck(p=>({...p,kilometers:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>Horsepower</label>
                <input style={{ ...IS, minHeight:44 }} type="number" placeholder="400" value={newTruck.horsepower} onChange={e => setNewTruck(p=>({...p,horsepower:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>Ratio</label>
                <input style={{ ...IS, minHeight:44 }} placeholder="3.55" value={newTruck.ratio} onChange={e => setNewTruck(p=>({...p,ratio:e.target.value}))} />
              </div>
            </div>

            {/* Row 4: Bought From, How Brought In, From Location */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:14 }}>
              <div>
                <label style={LS}>Bought From</label>
                <input style={{ ...IS, minHeight:44 }} placeholder="e.g. Lussicam Inc." value={newTruck.bought_from} onChange={e => setNewTruck(p=>({...p,bought_from:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>How Was It Brought In?</label>
                <select style={{ ...IS, minHeight:44, cursor:'pointer' }} value={newTruck.delivered_by} onChange={e => setNewTruck(p=>({...p,delivered_by:e.target.value}))}>
                  <option value="">— Select —</option>
                  {DELIVERY_METHODS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label style={LS}>From (Location)</label>
                <input style={{ ...IS, minHeight:44 }} placeholder="e.g. Hamilton, ON" value={newTruck.from_location} onChange={e => setNewTruck(p=>({...p,from_location:e.target.value}))} />
              </div>
            </div>

            {/* Towed By (conditional) */}
            {newTruck.delivered_by === 'Towed' && (
              <div style={{ marginBottom:14 }}>
                <label style={LS}>Towed By</label>
                <input style={{ ...IS, minHeight:44 }} placeholder="e.g. ABC Towing" value={newTruck.towed_by} onChange={e => setNewTruck(p=>({...p,towed_by:e.target.value}))} />
              </div>
            )}

            {/* Row 5: Found By, Purchase, Recon, Asking */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:14 }}>
              <div>
                <label style={LS}>Found By</label>
                <select style={{ ...IS, minHeight:44, cursor:'pointer' }} value={newTruck.found_by} onChange={e => setNewTruck(p=>({...p,found_by:e.target.value}))}>
                  <option value="">— Select —</option>
                  {TEAM.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label style={LS}>Purchase Price ($)</label>
                <input style={{ ...IS, minHeight:44 }} type="number" placeholder="35000" value={newTruck.purchase_price} onChange={e => setNewTruck(p=>({...p,purchase_price:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>Recondition ($)</label>
                <input style={{ ...IS, minHeight:44 }} type="number" placeholder="0" value={newTruck.recondition_cost} onChange={e => setNewTruck(p=>({...p,recondition_cost:e.target.value}))} />
              </div>
              <div>
                <label style={LS}>Asking Price ($)</label>
                <input style={{ ...IS, minHeight:44 }} type="number" placeholder="65000" value={newTruck.asking_price} onChange={e => setNewTruck(p=>({...p,asking_price:e.target.value}))} />
              </div>
            </div>

            {/* Notes */}
            <div style={{ marginBottom:20 }}>
              <label style={LS}>Notes</label>
              <textarea style={{ ...IS, height:70, resize:'vertical' }} placeholder="Any purchase notes..." value={newTruck.notes} onChange={e => setNewTruck(p=>({...p,notes:e.target.value}))} />
            </div>

            <div style={{ display:'flex', gap:10 }}>
              <button onClick={() => setShowAddModal(false)} style={{ flex:1, background:'var(--hover)', border:'1px solid var(--border)', color:'var(--text2)', borderRadius:12, padding:'14px', fontSize:14, cursor:'pointer', fontWeight:500, minHeight:50 }}>Cancel</button>
              <button onClick={addTruck} style={{ flex:2, background:'linear-gradient(135deg,#EAB308,#d97706)', border:'none', color:'#000', borderRadius:12, padding:'14px', fontSize:14, fontWeight:800, cursor:'pointer', minHeight:50 }}>Add Truck</button>
            </div>
          </div>
        </div>
      )}
        {/* ── EDIT MODAL ── */}
        {editTruck && (
          <div onClick={() => setEditTruck(null)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.8)', display:'flex', alignItems: isMobile ? 'flex-end' : 'center', justifyContent:'center', zIndex:200, backdropFilter:'blur(10px)', padding: isMobile ? 0 : 20 }}>
            <div onClick={e => e.stopPropagation()} style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius: isMobile ? '20px 20px 0 0' : 20, padding: isMobile ? '20px 20px 32px' : 28, width:'100%', maxWidth: isMobile ? '100%' : 860, maxHeight:'92vh', overflowY:'auto' }}>
              {isMobile && <div style={{ width:36, height:4, background:'var(--border)', borderRadius:99, margin:'0 auto 20px' }} />}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:22 }}>
                <div>
                  <h2 style={{ fontSize:18, fontWeight:800, color:'var(--text)', margin:0 }}>Edit Truck</h2>
                  {editTruck.stock_number && <div style={{ fontSize:11, fontFamily:'monospace', color:'var(--gold)', fontWeight:700, marginTop:4 }}>{editTruck.stock_number}</div>}
                </div>
                <button onClick={() => setEditTruck(null)} style={{ background:'var(--hover)', border:'1px solid var(--border)', color:'var(--text2)', cursor:'pointer', fontSize:16, width:36, height:36, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>×</button>
              </div>

              {/* Stock Number */}
              <div style={{ marginBottom:14 }}>
                <label style={LS}>Stock Number</label>
                <input style={{ ...IS, minHeight:44, fontFamily:'monospace' }} value={editForm.stock_number||''} onChange={e => setEditForm(p=>({...p,stock_number:e.target.value}))} />
              </div>

              {/* Status + Bought On */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:14 }}>
                <div><label style={LS}>Status</label><select style={{ ...IS, minHeight:44 }} value={editForm.status||''} onChange={e => setEditForm(p=>({...p,status:e.target.value}))}>{['Intake','Purchased','In Reconditioning','Ready to List','Listed','Deal Pending','Sold'].map(s=><option key={s}>{s}</option>)}</select></div>
                <div><label style={LS}>Bought On</label><input style={{ ...IS, minHeight:44 }} type="date" value={editForm.bought_on||''} onChange={e => setEditForm(p=>({...p,bought_on:e.target.value}))} /></div>
              </div>

              {/* VIN */}
              <div style={{ marginBottom:12 }}><label style={LS}>VIN</label><input style={{ ...IS, minHeight:44, fontFamily:'monospace' }} value={editForm.vin||''} onChange={e => setEditForm(p=>({...p,vin:e.target.value}))} /></div>

              {/* Year / Make / Model */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:12 }}>
                <div><label style={LS}>Year</label><input style={{ ...IS, minHeight:44 }} type="number" value={editForm.year||''} onChange={e => setEditForm(p=>({...p,year:e.target.value as any}))} /></div>
                <div><label style={LS}>Make</label><input style={{ ...IS, minHeight:44 }} value={editForm.make||''} onChange={e => setEditForm(p=>({...p,make:e.target.value}))} /></div>
                <div><label style={LS}>Model</label><input style={{ ...IS, minHeight:44 }} value={editForm.model||''} onChange={e => setEditForm(p=>({...p,model:e.target.value}))} /></div>
              </div>

              {/* Colour + KMs */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:14 }}>
                <div><label style={LS}>Colour</label><input style={{ ...IS, minHeight:44 }} value={editForm.colour||''} onChange={e => setEditForm(p=>({...p,colour:e.target.value}))} /></div>
                <div><label style={LS}>Kilometers</label><input style={{ ...IS, minHeight:44 }} type="number" value={editForm.kilometers||''} onChange={e => setEditForm(p=>({...p,kilometers:e.target.value as any}))} /></div>
              </div>

              {/* HP + Ratio */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:14 }}>
                <div><label style={LS}>Horsepower</label><input style={{ ...IS, minHeight:44 }} type="number" value={editForm.horsepower||''} onChange={e => setEditForm(p=>({...p,horsepower:e.target.value as any}))} /></div>
                <div><label style={LS}>Ratio</label><input style={{ ...IS, minHeight:44 }} value={editForm.ratio||''} onChange={e => setEditForm(p=>({...p,ratio:e.target.value}))} /></div>
              </div>

              {/* Bought From */}
              <div style={{ marginBottom:12 }}><label style={LS}>Bought From</label><input style={{ ...IS, minHeight:44 }} value={editForm.bought_from||''} onChange={e => setEditForm(p=>({...p,bought_from:e.target.value}))} /></div>

              <div style={{ height:1, background:'var(--border2)', marginBottom:14 }} />
              <div style={{ fontSize:10, color:'var(--gold)', letterSpacing:'0.12em', fontWeight:700, marginBottom:12 }}>ACQUISITION DETAILS</div>

              {/* Found By + Delivered By */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:14 }}>
                <div>
                  <label style={LS}>Found By</label>
                  <select style={{ ...IS, minHeight:44, cursor:'pointer' }} value={editForm.found_by||''} onChange={e => setEditForm(p=>({...p,found_by:e.target.value}))}>
                    <option value="">— Select —</option>
                    {TEAM.map(m=><option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label style={LS}>How Delivered</label>
                  <select style={{ ...IS, minHeight:44, cursor:'pointer' }} value={editForm.delivered_by||''} onChange={e => setEditForm(p=>({...p,delivered_by:e.target.value}))}>
                    <option value="">— Select —</option>
                    {DELIVERY_METHODS.map(m=><option key={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              {/* From Location */}
              <div style={{ marginBottom:14 }}><label style={LS}>From (Location)</label><input style={{ ...IS, minHeight:44 }} placeholder="e.g. Hamilton, ON" value={editForm.from_location||''} onChange={e => setEditForm(p=>({...p,from_location:e.target.value}))} /></div>
              <div style={{ marginBottom:14 }}><label style={LS}>ETA Recon</label><input style={{ ...IS, minHeight:44 }} type="date" value={editForm.eta_recon||''} onChange={e => setEditForm(p=>({...p,eta_recon:e.target.value}))} /></div>
              {editForm.delivered_by === 'Towed' && (
                <div style={{ marginBottom:14 }}>
                  <label style={LS}>Towed By</label>
                  <input style={{ ...IS, minHeight:44 }} placeholder="e.g. ABC Towing" value={editForm.towed_by||''} onChange={e => setEditForm(p=>({...p,towed_by:e.target.value}))} />
                </div>
              )}
              <div style={{ height:1, background:'var(--border2)', marginBottom:14 }} />

              {/* Purchase + Recon */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:14 }}>
                <div><label style={LS}>Purchase Price ($)</label><input style={{ ...IS, minHeight:44 }} type="number" value={editForm.purchase_price||''} onChange={e => setEditForm(p=>({...p,purchase_price:e.target.value as any}))} /></div>
                <div><label style={LS}>Recondition ($)</label><input style={{ ...IS, minHeight:44 }} type="number" value={editForm.recondition_cost||''} onChange={e => setEditForm(p=>({...p,recondition_cost:e.target.value as any}))} /></div>
              </div>

              {/* Asking Price */}
              <div style={{ marginBottom:14 }}><label style={LS}>Asking Price ($)</label><input style={{ ...IS, minHeight:44 }} type="number" value={editForm.asking_price||''} onChange={e => setEditForm(p=>({...p,asking_price:e.target.value as any}))} /></div>

              {/* Sold Price + Date Sold */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12 }}>
                <div><label style={LS}>Sold Price ($)</label><input style={{ ...IS, minHeight:44 }} type="number" value={editForm.sold_price||''} onChange={e => setEditForm(p=>({...p,sold_price:e.target.value as any}))} /></div>
                <div><label style={LS}>Date Sold</label><input style={{ ...IS, minHeight:44 }} type="date" value={editForm.date_sold||''} onChange={e => setEditForm(p=>({...p,date_sold:e.target.value}))} /></div>
              </div>

              {/* Customer + Payment */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:16 }}>
                <div><label style={LS}>Customer</label><input style={{ ...IS, minHeight:44 }} value={editForm.customer||''} onChange={e => setEditForm(p=>({...p,customer:e.target.value}))} /></div>
                <div><label style={LS}>Payment Status</label><select style={{ ...IS, minHeight:44 }} value={editForm.payment_status||'N/A'} onChange={e => setEditForm(p=>({...p,payment_status:e.target.value}))}>{['N/A','Paid','Unpaid'].map(s=><option key={s}>{s}</option>)}</select></div>
              </div>

              {/* Notes */}
              <div style={{ marginBottom:22 }}><label style={LS}>Notes</label><textarea style={{ ...IS, height:70, resize:'vertical' }} value={editForm.notes||''} onChange={e => setEditForm(p=>({...p,notes:e.target.value}))} /></div>

              <div style={{ display:'flex', gap:10 }}>
                <button onClick={() => setEditTruck(null)} style={{ flex:1, background:'var(--hover)', border:'1px solid var(--border)', color:'var(--text2)', borderRadius:12, padding:'14px', fontSize:14, cursor:'pointer', fontWeight:500, minHeight:50 }}>Cancel</button>
                <button onClick={saveEdit} style={{ flex:2, background:'linear-gradient(135deg,#EAB308,#d97706)', border:'none', color:'#000', borderRadius:12, padding:'14px', fontSize:14, fontWeight:800, cursor:'pointer', minHeight:50 }}>Save Changes</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  )
}
