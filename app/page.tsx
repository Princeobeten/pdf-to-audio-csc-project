"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import Toast, { ToastType } from "./components/Toast";
import {
  PlayIcon,
  StopIcon,
  ArrowUpTrayIcon,
  ForwardIcon,
  PauseIcon, // Added for the pause button icon
} from "@heroicons/react/24/solid";

export default function Page() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>("");
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(1);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // ✅ Toast helper
  const showToast = (message: string, type: ToastType = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ✅ Load voices
  useEffect(() => {
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const availableVoices = synth.getVoices();
      setVoices(availableVoices);
      if (!selectedVoice && availableVoices.length > 0) {
        // Default to a common English voice if available
        const defaultVoice =
          availableVoices.find((v) => v.name === "Google US English") || availableVoices[0];
        setSelectedVoice(defaultVoice.name);
      }
    };
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }, [selectedVoice]);

  // ✅ Upload handler
  // In your Page() component inside the handleFile function

  const handleFile = useCallback(async (file: File | null) => {
    // ... (file checks and setLoading)
    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/extract-text", { method: "POST", body: fd });
      const data = await res.json();

      // ✅ ADD THIS LINE TO DEBUG
      console.log("API Response Data:", data);

      if (!res.ok) throw new Error(data?.error || data?.detail || "Failed to extract");

      setText(data.text || "");
      showToast("PDF text extracted!", "success");

    } catch (err) {
      console.error(err);
      showToast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ Speech
  const speakText = useCallback(() => {
    if (!text.trim()) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);

    utterance.volume = volume;
    utterance.rate = rate;
    const voice = voices.find((v) => v.name === selectedVoice);
    if (voice) utterance.voice = voice;

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      showToast("Speech failed", "error");
      setIsPlaying(false);
      setIsPaused(false);
    };

    utteranceRef.current = utterance;
    synth.speak(utterance);
    setIsPlaying(true);
    setIsPaused(false);
  }, [text, volume, rate, selectedVoice, voices]);

  const togglePause = () => {
    const synth = window.speechSynthesis;
    if (isPaused) {
      synth.resume();
      setIsPaused(false);
    } else {
      synth.pause();
      setIsPaused(true);
    }
  };

  const stopSpeech = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  };

  const fastForward = () => {
    const synth = window.speechSynthesis;
    if (isPlaying && !isPaused) {
      synth.pause();
      if (utteranceRef.current) {
        // Increase the rate but don't save it to state
        utteranceRef.current.rate = rate * 1.5;
      }
      synth.resume();
      // Reset to original rate after a short duration
      setTimeout(() => {
        if (utteranceRef.current) {
          utteranceRef.current.rate = rate;
        }
      }, 2000); // Fast forward for 2 seconds
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-3xl bg-white shadow-md rounded-xl p-8 space-y-6">
        <h1 className="text-3xl font-bold text-center text-blue-600">PDF → Text → Audio</h1>

        {/* Upload */}
        <div
          className="border-2 border-dashed border-blue-400 rounded-lg p-10 text-center cursor-pointer hover:border-blue-500 transition"
          onClick={() => document.getElementById("file-upload")?.click()}
        >
          <ArrowUpTrayIcon className="w-10 h-10 mx-auto text-gray-500" />
          <p className="text-gray-600 mt-2">
            {loading ? "Processing..." : "Click or Drag PDF here"}
          </p>
          <input
            type="file"
            id="file-upload"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] || null)}
          />
        </div>

        {/* Text Area */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full h-64 border rounded-md p-3 focus:outline-blue-400 text-black border-blue-400"
          placeholder="Extracted PDF text will appear here/Paste your text here..."
        />

        {/* AUDIO CONTROLS */}
        <div className="mt-6 border-t pt-4 space-y-4">
          {/* Voice Selector */}
          <div>
            <label htmlFor="voice-select" className="block mb-2 font-medium text-black">
              Voice
            </label>
            <select
              id="voice-select"
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="w-full border rounded-md p-2 text-black"
            >
              {voices.map((voice, i) => (
                <option key={i} value={voice.name}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </div>

          {/* Controls Row */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-x-6 gap-y-4">
            {/* Volume (Left) */}
            <div className="w-full md:flex-1 flex items-center gap-3">
              <label className="font-medium whitespace-nowrap text-sm text-black">Volume</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            {/* Play Controls (Center) */}
            <div className="flex justify-center items-center gap-4 order-first md:order-none">
              {!isPlaying ? (
                <button
                  onClick={speakText}
                  disabled={!text.trim() || loading}
                  className="p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50 transition"
                  aria-label="Play"
                >
                  <PlayIcon className="w-6 h-6" />
                </button>
              ) : (
                <>
                  <button
                    onClick={togglePause}
                    className="p-3 bg-yellow-500 text-white rounded-full hover:bg-yellow-600 transition"
                    aria-label={isPaused ? "Resume" : "Pause"}
                  >
                    {isPaused ? (
                      <PlayIcon className="w-6 h-6" />
                    ) : (
                      <PauseIcon className="w-6 h-6" />
                    )}
                  </button>
                  <button
                    onClick={fastForward}
                    className="p-3 bg-green-500 text-white rounded-full hover:bg-green-600 transition"
                    aria-label="Fast Forward"
                  >
                    <ForwardIcon className="w-6 h-6" />
                  </button>
                  <button
                    onClick={stopSpeech}
                    className="p-3 bg-red-500 text-white rounded-full hover:bg-red-600 transition"
                    aria-label="Stop"
                  >
                    <StopIcon className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {/* Speed (Right) */}
            <div className="w-full md:flex-1 flex items-center gap-3">
              <label className="font-medium whitespace-nowrap text-sm text-black">Speed</label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          show={!!toast}
          onClose={() => setToast(null)}
        />
      )}
    </main>
  );
}