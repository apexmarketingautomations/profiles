export function savedIds(raw, photos) {
  try {
    const ids = JSON.parse(raw);
    return photos
      .map(([id]) => id)
      .filter((id) => Array.isArray(ids) && ids.includes(id));
  } catch {
    return [];
  }
}
export function galleryItems(photos, mode, filter, saved) {
  if (mode === "home") return photos.slice(0, 4);
  if (mode === "nails")
    return photos.filter(([, cat]) => cat === "Nails").slice(0, 4);
  return photos.filter(
    ([id, cat, , , mime]) =>
      filter === "All" ||
      (filter === "Videos" && mime?.startsWith("video/")) ||
      (filter === "Saved" ? saved.includes(id) : cat === filter),
  );
}
