"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import Toast, { ToastType } from "./components/Toast"; // Assuming this component exists
import {
  PlayIcon,
  StopIcon,
  ArrowUpTrayIcon,
  ForwardIcon,
  PauseIcon,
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

  // ✅ Load voices on component mount
  useEffect(() => {
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const availableVoices = synth.getVoices();
      setVoices(availableVoices);
      // Set a default voice only if one isn't already selected and voices are available
      if (!selectedVoice && availableVoices.length > 0) {
        const defaultVoice =
          availableVoices.find((v) => v.lang.startsWith("en-US")) ||
          availableVoices.find((v) => v.lang.startsWith("en")) ||
          availableVoices[0];
        setSelectedVoice(defaultVoice.name);
      }
    };

    // Voices might load asynchronously.
    loadVoices();
    if (synth.onvoiceschanged !== undefined) {
      synth.onvoiceschanged = loadVoices;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // <-- Dependency array is empty to run only once on mount

  // ✅ Upload handler
  const handleFile = useCallback(async (file: File | null) => {
    if (!file) {
      showToast("No file selected.", "error");
      return;
    }
    setLoading(true);
    setText(""); // Clear previous text
    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/extract-text", { method: "POST", body: fd });
      const data = await res.json();

      if (!res.ok) {
        // Use the detailed error message from the backend
        throw new Error(data.detail || data.error || "Failed to extract text.");
      }

      setText(data.text || "");
      showToast("PDF text extracted successfully!", "success");
    } catch (err) {
      console.error(err);
      showToast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ Speech synthesis functions
  const speakText = useCallback(() => {
    if (!text.trim()) return;
    const synth = window.speechSynthesis;
    
    // If paused, just resume. Otherwise, start new speech.
    if (isPaused) {
        synth.resume();
        setIsPaused(false);
        return;
    }

    synth.cancel(); // Stop any currently playing speech

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find((v) => v.name === selectedVoice);
    if (voice) utterance.voice = voice;
    
    utterance.volume = volume;
    utterance.rate = rate;

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };
    utterance.onerror = (event) => {
      console.error("SpeechSynthesisUtterance.onerror", event);
      showToast("An error occurred during speech.", "error");
      setIsPlaying(false);
      setIsPaused(false);
    };

    utteranceRef.current = utterance;
    synth.speak(utterance);
    setIsPlaying(true);
    setIsPaused(false);
  }, [text, volume, rate, selectedVoice, voices, isPaused]);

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
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  };

  // This function provides a temporary speed boost.
  const fastForward = () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const synth = window.speechSynthesis;
    if (isPlaying && !isPaused && utteranceRef.current) {
        // Temporarily increase rate without affecting the slider state
        utteranceRef.current.rate = rate * 1.5; 
        
        // Use a timer to revert to the user-selected rate
        setTimeout(() => {
            // Check if speech is still ongoing before resetting rate
            if (window.speechSynthesis.speaking && utteranceRef.current) {
                 utteranceRef.current.rate = rate;
            }
        }, 2000); // Fast forward for 2 seconds
    }
  };


  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-3xl bg-white shadow-xl rounded-2xl p-8 space-y-6">
        <h1 className="text-3xl font-bold text-center text-gray-800">
          PDF to Audio Converter 🗣️
        </h1>

        {/* Upload */}
        <div
          className="border-2 border-dashed border-gray-300 rounded-lg p-10 text-center cursor-pointer hover:border-blue-500 hover:bg-gray-50 transition-all duration-300"
          onClick={() => (document.getElementById("file-upload") as HTMLInputElement)?.click()}
        >
          <ArrowUpTrayIcon className="w-12 h-12 mx-auto text-gray-400" />
          <p className="text-gray-600 mt-2 font-semibold">
            {loading ? "Processing PDF..." : "Click or Drag PDF here"}
          </p>
          <input
            type="file"
            id="file-upload"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] || null)}
            disabled={loading}
          />
        </div>

        {/* Text Area */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full h-60 border border-gray-300 rounded-md p-4 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700 transition"
          placeholder="Extracted PDF text will appear here. You can also paste your own text."
        />

        {/* AUDIO CONTROLS */}
        <div className="mt-6 border-t pt-6 space-y-5">
          {/* Voice Selector */}
          <div>
            <label htmlFor="voice-select" className="block mb-2 font-medium text-gray-700">
              Voice
            </label>
            <select
              id="voice-select"
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="w-full border border-gray-300 rounded-md p-2 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={voices.length === 0}
            >
              {voices.map((voice) => (
                <option key={voice.name} value={voice.name}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </div>

          {/* Controls Row */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-x-6 gap-y-4">
            {/* Volume (Left) */}
            <div className="w-full md:flex-1 flex items-center gap-3">
              <label className="font-medium whitespace-nowrap text-sm text-gray-600">Volume</label>
              <input
                type="range" min="0" max="1" step="0.1"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            {/* Play Controls (Center) */}
            <div className="flex justify-center items-center gap-3 order-first md:order-none">
              {!isPlaying ? (
                <button
                  onClick={speakText}
                  disabled={!text.trim() || loading}
                  className="p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm"
                  aria-label="Play"
                >
                  <PlayIcon className="w-7 h-7" />
                </button>
              ) : (
                <>
                  <button
                    onClick={togglePause}
                    className="p-3 bg-yellow-500 text-white rounded-full hover:bg-yellow-600 transition shadow-sm"
                    aria-label={isPaused ? "Resume" : "Pause"}
                  >
                    {isPaused ? <PlayIcon className="w-7 h-7" /> : <PauseIcon className="w-7 h-7" />}
                  </button>
                   <button
                    onClick={fastForward}
                    disabled={isPaused}
                    className="p-3 bg-green-500 text-white rounded-full hover:bg-green-600 transition disabled:opacity-50 shadow-sm"
                    aria-label="Fast Forward"
                  >
                    <ForwardIcon className="w-6 h-6" />
                  </button>
                  <button
                    onClick={stopSpeech}
                    className="p-3 bg-red-500 text-white rounded-full hover:bg-red-600 transition shadow-sm"
                    aria-label="Stop"
                  >
                    <StopIcon className="w-7 h-7" />
                  </button>
                </>
              )}
            </div>

            {/* Speed (Right) */}
            <div className="w-full md:flex-1 flex items-center gap-3">
              <label className="font-medium whitespace-nowrap text-sm text-gray-600">Speed</label>
              <input
                type="range" min="0.5" max="2" step="0.1"
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)} show={false}        />
      )}
    </main>
  );
}