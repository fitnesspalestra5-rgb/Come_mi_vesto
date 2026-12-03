import { supabase, GARMENTS_BUCKET } from '@/lib/supabase';
import { getSignedImageUrl } from '@/lib/images';
import { zipSync, unzipSync, strFromU8, strToU8 } from 'fflate';

const BACKUP_TYPE = 'come-mi-vesto-backup';
const BACKUP_VERSION = 2;
const DATA_FILE = 'dati.json';
const PHOTO_DIR = 'fotografie';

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
  photo_file: string | null;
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

export interface BackupData {
  type: string;
  version: number;
  created_at: string;
  garments: BackupGarment[];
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

  const garmentsRes = await supabase
    .from('garments')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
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

  const files: Record<string, Uint8Array> = {};
  const backupGarments: BackupGarment[] = [];
  let photoCount = 0;

  for (const g of garments) {
    let photoFile: string | null = null;
    if (g.image_path) {
      const bytes = await fetchPhotoBytes(g.image_path);
      if (bytes) {
        const idx = ++photoCount;
        const extMatch = g.image_path.match(/\.([a-z0-9]+)$/i);
        const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
        photoFile = `capo-${String(idx).padStart(4, '0')}.${ext}`;
        files[`${PHOTO_DIR}/${photoFile}`] = bytes;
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
      photo_file: photoFile,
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

  const data: BackupData = {
    type: BACKUP_TYPE,
    version: BACKUP_VERSION,
    created_at: new Date().toISOString(),
    garments: backupGarments,
    outfits: backupOutfits,
  };
  files[DATA_FILE] = strToU8(JSON.stringify(data));
  return new Blob([zipSync(files)], { type: 'application/zip' });
}

export function downloadBackup(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup-come-mi-vesto-${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function readBackupFile(file: File): Promise<{ data: BackupData; photos: Record<string, Uint8Array> }> {
  let zip: Record<string, Uint8Array>;
  try {
    zip = unzipSync(new Uint8Array(await file.arrayBuffer()));
  } catch {
    throw new Error('File non valido: non è un archivio ZIP di backup.');
  }
  const entry = zip[DATA_FILE];
  if (!entry) throw new Error('File non valido: manca il file dei dati nel backup.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(strFromU8(entry));
  } catch {
    throw new Error('File non valido: i dati del backup non sono leggibili.');
  }
  const d = parsed as BackupData | null;
  if (!d || d.type !== BACKUP_TYPE || !Array.isArray(d.garments)) {
    throw new Error('File non valido: non è un backup di Come mi vesto?.');
  }
  const photos: Record<string, Uint8Array> = {};
  for (const [key, value] of Object.entries(zip)) {
    if (key.startsWith(`${PHOTO_DIR}/`) && !key.endsWith('/')) photos[key] = value;
  }
  return {
    data: { ...d, outfits: Array.isArray(d.outfits) ? d.outfits : [] },
    photos,
  };
}

export function summarizeBackup(data: BackupData, photos: Record<string, Uint8Array>): BackupSummary {
  return {
    createdAt: data.created_at ?? null,
    garments: data.garments.length,
    outfits: data.outfits.length,
    photos: Object.keys(photos).length,
  };
}

// Ripristina i dati nel guardaroba dell'utente corrente: mai cancellazioni,
// solo aggiunte; i duplicati (stesso nome, categoria e colore) vengono saltati.
export async function applyBackup(
  data: BackupData,
  photos: Record<string, Uint8Array>,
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
  const total = data.garments.length;

  for (let i = 0; i < data.garments.length; i++) {
    const bg = data.garments[i];
    try {
      const key = keyOf(bg.name, bg.category, bg.color);
      const alreadyThere = known.get(key);
      if (alreadyThere) {
        idMap.set(bg.local_id, alreadyThere);
        duplicates++;
      } else {
        let imagePath: string | null = null;
        const photoBytes = bg.photo_file ? photos[`${PHOTO_DIR}/${bg.photo_file}`] : undefined;
        if (photoBytes) {
          const blob = new Blob([photoBytes], { type: bg.photo_file?.endsWith('.png') ? 'image/png' : 'image/jpeg' });
          imagePath = await uploadImportedPhoto(blob, userId);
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
  for (const o of data.outfits) {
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

// Scarica la foto tramite URL firmato (o percorso pubblico degli asset statici).
async function fetchPhotoBytes(path: string): Promise<Uint8Array | null> {
  try {
    const url = path.startsWith('/') ? path : await getSignedImageUrl(path);
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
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
