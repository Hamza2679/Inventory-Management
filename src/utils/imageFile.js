import { sanitizeFilename, validateImageFile } from './fileValidation';

const MAX_SIDE = 1600;
const KEEP_BELOW = 1024 * 1024; // small pictures are sent as they are
const UPLOAD_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export const readAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onloadend = () => (reader.error ? reject(reader.error) : resolve(reader.result));
  reader.readAsDataURL(file);
});

const loadImage = (url) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('This picture cannot be read. Please choose a JPG or PNG picture.'));
  image.src = url;
});

/** Draw a picture or a video frame as a JPEG that is not larger than needed. */
export async function toJpegFile(source, width, height, name) {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff'; // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('The picture could not be saved. Please try again.');
  return new File([blob], name, { type: 'image/jpeg' });
}

/** Make a chosen picture ready to upload: phone photos are often larger than the 5 MB limit. */
export async function prepareImage(file) {
  const image = await loadImage(await readAsDataUrl(file));
  let ready = new File([file], sanitizeFilename(file.name), { type: file.type });
  if (file.size > KEEP_BELOW || !UPLOAD_TYPES.includes(file.type)) {
    const name = `${sanitizeFilename(file.name).replace(/\.[^.]*$/, '') || 'photo'}.jpg`;
    ready = await toJpegFile(image, image.naturalWidth, image.naturalHeight, name);
  }
  const { valid, errors } = validateImageFile(ready);
  if (!valid) throw new Error(errors.join('; '));
  return ready;
}
