import { surface, skinPhoto } from "./geometry.js";

self.onmessage = ({ data: { photo, look, tone } }) => {
  const model = surface(photo, look);
  const skin = skinPhoto(photo, tone);
  // Return the computed buffers by ownership transfer. Reuse the model on color changes.
  self.postMessage({ model, skin }, [
    skin.buffer,
    model.shadow.buffer,
    ...model.nails.map((n) => n.buffer),
  ]);
};
