import React, { useLayoutEffect, useRef, useState } from "react";
import { Minus, Plus } from "@phosphor-icons/react";

// Keep the same photograph, crop, reflections and lettering seen in the editor.
export function Inspect({ image, children }) {
  const [level, setLevel] = useState(1);
  const scroller = useRef(null);
  const center = useRef([0.5, 0.6]);
  function magnify(e) {
    const box = e.currentTarget.getBoundingClientRect();
    center.current =
      e.detail > 0
        ? [
            (e.clientX - box.left) / box.width,
            (e.clientY - box.top) / box.height,
          ]
        : [0.5, 0.6];
    setLevel(level === 1 ? 2 : 1);
  }
  useLayoutEffect(() => {
    const box = scroller.current;
    box.scrollLeft = box.scrollWidth * center.current[0] - box.clientWidth / 2;
    box.scrollTop = box.scrollHeight * center.current[1] - box.clientHeight / 2;
  }, [level]);
  return (
    <>
      <h2 id="inspect-title">In detail.</h2>
      <div
        className="photo-scroll"
        tabIndex={0}
        role="region"
        aria-label="Manicure detail, scroll when enlarged"
        ref={scroller}
      >
        <button
          type="button"
          style={{
            width: level * 100 + "%",
            cursor: level === 1 ? "zoom-in" : "zoom-out",
          }}
          onClick={magnify}
          aria-label={level === 1 ? "Magnify this area" : "Show full hand"}
        >
          <img src={image.url} draggable={false} alt={image.label} />
        </button>
      </div>
      <div className="magnification">
        <button
          type="button"
          aria-label="Zoom out"
          disabled={level === 1}
          onClick={() => setLevel(level - 1)}
        >
          <Minus />
        </button>
        <span aria-live="polite">{level}×</span>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={level === 3}
          onClick={() => setLevel(level + 1)}
        >
          <Plus />
        </button>
        <small>
          {level > 1 ? "Scroll to see more" : "Tap the photo to zoom"}
        </small>
      </div>
      {children}
    </>
  );
}

// Group adjacent changes to the same free-text or color input into a single edit.
export function useRevisions(state, apply) {
  const stack = useRef({ past: [], current: state, future: [] });
  const [, draw] = useState(0);
  const history = stack.current;
  useLayoutEffect(() => {
    if (JSON.stringify(history.current) === JSON.stringify(state)) return;
    const active = document.activeElement;
    const field = active?.matches("input[type=text], input[type=color]")
      ? active
      : null;
    if (!field || history.field !== field || Date.now() - history.time > 800) {
      history.past.push(history.current);
      if (history.past.length > 60) history.past.shift();
    }
    history.field = field;
    history.time = Date.now();
    history.future = [];
    history.current = state;
    draw((count) => count + 1);
  }, [state.look, state.selected, state.tone, state.reference]);
  function shift(from, to) {
    if (!history[from].length) return;
    history[to].push(history.current);
    history.field = null;
    history.current = history[from].pop();
    apply(history.current);
  }
  return {
    undo: history.past.length ? () => shift("past", "future") : null,
    redo: history.future.length ? () => shift("future", "past") : null,
  };
}
