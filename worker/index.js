// All valid routes are prerendered. Preserve the static host’s 404 status so
// unknown URLs cannot be indexed as copies of the homepage.
export default {
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
