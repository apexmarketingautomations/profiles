import React from "react";
import { motion, useReducedMotion, useSpring } from "motion/react";

export const fluid = { duration: 0.288, ease: [0.22, 1, 0.36, 1] };
export function MagneticLink({ children, ...props }) {
  const spring = { stiffness: 500, damping: 37.5, mass: 0.8 };
  const x = useSpring(0, spring),
    y = useSpring(0, spring);
  const reduce = useReducedMotion();
  function reset() {
    x.set(0);
    y.set(0);
  }
  function move(e) {
    if (reduce || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    x.set(8 * ((e.clientX - box.left) / box.width - 0.5));
    y.set(8 * ((e.clientY - box.top) / box.height - 0.5));
  }
  return (
    <motion.a
      {...props}
      style={{ x, y }}
      onPointerMove={move}
      onPointerLeave={reset}
      onBlur={reset}
      whileTap={reduce ? undefined : { scale: 0.97 }}
    >
      {children}
    </motion.a>
  );
}
