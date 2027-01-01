import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Film,
  ListPlus,
  Pause,
  Play,
  Plus,
  Scissors,
  Trash2,
} from 'lucide-react';
import { ACTION_MAP, formatTime, UI } from '../i18n';
import type { Lang, MatchEvent, VideoClip } from '../types';

interface VideoClipperPanelProps {
  lang: Lang;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  videoUrl: string | null;
  videoTime: number;
  videoDuration: number;
  events: MatchEvent[];
  preRollSec: number;
  postRollSec: number;
  videoSyncOffsetSec: number;
  onToast: (msg: string, ms?: number) => void;
  onVideoTimeSync: (t: number) => void;
}

const STORAGE_KEY = 'goolkeper-analyse-dz-video-clips';

function loadClips(): VideoClip[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function VideoClipperPanel({
  lang,
  videoRef,
  videoUrl,
  videoTime,
  videoDuration,
  events,
  preRollSec,
  postRollSec,
  videoSyncOffsetSec,
  onToast,
  onVideoTimeSync,
}: VideoClipperPanelProps) {
  const [clips, setClips] = useState<VideoClip[]>(loadClips);
  const [inSec, setInSec] = useState(0);
  const [outSec, setOutSec] = useState(10);
  const [title, setTitle] = useState('');

  const [previewClipId, setPreviewClipId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportLabel, setExportLabel] = useState('');
  const [exportProgress, setExportProgress] = useState(0);
  const cancelRef = useRef(false);
  const previewTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clips));
    } catch {
      // ignore storage quota errors
    }
  }, [clips]);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      if (previewTimerRef.current) window.clearInterval(previewTimerRef.current);
    };
  }, []);

  const safeDuration = Math.max(0.1, videoDuration || 0);

  const handleSetIn = () => {
    const cur = videoRef.current ? videoRef.current.currentTime : videoTime;
    const rounded = Math.round(cur * 10) / 10;
    setInSec(rounded);
    if (outSec <= rounded) {
      setOutSec(Math.min(videoDuration || rounded + 10, Math.round((rounded + 10) * 10) / 10));
    }
  };

  const handleSetOut = () => {
    const cur = videoRef.current ? videoRef.current.currentTime : videoTime;
    const rounded = Math.round(cur * 10) / 10;
    setOutSec(rounded);
  };

  const handleAddClip = () => {
    const start = Math.max(0, Number(inSec) || 0);
    const end = Math.max(0, Number(outSec) || 0);
    if (end <= start) {
      onToast(UI.clipper.invalidRange[lang], 2200);
      return;
    }
    const clipName =
      title.trim() || `${UI.clipper.defaultClipName[lang]} ${clips.length + 1}`;
    const newClip: VideoClip = {
      id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: clipName,
      startSec: Math.round(start * 10) / 10,
      endSec: Math.round(end * 10) / 10,
      createdAt: Date.now(),
    };
    setClips((prev) => [...prev, newClip]);
    setTitle('');
    setInSec(newClip.endSec);
    setOutSec(
      videoDuration > 0
        ? Math.min(videoDuration, Math.round((newClip.endSec + 10) * 10) / 10)
        : Math.round((newClip.endSec + 10) * 10) / 10
    );
  };

  const handleImportFromEvents = () => {
    if (events.length === 0) return;
    const generated: VideoClip[] = [...events]
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((ev, idx) => {
        const center = Math.max(0, ev.timestamp + videoSyncOffsetSec);
        const start = Math.max(0, Math.round((center - preRollSec) * 10) / 10);
        const endRaw = center + postRollSec;
        const end =
          videoDuration > 0
            ? Math.min(videoDuration, Math.round(endRaw * 10) / 10)
            : Math.round(endRaw * 10) / 10;
        const label = ACTION_MAP[ev.actionKey]?.label[lang] ?? ev.actionKey;
        return {
          id: `clip-ev-${ev.id}-${Date.now()}-${idx}`,
          title: `${formatTime(ev.timestamp)} - ${label}`,
          startSec: start,
          endSec: Math.max(start + 1, end),
          createdAt: Date.now(),
        };
      });
    setClips((prev) => [...prev, ...generated]);
    onToast(`${UI.clipper.importedToast[lang]} (${generated.length})`, 2200);
  };

  const stopPreview = () => {
    if (previewTimerRef.current) {
      window.clearInterval(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    setPreviewClipId(null);
    if (videoRef.current) videoRef.current.pause();
  };

  const handlePreviewClip = (clip: VideoClip) => {
    const v = videoRef.current;
    if (!v || !videoUrl) {
      onToast(UI.clipper.needVideo[lang], 2200);
      return;
    }
    if (previewClipId === clip.id) {
      stopPreview();
      return;
    }
    stopPreview();
    setPreviewClipId(clip.id);
    v.currentTime = clip.startSec;
    onVideoTimeSync(clip.startSec);
    v.play().catch(() => {});

    previewTimerRef.current = window.setInterval(() => {
      if (!videoRef.current) return;
      onVideoTimeSync(videoRef.current.currentTime);
      if (videoRef.current.currentTime >= clip.endSec || videoRef.current.paused) {
        stopPreview();
      }
    }, 80);
  };

  const recordClipsToWebm = async (targetClips: VideoClip[], fileName: string) => {
    const v = videoRef.current;
    if (!v || !videoUrl || v.readyState < 2) {
      onToast(UI.clipper.needVideo[lang], 2400);
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      onToast('MediaRecorder is not supported in this browser.', 2600);
      return;
    }
    if (targetClips.length === 0 || isExporting) return;

    stopPreview();
    cancelRef.current = false;
    setIsExporting(true);
    setExportProgress(0);
    setExportLabel(fileName);

    const out = document.createElement('canvas');
    out.width = v.videoWidth > 0 ? Math.min(1280, v.videoWidth) : 960;
    out.height = v.videoHeight > 0 ? Math.round((out.width * v.videoHeight) / v.videoWidth) : 540;
    const ctx = out.getContext('2d');
    if (!ctx) {
      setIsExporting(false);
      return;
    }

    const canvasStream = out.captureStream(30);
    // Attach audio track from video if browser allows captureStream()
    try {
      const videoWithCapture = v as HTMLVideoElement & {
        captureStream?: () => MediaStream;
        mozCaptureStream?: () => MediaStream;
      };
      const mediaStream = videoWithCapture.captureStream?.() ?? videoWithCapture.mozCaptureStream?.();
      const audioTracks = mediaStream?.getAudioTracks() ?? [];
      if (audioTracks.length > 0) {
        canvasStream.addTrack(audioTracks[0]);
      }
    } catch {
      // Fallback to silent video track
    }

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

    const recorder = new MediaRecorder(canvasStream, { mimeType: mime });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    });

    const totalSec = targetClips.reduce((acc, c) => acc + Math.max(0.2, c.endSec - c.startSec), 0);
    let completedSec = 0;

    const prevMuted = v.muted;
    const prevRate = v.playbackRate;
    v.playbackRate = 1;
    v.muted = false;

    recorder.start(200);

    for (let i = 0; i < targetClips.length; i++) {
      if (cancelRef.current) break;
      const clip = targetClips[i];
      const clipLen = Math.max(0.2, clip.endSec - clip.startSec);

      v.currentTime = clip.startSec;
      await new Promise<void>((resolve) => {
        const onSeek = () => {
          v.removeEventListener('seeked', onSeek);
          resolve();
        };
        v.addEventListener('seeked', onSeek);
        window.setTimeout(() => {
          v.removeEventListener('seeked', onSeek);
          resolve();
        }, 700);
      });

      await v.play().catch(() => {});

      await new Promise<void>((resolve) => {
        const drawFrame = () => {
          if (cancelRef.current || v.currentTime >= clip.endSec || v.ended) {
            v.pause();
            resolve();
            return;
          }
          ctx.drawImage(v, 0, 0, out.width, out.height);
          const localDone = Math.max(0, Math.min(clipLen, v.currentTime - clip.startSec));
          const pct = Math.min(100, Math.round(((completedSec + localDone) / totalSec) * 100));
          setExportProgress(pct);
          onVideoTimeSync(v.currentTime);
          window.requestAnimationFrame(drawFrame);
        };
        window.requestAnimationFrame(drawFrame);
      });

      completedSec += clipLen;
    }

    v.pause();
    v.muted = prevMuted;
    v.playbackRate = prevRate;

    recorder.stop();
    const blob = await donePromise;
    setIsExporting(false);
    setExportProgress(0);
    setExportLabel('');

    if (!cancelRef.current && blob.size > 0) {
      const safeName = fileName.replace(/[<>:"/\\|?*]+/g, '_').trim() || 'gk-clip';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.webm`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      onToast(UI.clipper.exportedToast[lang], 2400);
    }
  };

  const handleExportJson = () => {
    const payload = clips.map((c, idx) => ({
      order: idx + 1,
      title: c.title,
      startSec: c.startSec,
      endSec: c.endSec,
      durationSec: Math.round((c.endSec - c.startSec) * 10) / 10,
      startFormatted: formatTime(c.startSec),
      endFormatted: formatTime(c.endSec),
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gk-video-clips-${Date.now()}.json`;
    a.click();
  };

  const inPct = videoDuration > 0 ? Math.max(0, Math.min(100, (inSec / safeDuration) * 100)) : 0;
  const outPct = videoDuration > 0 ? Math.max(inPct, Math.min(100, (outSec / safeDuration) * 100)) : 0;

  return (
    <div className="rounded-2xl border border-amber-500/35 bg-slate-900/90 p-4 shadow-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scissors className="h-5 w-5 text-amber-400" />
          <h3 className="text-sm font-bold text-white">{UI.clipper.title[lang]}</h3>
          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
            {clips.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {events.length > 0 && (
            <button
              onClick={handleImportFromEvents}
              disabled={isExporting}
              className="flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40"
            >
              <ListPlus className="h-3.5 w-3.5" />
              {UI.clipper.importFromEvents[lang]}
            </button>
          )}
          {clips.length > 0 && (
            <>
              {isExporting ? (
                <button
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="cursor-pointer rounded-xl bg-rose-500 px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  {UI.clipper.cancel[lang]} ({exportProgress}%)
                </button>
              ) : (
                <button
                  onClick={() => recordClipsToWebm(clips, `gk-match-clips-${Date.now()}`)}
                  disabled={!videoUrl}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
                >
                  <Film className="h-3.5 w-3.5" />
                  {UI.clipper.exportAll[lang]}
                </button>
              )}
              <button
                onClick={handleExportJson}
                className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
              >
                {UI.clipper.exportJson[lang]}
              </button>
              <button
                onClick={() => {
                  stopPreview();
                  setClips([]);
                }}
                disabled={isExporting}
                className="cursor-pointer rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40"
              >
                {UI.clipper.clearClips[lang]}
              </button>
            </>
          )}
        </div>
      </div>

      {!videoUrl && (
        <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {UI.clipper.needVideo[lang]}
        </div>
      )}

      {/* Mark In / Out Controls */}
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
        <button
          onClick={handleSetIn}
          disabled={!videoUrl || isExporting}
          className="cursor-pointer rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-40"
        >
          {UI.clipper.setIn[lang]} ({formatTime(videoTime)})
        </button>
        <label className="flex items-center gap-1 text-[11px] text-slate-300">
          <span>{UI.clipper.inLabel[lang]}</span>
          <input
            type="number"
            min={0}
            step={0.1}
            value={inSec}
            onChange={(e) => setInSec(Math.max(0, Number(e.target.value) || 0))}
            className="w-16 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-center font-mono text-xs text-white"
          />
        </label>

        <button
          onClick={handleSetOut}
          disabled={!videoUrl || isExporting}
          className="cursor-pointer rounded-lg bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-bold text-sky-300 hover:bg-sky-500/30 disabled:opacity-40"
        >
          {UI.clipper.setOut[lang]} ({formatTime(videoTime)})
        </button>
        <label className="flex items-center gap-1 text-[11px] text-slate-300">
          <span>{UI.clipper.outLabel[lang]}</span>
          <input
            type="number"
            min={0}
            step={0.1}
            value={outSec}
            onChange={(e) => setOutSec(Math.max(0, Number(e.target.value) || 0))}
            className="w-16 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-center font-mono text-xs text-white"
          />
        </label>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={UI.clipper.clipTitlePlaceholder[lang]}
          className="min-w-[160px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
        />

        <button
          onClick={handleAddClip}
          disabled={isExporting}
          className="flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          {UI.clipper.addClip[lang]}
        </button>
      </div>

      {/* Visual Range Bar */}
      {videoDuration > 0 && (
        <div className="relative mb-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="absolute top-0 bottom-0 rounded-full bg-amber-400/80"
            style={{ left: `${inPct}%`, width: `${Math.max(1, outPct - inPct)}%` }}
          />
        </div>
      )}

      {isExporting && (
        <div className="mb-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-200">
          {UI.clipper.exporting[lang]} {exportLabel} — {exportProgress}%
        </div>
      )}

      {/* Clips List */}
      <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
        {clips.length === 0 ? (
          <p className="col-span-full py-3 text-center text-xs text-slate-400">
            {UI.clipper.noClips[lang]}
          </p>
        ) : (
          clips.map((clip, idx) => {
            const dur = Math.max(0, Math.round((clip.endSec - clip.startSec) * 10) / 10);
            const isPlayingThis = previewClipId === clip.id;
            return (
              <div
                key={clip.id}
                className={`flex flex-col gap-2 rounded-xl border p-2.5 text-xs ${
                  isPlayingThis
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-white">
                      {idx + 1}. {clip.title}
                    </p>
                    <p className="font-mono text-[11px] text-amber-300">
                      {formatTime(clip.startSec)} → {formatTime(clip.endSec)} ({dur}s)
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      if (previewClipId === clip.id) stopPreview();
                      setClips((prev) => prev.filter((c) => c.id !== clip.id));
                    }}
                    disabled={isExporting}
                    className="cursor-pointer rounded p-1 text-rose-400 hover:bg-rose-500/20 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handlePreviewClip(clip)}
                    disabled={!videoUrl || isExporting}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-slate-800 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                  >
                    {isPlayingThis ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {UI.clipper.preview[lang]}
                  </button>
                  <button
                    onClick={() => recordClipsToWebm([clip], clip.title)}
                    disabled={!videoUrl || isExporting}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-amber-500/20 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30 disabled:opacity-40"
                  >
                    <Download className="h-3 w-3" />
                    {UI.clipper.exportOne[lang]}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
