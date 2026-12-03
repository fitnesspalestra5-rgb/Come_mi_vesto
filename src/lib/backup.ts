import { supabase, GARMENTS_BUCKET } from '@/lib/supabase';
import { getSignedImageUrl } from '@/lib/images';

const BACKUP_TYPE = 'come-mi-vesto-backup';
const BACKUP_VERSION = 1;

interface BackupPhoto {
  ref: string;
  data: string; // data URL base64
}

interface BackupGarment {
  local_id: string;
  name: string;
  category: string;
  color: string;
  color_hex: string;
  colors: { name: string; hex: string }[] | null;
  notes: string | null;
  season: string | null;
  material: string | null;
  avatar_section: string | null;
  favorite: boolean;
  created_at: string;
  photo_ref: number | null;
}

interface BackupOutfitItem {
  garment_local_id: string;
  role: string;
}

interface BackupOutfit {
  local_id: string;
  name: string;
  occasion: string;
  weather_note: string | null;
  notes: string | null;
  favorite: boolean;
  created_at: string;
  items: BackupOutfitItem[];
}

export interface BackupFile {
  type: string;
  version: number;
  created_at: string;
  garments: BackupGarment[];
  photos: BackupPhoto[];
  outfits: BackupOutfit[];
}

export interface BackupSummary {
  createdAt: string | null;
  garments: number;
  outfits: number;
  photos: number;
}

export interface ImportResult {
  added: number;
  duplicates: number;
  outfitsAdded: number;
  failed: number;
}

export async function createBackup(): Promise<Blob> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) throw new Error('Sessione non attiva. Riapri l\'app e riprova.');
  const userId = userData.user.id;

  const garmentsRes = await supabase.from('garments').select('*').eq('user_id', userId).order('created_at', { ascending: true });
  if (garmentsRes.error) throw new Error('Lettura del guardaroba non riuscita.');
  const garments = (garmentsRes.data ?? []) as {
    id: string; name: string; category: string; color: string; color_hex: string;
    colors: { name: string; hex: string }[] | null; image_path: string | null;
    notes: string | null; season: string | null; material: string | null;
    avatar_section: string | null; favorite: boolean; created_at: string;
  }[];

  const outfitsRes = await supabase.from('outfits').select('*').eq('user_id', userId).order('created_at', { ascending: true });
  if (outfitsRes.error) throw new Error('Lettura degli outfit non riuscita.');
  const outfits = (outfitsRes.data ?? []) as {
    id: string; name: string; occasion: string; weather_note: string | null;
    notes: string | null; favorite: boolean; created_at: string;
  }[];

  const itemsRes = await supabase.from('outfit_items').select('*');
  if (itemsRes.error) throw new Error('Lettura dei collegamenti outfit non riuscita.');
  const items = (itemsRes.data ?? []) as { outfit_id: string; garment_id: string; role: string }[];

  const photos: BackupPhoto[] = [];
  const backupGarments: BackupGarment[] = [];
  for (const g of garments) {
    let photoRef: number | null = null;
    if (g.image_path) {
      const dataUrl = await fetchPhotoDataUrl(g.image_path);
      if (dataUrl) {
        photoRef = photos.length;
        photos.push({ ref: g.image_path, data: dataUrl });
      }
    }
    backupGarments.push({
      local_id: g.id,
      name: g.name,
      category: g.category,
      color: g.color,
      color_hex: g.color_hex,
      colors: g.colors,
      notes: g.notes,
      season: g.season,
      material: g.material,
      avatar_section: g.avatar_section,
      favorite: g.favorite,
      created_at: g.created_at,
      photo_ref: photoRef,
    });
  }

  const backupOutfits: BackupOutfit[] = outfits.map((o) => ({
    local_id: o.id,
    name: o.name,
    occasion: o.occasion,
    weather_note: o.weather_note,
    notes: o.notes,
    favorite: o.favorite,
    created_at: o.created_at,
    items: items
      .filter((it) => it.outfit_id === o.id)
      .map((it) => ({ garment_local_id: it.garment_id, role: it.role })),
  }));

  const backup: BackupFile = {
    type: BACKUP_TYPE,
    version: BACKUP_VERSION,
    created_at: new Date().toISOString(),
    garments: backupGarments,
    photos,
    outfits: backupOutfits,
  };
  return new Blob([JSON.stringify(backup)], { type: 'application/json' });
}

export function downloadBackup(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup-come-mi-vesto-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function readBackupFile(file: File): Promise<BackupFile> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('File non valido: non è un backup di Come mi vesto?.');
  }
  const b = parsed as BackupFile | null;
  if (!b || b.type !== BACKUP_TYPE || !Array.isArray(b.garments)) {
    throw new Error('File non valido: non è un backup di Come mi vesto?.');
  }
  return {
    ...b,
    photos: Array.isArray(b.photos) ? b.photos : [],
    outfits: Array.isArray(b.outfits) ? b.outfits : [],
  };
}

export function summarizeBackup(backup: BackupFile): BackupSummary {
  return {
    createdAt: backup.created_at ?? null,
    garments: backup.garments.length,
    outfits: backup.outfits.length,
    photos: backup.photos.length,
  };
}

// Ripristina i dati nel guardaroba dell'utente corrente: mai cancellazioni,
// solo aggiunte; i duplicati (stesso nome, categoria e colore) vengono saltati.
export async function applyBackup(
  backup: BackupFile,
  onProgress?: (done: number, total: number) => void
): Promise<ImportResult> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) throw new Error('Sessione non attiva. Riapri l\'app e riprova.');
  const userId = userData.user.id;

  const existingRes = await supabase.from('garments').select('id, name, category, color').eq('user_id', userId);
  if (existingRes.error) throw new Error('Lettura del guardaroba attuale non riuscita.');
  const existing = (existingRes.data ?? []) as { id: string; name: string; category: string; color: string }[];

  const keyOf = (name: string, category: string, color: string) =>
    `${(name ?? '').trim().toLowerCase()}|${category}|${color}`;
  const known = new Map(existing.map((g) => [keyOf(g.name, g.category, g.color), g.id]));
  const idMap = new Map<string, string>();

  let added = 0;
  let duplicates = 0;
  let failed = 0;
  const total = backup.garments.length;

  for (let i = 0; i < backup.garments.length; i++) {
    const bg = backup.garments[i];
    try {
      const key = keyOf(bg.name, bg.category, bg.color);
      const alreadyThere = known.get(key);
      if (alreadyThere) {
        idMap.set(bg.local_id, alreadyThere);
        duplicates++;
      } else {
        let imagePath: string | null = null;
        const photo = bg.photo_ref != null ? backup.photos[bg.photo_ref] : undefined;
        if (photo?.data) {
          const blob = dataUrlToBlob(photo.data);
          if (blob) imagePath = await uploadImportedPhoto(blob, userId);
        }
        const insertRes = await supabase
          .from('garments')
          .insert({
            name: bg.name || 'Capo',
            category: bg.category || 'maglia',
            color: bg.color || 'neutro',
            color_hex: bg.color_hex || '#c8b89a',
            colors: bg.colors ?? null,
            image_path: imagePath,
            notes: bg.notes ?? null,
            season: bg.season ?? null,
            material: bg.material ?? null,
            avatar_section: bg.avatar_section ?? null,
            favorite: !!bg.favorite,
            user_id: userId,
          })
          .select('id')
          .maybeSingle();
        if (insertRes.error || !insertRes.data) {
          failed++;
          console.error('[Backup] inserimento capo non riuscito', insertRes.error);
        } else {
          const newId = (insertRes.data as { id: string }).id;
          idMap.set(bg.local_id, newId);
          known.set(key, newId);
          added++;
        }
      }
    } catch (err) {
      failed++;
      console.error('[Backup] capo saltato', err);
    }
    onProgress?.(i + 1, total);
  }

  let outfitsAdded = 0;
  for (const o of backup.outfits) {
    const outfitRes = await supabase
      .from('outfits')
      .insert({
        name: o.name || 'Outfit',
        occasion: o.occasion || 'tempo_libero',
        weather_note: o.weather_note ?? null,
        notes: o.notes ?? null,
        favorite: !!o.favorite,
        user_id: userId,
      })
      .select('id')
      .maybeSingle();
    if (outfitRes.error || !outfitRes.data) {
      console.error('[Backup] inserimento outfit non riuscito', outfitRes.error);
      continue;
    }
    const outfitId = (outfitRes.data as { id: string }).id;
    const rows = o.items
      .map((it) => ({ outfit_id: outfitId, garment_id: idMap.get(it.garment_local_id) ?? null, role: it.role || 'top' }))
      .filter((r): r is { outfit_id: string; garment_id: string; role: string } => r.garment_id !== null);
    if (rows.length) {
      const itemsRes = await supabase.from('outfit_items').insert(rows);
      if (itemsRes.error) console.error('[Backup] inserimento collegamenti non riuscito', itemsRes.error);
    }
    outfitsAdded++;
  }

  return { added, duplicates, outfitsAdded, failed };
}

async function fetchPhotoDataUrl(path: string): Promise<string | null> {
  try {
    const url = path.startsWith('/') ? path : await getSignedImageUrl(path);
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function uploadImportedPhoto(blob: Blob, userId: string): Promise<string | null> {
  const path = `${userId}/${crypto.randomUUID()}.${blob.type === 'image/png' ? 'png' : 'jpg'}`;
  const { error } = await supabase.storage.from(GARMENTS_BUCKET).upload(path, blob, {
    contentType: blob.type || 'image/jpeg',
    upsert: false,
  });
  if (error) {
    console.error('[Backup] caricamento foto non riuscito', error);
    return null;
  }
  return path;
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [meta, b64] = dataUrl.split(',');
    const mime = meta.match(/data:(.*?);/)?.[1] || 'image/jpeg';
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  } catch {
    return null;
  }
}
