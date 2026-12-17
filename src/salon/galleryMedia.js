import { sitesOrigin, railwayOrigin } from "./host.js";
export const categories = ["Nails", "Hair", "Lashes", "Skin", "Salon", "Team"];
export const imageTypes = ["image/jpeg", "image/png", "image/webp"];
export const videoTypes = ["video/mp4", "video/webm", "video/quicktime"];
export const photoLimit = 12 * 1024 * 1024;
export const videoLimit = 32 * 1024 * 1024;
export function mediaKind(type) {
  return imageTypes.includes(type)
    ? "photo"
    : videoTypes.includes(type)
      ? "video"
      : null;
}
export const feedUrl =
  (globalThis.location?.origin === railwayOrigin ? sitesOrigin : "") +
  "/api/gallery";
export const mediaUrl = (id, cover = false) =>
  feedUrl + "/" + id + (cover ? "/cover" : "");
