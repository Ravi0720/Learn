'use client';

import React, { useState, useEffect, useRef } from 'react';
import '../app/globals.css' ;

const languages = [
  { label: 'English', code: 'en-US' },
  { label: 'Hindi', code: 'hi-IN' },
  { label: 'Spanish', code: 'es-ES' },
  { label: 'French', code: 'fr-FR' },
  { label: 'German', code: 'de-DE' },
];

// Language Selector Modal Component
function LanguageSelector({
  onSelect,
}: {
  onSelect: (knownLangCode: string, knownLangLabel: string, learnLangCode: string, learnLangLabel: string) => void;
}) {
  const [knownLang, setKnownLang] = useState(languages[0].code);
  const [learnLang, setLearnLang] = useState(languages[2].code);

  const handleStart = () => {
    const known = languages.find((l) => l.code === knownLang);
    const learn = languages.find((l) => l.code === learnLang);
    if (known && learn) {
      onSelect(known.code, known.label, learn.code, learn.label);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
        <h2 className="text-2xl font-bold mb-6 text-gray-900">Select Languages</h2>
        <label className="block mb-2 text-lg font-semibold text-gray-700">I know:</label>
        <select
          className="w-full p-3 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={knownLang}
          onChange={(e) => setKnownLang(e.target.value)}
          aria-label="Select known language"
        >
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>
        <label className="block mb-2 text-lg font-semibold text-gray-700">I want to learn:</label>
        <select
          className="w-full p-3 border border-gray-300 rounded-lg mb-6 focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={learnLang}
          onChange={(e) => setLearnLang(e.target.value)}
          aria-label="Select language to learn"
        >
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.label}
            </option>
          ))}
        </select>
        <button
          onClick={handleStart}
          className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition duration-200"
        >
          Start Learning
        </button>
      </div>
    </div>
  );
}

export default function Home() {
  const [knownLanguageCode, setKnownLanguageCode] = useState<string | null>(null);
  const [knownLanguageLabel, setKnownLanguageLabel] = useState<string>('');
  const [learningLanguageCode, setLearningLanguageCode] = useState<string | null>(null);
  const [learningLanguageLabel, setLearningLanguageLabel] = useState<string>('');

  const [input, setInput] = useState('');
  const [chat, setChat] = useState<{ user: string; ai: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [listening, setListening] = useState(false);
  const speakingRef = useRef(false);

  useEffect(() => {
    if (!knownLanguageCode) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech Recognition API not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = knownLanguageCode;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0][0].transcript;
      stopSpeechSynthesis();
      setInput(transcript);
      handleSubmit(transcript);
    };

    recognition.onstart = () => {
      stopSpeechSynthesis();
      setListening(true);
    };

    recognition.onend = () => setListening(false);
    recognition.onerror = (event: any) => {
      setError(`Speech recognition error: ${event.error}`);
      setListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setListening(false);
    };
  }, [knownLanguageCode]);

  const stopSpeechSynthesis = () => {
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      speakingRef.current = false;
    }
  };

  const startListening = () => {
    setError('');
    if (recognitionRef.current && !listening) {
      recognitionRef.current.start();
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window && learningLanguageCode) {
      stopSpeechSynthesis();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = learningLanguageCode;
      utterance.onstart = () => (speakingRef.current = true);
      utterance.onend = () => (speakingRef.current = false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopRecognition = () => {
    if (recognitionRef.current && listening) {
      recognitionRef.current.stop();
      setListening(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    stopRecognition();
    stopSpeechSynthesis();
    setInput(e.target.value);
  };

  async function handleSubmit(textInput: string | React.FormEvent) {
    if (typeof textInput === 'string') {
      if (!textInput.trim()) return;
      stopRecognition();
    } else {
      textInput.preventDefault();
      if (!input.trim()) return;
      stopRecognition();
      stopSpeechSynthesis();
    }

    const message = typeof textInput === 'string' ? textInput.trim() : input.trim();

    if (!knownLanguageLabel || !learningLanguageLabel) {
      setError('Select languages before chatting.');
      return;
    }

    setLoading(true);
    setError('');
    setChat((prev) => [...prev, { user: message, ai: '' }]);
    if (typeof textInput !== 'string') setInput('');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          knownLanguageLabel,
          learningLanguageLabel,
        }),
      });
      const data = await response.json();
      if (data.error) {
        setError(data.error);
        setLoading(false);
        return;
      }
      setChat((prev) => {
        const newChat = [...prev];
        newChat[newChat.length - 1].ai = data.response || 'No reply from AI';
        return newChat;
      });
      speakText(data.response || '');
    } catch {
      setError('Failed to connect to AI API');
    } finally {
      setLoading(false);
    }
  }

  if (!knownLanguageCode || !learningLanguageCode) {
    return (
      <LanguageSelector
        onSelect={(knownCode, knownLabel, learnCode, learnLabel) => {
          setKnownLanguageCode(knownCode);
          setKnownLanguageLabel(knownLabel);
          setLearningLanguageCode(learnCode);
          setLearningLanguageLabel(learnLabel);
        }}
      />
    );
  }

  return (
    <main className="max-w-2xl mx-auto p-6 bg-gray-900 text-gray-200 min-h-screen">
      <h1 className="text-3xl font-bold mb-6 text-center">Language AI Tutor</h1>
      <div className="border border-gray-700 rounded-lg p-4 h-[500px] overflow-y-auto mb-6 bg-gray-800 shadow-custom">
        {chat.length === 0 ? (
          <p className="text-gray-400 text-center">Start chatting with the AI tutor...</p>
        ) : (
          chat.map((entry, idx) => (
            <div key={idx} className="mb-4">
              <p className="chat-bubble user-bubble">
                You: {entry.user}
              </p>
              {entry.ai && (
                <p className="chat-bubble ai-bubble mt-2">
                  AI: {entry.ai}
                </p>
              )}
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleSubmit} className="flex gap-4 mb-4">
        <input
          type="text"
          className="flex-grow border border-gray-600 rounded-lg px-4 py-2 bg-gray-800 text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-500"
          placeholder={`Type your message in ${knownLanguageLabel}...`}
          value={input}
          onChange={handleInputChange}
          disabled={loading}
          aria-label="Type your message"
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
          aria-label="Send message"
        >
          {loading ? '...' : 'Send'}
        </button>
      </form>
      <button
        onClick={startListening}
        disabled={loading || listening}
        className="btn btn-secondary flex items-center gap-2"
        aria-label="Start speech recognition"
      >
        <span role="img" aria-label="microphone">🎤</span>
        {listening ? 'Listening...' : 'Speak'}
      </button>
      {error && <p className="text-red-400 mt-2">{error}</p>}
    </main>
  );
}