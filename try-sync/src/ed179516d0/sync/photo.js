// 照片與 base64 的轉換（只在瀏覽器裡用）。上傳前把照片壓到上限以內。
const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).slice(String(reader.result).indexOf(',') + 1));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

async function shrink(blob, maxBytes) {
  const bitmap = await createImageBitmap(blob);
  let scale = 1;
  let quality = 0.82;
  let out = blob;
  for (let i = 0; i < 8 && out.size > maxBytes; i += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    out = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!out) throw new Error('照片壓縮失敗');
    if (quality > 0.6) quality -= 0.1;
    else scale *= 0.8;
  }
  bitmap.close?.();
  if (out.size > maxBytes) throw new Error('照片太大');
  return out;
}

export const photoCodec = {
  /** → { data: base64, type } */
  async encode(blob, maxBytes) {
    const small = blob.size > maxBytes ? await shrink(blob, maxBytes) : blob;
    return { data: await toBase64(small), type: small.type || 'image/jpeg' };
  },
  /** base64 → Blob */
  async decode(data, type = 'image/jpeg') {
    const bin = atob(data);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
  },
};
