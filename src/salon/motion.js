// The final state lives in HTML/CSS, even if JS or the observer is unavailable.
export function enterSections(root = document) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!window.IntersectionObserver || !Element.prototype.animate)
    return () => {};
  const running = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (reduce.matches || entry.target.contains(document.activeElement))
          continue;
        const items = entry.target.querySelectorAll(":scope > *");
        items.forEach((node, i) => {
          const anim = node.animate(
            [
              { opacity: 0.5, transform: "translateY(18px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            {
              duration: 540,
              delay: Math.min(i, 4) * 60,
              fill: "backwards",
              easing: "cubic-bezier(.18,.72,.22,1)",
            },
          );
          running.add(anim);
          anim.onfinish = anim.oncancel = () => running.delete(anim);
        });
      }
    },
    { rootMargin: "0px 0px -4% 0px", threshold: 0 },
  );
  const finish = () => {
    for (const anim of running) anim.cancel();
  };
  const focus = (e) => {
    for (const anim of running)
      if (anim.effect?.target?.contains(e.target)) anim.cancel();
  };
  reduce.addEventListener("change", finish);
  root.addEventListener("focusin", focus);
  root
    .querySelectorAll(
      "[data-reveal],.services-grid,.photo-grid,.visit-band .wrap,.artists",
    )
    .forEach((e) => {
      if (e.getBoundingClientRect().top > innerHeight * 0.94)
        observer.observe(e);
    });
  return () => {
    finish();
    observer.disconnect();
    reduce.removeEventListener("change", finish);
    root.removeEventListener("focusin", focus);
  };
}
