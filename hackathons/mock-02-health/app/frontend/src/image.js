// Shrink a phone photo before upload: longest side 1024 px, JPEG 0.85. Keeps uploads far under the 4 MB limit.
export async function downscale(file, max = 1024) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) })
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  img.close()
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85))
  if (!blob) throw new Error('Could not read that photo. Try another one.')
  return blob
}
