import React, { useState, useRef, useEffect } from "react";
import { Microphone, SpeakerHigh, Stop } from "@phosphor-icons/react";
import { label, locales } from "./zayaLanguages.js";

// No recording on open. The guest reviews dictated text before sending it.
export function ZayaVoice({ language, message, disabled, onDictate, report }) {
  const [mode, set] = useState("");
  const mic = useRef(null),
    voice = useRef(null);
  const local = (key) => label(key, language);
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  function stop() {
    if (mic.current) {
      mic.current.onresult = mic.current.onerror = mic.current.onend = null;
      mic.current.abort();
      mic.current = null;
    }
    if (voice.current) {
      voice.current.onend = voice.current.onerror = null;
      window.speechSynthesis.cancel();
      voice.current = null;
    }
    set("");
  }
  useEffect(() => {
    stop();
    return stop;
  }, [language, message, disabled]);
  function unavailable() {
    stop();
    report(local("Voice unavailable on this device."));
  }
  function speak() {
    stop();
    report("");
    if (mode === "speaking") return;
    try {
      const u = new SpeechSynthesisUtterance(message);
      u.lang = locales[language];
      const voices = window.speechSynthesis.getVoices();
      const options = voices.filter(
        (v) => v.lang.split(/[-_]/)[0] === language,
      );
      // Voice names vary by operating system. Preserve the language on every device.
      const preferred = options.filter((v) =>
        /Samantha|Ava|Aria|Jenny|Zira|Joanna|Monica|Mónica|Paulina|Sabina|Dalia|Lupe|Paloma|Francisca|Luciana|Maria|Vitória|Amélie|Audrey|Denise|Hortense|Julie|Virginie/i.test(
          v.name,
        ),
      );
      const selected =
        preferred.find((v) => v.lang === u.lang) ||
        preferred[0] ||
        options.find((v) => v.lang === u.lang) ||
        options[0];
      if (selected) {
        u.lang = selected.lang;
        u.voice = selected;
      } else if (voices.length) return unavailable();
      u.onend = () => {
        voice.current = null;
        set("");
      };
      u.onerror = unavailable;
      voice.current = u;
      set("speaking");
      window.speechSynthesis.speak(u);
    } catch {
      unavailable();
    }
  }
  function listen() {
    stop();
    report("");
    if (mode === "listening") return;
    try {
      const r = new Recognition();
      r.lang = locales[language];
      r.continuous = false;
      r.interimResults = false;
      r.onresult = (e) => onDictate(e.results[0][0].transcript.slice(0, 180));
      r.onend = () => {
        mic.current = null;
        set("");
      };
      r.onerror = unavailable;
      mic.current = r;
      set("listening");
      r.start();
    } catch {
      unavailable();
    }
  }
  return (
    <>
      {window.speechSynthesis && (
        <button
          type="button"
          disabled={disabled}
          className="z-voice"
          onClick={speak}
          aria-pressed={mode === "speaking"}
        >
          {mode === "speaking" ? <Stop weight="fill" /> : <SpeakerHigh />}
          {local(mode === "speaking" ? "Stop reading" : "Read aloud")}
        </button>
      )}
      {Recognition && (
        <button
          type="button"
          disabled={disabled}
          className="z-voice"
          title={local("Dictate with your browser’s speech service")}
          onClick={listen}
          aria-pressed={mode === "listening"}
        >
          <Microphone />
          {local(mode === "listening" ? "Listening…" : "Speak")}
        </button>
      )}
    </>
  );
}
