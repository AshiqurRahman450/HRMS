import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Upload,
  Trash2,
  Volume2,
  Download,
  Loader2,
  AlertCircle,
  Sparkles,
  Rocket,
  Wrench,
  HeartHandshake,
} from 'lucide-react';
import api from '../services/api';
import { extractErrorMessage } from '../utils/formatters';

export const IDEA_TYPES = [
  {
    value: 'Innovative Idea',
    label: 'Innovative Idea',
    hint: 'Smart new feature, tech, or creative solution',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    icon: Sparkles,
  },
  {
    value: 'Crazy / Bold Idea',
    label: 'Crazy / Bold Idea',
    hint: 'Wild moonshot or out-of-the-box breakthrough',
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    icon: Rocket,
  },
  {
    value: 'Process Improvement',
    label: 'Process Improvement',
    hint: 'Faster field ops, smoother workflows, cost savings',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Wrench,
  },
  {
    value: 'Customer Delight',
    label: 'Customer Delight',
    hint: 'Make Alpha Elevators customers say WOW',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: HeartHandshake,
  },
];

export const IDEA_CATEGORIES = [
  'Product & Engineering',
  'Operations & Field Service',
  'Customer Experience',
  'Workplace & Culture',
  'Sales & Growth',
  'Cost Saving & Efficiency',
  'Safety & Quality',
  'Moonshot / Crazy Idea',
  'Other',
];

export const IDEA_STATUSES = [
  'Submitted',
  'Under HR Review',
  'HR Responded',
  'Shared with Management',
  'Approved / Implemented',
  'Not Selected',
];

export const MANAGEMENT_DECISIONS = [
  'Pending Management Review',
  'Shortlisted by Management',
  'Approved for Implementation',
  'Deferred',
];

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function IdeaTypeBadge({ type }) {
  const meta = IDEA_TYPES.find((t) => t.value === type) || IDEA_TYPES[0];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${meta.badgeClass}`}
    >
      <Icon className="w-3 h-3" />
      {type || 'Innovative Idea'}
    </span>
  );
}

function pickSupportedAudioMime() {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported?.(mime)) return mime;
  }
  return '';
}

function mimeToExt(mime = '') {
  const lower = mime.toLowerCase();
  if (lower.includes('mp4') || lower.includes('m4a')) return '.m4a';
  if (lower.includes('ogg')) return '.ogg';
  if (lower.includes('wav')) return '.wav';
  if (lower.includes('mpeg') || lower.includes('mp3')) return '.mp3';
  return '.webm';
}

export function VoiceNoteRecorder({ file, duration, onChange }) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [previewUrl, setPreviewUrl] = useState('');
  const [micError, setMicError] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const startTimeRef = useRef(0);

  useEffect(() => {
    if (!file) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return '';
      });
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    setMicError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError(
        'Live microphone recording requires HTTPS or a supported browser. You can still upload a recorded voice memo using "Upload Audio File" right next to this button.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredMime = pickSupportedAudioMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      startTimeRef.current = Date.now();
      setElapsed(0);
      setRecording(true);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        clearInterval(timerRef.current);
        const totalSecs = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const finalMime = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        const ext = mimeToExt(finalMime);
        const recordedFile = new File([blob], `idea_voice_note_${Date.now()}${ext}`, {
          type: finalMime,
        });
        onChange(recordedFile, totalSecs);
        setRecording(false);
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
      };

      recorder.start(250);
      timerRef.current = setInterval(() => {
        const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setElapsed(secs);
        // Auto-stop at 5 minutes to keep upload under 15MB
        if (secs >= 300) {
          stopRecording();
        }
      }, 300);
    } catch (err) {
      setRecording(false);
      setMicError(
        err?.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow mic access in browser settings or use "Upload Audio File".'
          : 'Could not access microphone on this device. Please use "Upload Audio File" instead.'
      );
    }
  };

  const stopRecording = () => {
    clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFilePick = (e) => {
    setMicError('');
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (picked.size > 15 * 1024 * 1024) {
      setMicError('Audio file must be smaller than 15 MB.');
      return;
    }

    // Read audio duration if browser can decode metadata
    const tempUrl = URL.createObjectURL(picked);
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const secs = Number.isFinite(probe.duration) ? Math.round(probe.duration) : 0;
      URL.revokeObjectURL(tempUrl);
      onChange(picked, secs);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      onChange(picked, 0);
    };
    probe.src = tempUrl;
    e.target.value = '';
  };

  const clearVoice = () => {
    setMicError('');
    onChange(null, 0);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
            <Mic className="w-4 h-4 text-teal-600" />
            Voice Note (Record Live or Upload Audio — Optional if you wrote a note)
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Prefer speaking out your idea? Record up to 5 minutes or attach an audio file (MP3, WAV, M4A, WEBM, OGG).
          </p>
        </div>
      </div>

      {!recording && !file && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Mic className="w-4 h-4" /> Start Voice Recording
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-navy-800 border border-slate-300 text-xs font-semibold cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-blue-600" />
            Upload Audio File
            <input
              type="file"
              accept="audio/*,.webm,.mp3,.wav,.m4a,.ogg,.aac"
              onChange={handleFilePick}
              className="hidden"
            />
          </label>
        </div>
      )}

      {recording && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-600" />
            </span>
            <div>
              <p className="text-xs font-bold text-rose-900">Recording your voice idea...</p>
              <p className="text-[11px] font-mono font-bold text-rose-700">{formatDuration(elapsed)} / 05:00</p>
            </div>
          </div>
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs"
          >
            <Square className="w-3.5 h-3.5 fill-current" /> Stop Recording
          </button>
        </div>
      )}

      {file && !recording && (
        <div className="p-3.5 rounded-xl bg-white border border-teal-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-2 rounded-lg bg-teal-50 text-teal-700 shrink-0">
                <Volume2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-navy-900 truncate">{file.name}</p>
                <p className="text-[11px] text-slate-500">
                  {duration > 0 ? `Duration ${formatDuration(duration)} • ` : ''}
                  {(file.size / 1024).toFixed(0)} KB ready to attach
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearVoice}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
          {previewUrl && <audio controls src={previewUrl} className="w-full h-9" />}
        </div>
      )}

      {micError && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{micError}</span>
        </div>
      )}
    </div>
  );
}

export function ProtectedAudioPlayer({ ideaId, voiceNote }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  if (!voiceNote?.url) return null;

  const loadAudio = async () => {
    if (blobUrl) return blobUrl;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/ideas/${ideaId}/audio`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: voiceNote.mimeType || 'audio/webm' });
      const url = URL.createObjectURL(blob);
      setBlobUrl(url);
      return url;
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load voice note audio.'));
      return '';
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    const url = blobUrl || (await loadAudio());
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = voiceNote.originalName || `voice_note_${ideaId}.webm`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-navy-900 min-w-0">
          <Volume2 className="w-4 h-4 text-teal-600 shrink-0" />
          <span className="truncate">
            Voice Note{voiceNote.durationSeconds ? ` (${formatDuration(voiceNote.durationSeconds)})` : ''}
          </span>
          {voiceNote.size > 0 && (
            <span className="text-[11px] font-normal text-slate-500 shrink-0">
              {(voiceNote.size / 1024).toFixed(0)} KB
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {!blobUrl && (
            <button
              type="button"
              disabled={loading}
              onClick={loadAudio}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-xs font-semibold transition-colors"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
              {loading ? 'Loading...' : 'Play Voice Note'}
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={handleDownload}
            title="Download voice note"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </div>

      {blobUrl && <audio controls autoPlay src={blobUrl} className="w-full h-9" />}
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
