import React, { useEffect, useRef, useState } from "react";
import { Pause, Play } from "@phosphor-icons/react";
import { useInView } from "motion/react";

// Keep the photograph underneath until the browser presents the moving frame.
// No media is requested on a reduced-motion visit unless the visitor presses Play.
export default function useCoverFilm(active, showPortrait) {
  const [enabled, setEnabled] = useState(false);
  const media = useRef(null);
  const inView = useInView(media);
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const shouldPlay = active && enabled && visible && inView && !failed;

  useEffect(() => {
    const video = media.current;
    if (video) {
      video.defaultPlaybackRate = 1.25;
      video.playbackRate = video.defaultPlaybackRate;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(!motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    const video = media.current;
    if (!video) return;
    if (!shouldPlay) {
      video.pause();
      return;
    }
    let current = true;
    video.muted = true;
    video.play().catch((error) => {
      if (current && error.name !== "AbortError") setEnabled(false);
    });
    return () => {
      current = false;
      video.pause();
    };
  }, [shouldPlay, setEnabled]);

  if (failed) return {};

  function toggle() {
    const video = media.current;
    if (active && !video.paused) {
      setEnabled(false);
      video.pause();
    } else {
      if (!active) showPortrait();
      // Keep a direct gesture path for browsers that block autoplay.
      video.muted = true;
      setEnabled(true);
      video.play().catch((error) => {
        if (video.isConnected && error.name !== "AbortError") setEnabled(false);
      });
    }
  }

  const pause = active && playing;
  return {
    video: (
      <video
        ref={media}
        className={"cover-film" + (active && started ? " visible" : "")}
        muted
        playsInline
        loop
        autoPlay={shouldPlay}
        preload="none"
        aria-hidden="true"
        disablePictureInPicture
        disableRemotePlayback
        onPlaying={() => {
          setStarted(true);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      >
        <source
          src="/salon/fuchsia-wave.webm"
          type='video/webm; codecs="vp9"'
        />
        <source src="/salon/fuchsia-wave.mp4" type="video/mp4" />
      </video>
    ),
    control: (
      <button
        type="button"
        className="round cover-film-toggle"
        aria-label={pause ? "Pause hero video" : "Play hero video"}
        onClick={toggle}
      >
        {pause ? (
          <Pause weight="fill" size={16} />
        ) : (
          <Play weight="fill" size={16} />
        )}
      </button>
    ),
  };
}
