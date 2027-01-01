import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  CheckSquare,
  Circle,
  Crosshair,
  Download,
  Film,
  ListVideo,
  Minus,
  Move,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  Save,
  Scissors,
  Square,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { ACTION_MAP, formatTime, UI } from '../i18n';
import type { DrawShape, DrawTool, Lang, MatchEvent, Point } from '../types';
import { drawPitchBackground, renderShape } from '../utils/canvasDraw';
import { VideoClipperPanel } from './VideoClipperPanel';
import {
  blendPatch,
  drawSelectionRing,
  extractPatch,
  getShapeAnchor,
  getShapeAtTime,
  hitTestShape,
  matchPatch,
  removeKeyframeNear,
  translatePoints,
  upsertKeyframe,
} from '../utils/motionTrack';

interface VideoTelestrationViewProps {
  lang: Lang;
  events: MatchEvent[];
  selectedEventId: string | null;
  setSelectedEventId: (id: string | null) => void;
  preRollSec: number;
  setPreRollSec: (sec: number) => void;
  postRollSec: number;
  setPostRollSec: (sec: number) => void;
  videoSyncOffsetSec: number;
  setVideoSyncOffsetSec: (sec: number) => void;
  onSaveDrawingsToEvent: (eventId: string, drawings: DrawShape[]) => void;
  onQuickTagAtTime: (timeSec: number, drawings: DrawShape[]) => void;
}

const COLORS = ['#10b981', '#facc15', '#ef4444', '#38bdf8', '#f97316', '#ffffff'];
const SPEEDS = [0.25, 0.5, 1, 1.5, 2];

export function VideoTelestrationView({
  lang,
  events,
  selectedEventId,
  setSelectedEventId,
  preRollSec,
  setPreRollSec,
  postRollSec,
  setPostRollSec,
  videoSyncOffsetSec,
  setVideoSyncOffsetSec,
  onSaveDrawingsToEvent,
  onQuickTagAtTime,
}: VideoTelestrationViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [speed, setSpeed] = useState(1);

  const [tool, setTool] = useState<DrawTool>('cone');
  const [interactionMode, setInteractionMode] = useState<'draw' | 'select'>('draw');
  const [color, setColor] = useState('#10b981');
  const [strokeWidth, setStrokeWidth] = useState(3);

  const [shapes, setShapes] = useState<DrawShape[]>([]);
  const [redoStack, setRedoStack] = useState<DrawShape[][]>([]);
  const [history, setHistory] = useState<DrawShape[][]>([]);
  const [activeShape, setActiveShape] = useState<DrawShape | null>(null);
  const [conePoints, setConePoints] = useState<Point[]>([]);
  const [hoverPoint, setHoverPoint] = useState<Point | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Motion tracking state
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const [trackDurationSec, setTrackDurationSec] = useState(3);
  const [isTracking, setIsTracking] = useState(false);
  const [trackProgress, setTrackProgress] = useState(0);
  const trackCancelRef = useRef(false);
  const dragStateRef = useRef<{
    shapeId: string;
    startPt: Point;
    origPoints: Point[];
    moved: boolean;
  } | null>(null);
  const shapesRef = useRef<DrawShape[]>(shapes);
  const selectedShapeIdRef = useRef<string | null>(selectedShapeId);
  const activeShapeRef = useRef<DrawShape | null>(activeShape);
  const conePointsRef = useRef<Point[]>(conePoints);
  const hoverPointRef = useRef<Point | null>(hoverPoint);
  shapesRef.current = shapes;
  selectedShapeIdRef.current = selectedShapeId;
  activeShapeRef.current = activeShape;
  conePointsRef.current = conePoints;
  hoverPointRef.current = hoverPoint;

  // Highlight Reel state
  const [showReel, setShowReel] = useState(false);
  const [showClipper, setShowClipper] = useState(false);
  const [reelFilter, setReelFilter] = useState<'all' | 'saves' | 'goals' | 'drawings'>('all');
  const [reelSelectedIds, setReelSelectedIds] = useState<string[]>(() =>
    events.filter((e) => ACTION_MAP[e.actionKey]?.isSave || (e.drawings?.length ?? 0) > 0).map((e) => e.id)
  );
  const [reelPlaying, setReelPlaying] = useState(false);
  const [reelIndex, setReelIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const reelTimerRef = useRef<number | null>(null);
  const exportCancelRef = useRef(false);

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null;

  const reelCandidates = events
    .filter((e) => {
      if (reelFilter === 'saves') return ACTION_MAP[e.actionKey]?.isSave;
      if (reelFilter === 'goals') return ACTION_MAP[e.actionKey]?.isGoal;
      if (reelFilter === 'drawings') return (e.drawings?.length ?? 0) > 0;
      return true;
    })
    .sort((a, b) => a.timestamp - b.timestamp);

  const activeReelEvents = events
    .filter((e) => reelSelectedIds.includes(e.id))
    .sort((a, b) => a.timestamp - b.timestamp);

  const toggleReelId = (id: string) => {
    setReelSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const stopReel = () => {
    if (reelTimerRef.current) {
      window.clearTimeout(reelTimerRef.current);
      reelTimerRef.current = null;
    }
    setReelPlaying(false);
    if (videoRef.current) videoRef.current.pause();
  };

  const playClipAt = (idx: number) => {
    if (idx >= activeReelEvents.length) {
      stopReel();
      return;
    }
    const ev = activeReelEvents[idx];
    setReelIndex(idx);
    setSelectedEventId(ev.id);
    setShapes(ev.drawings ?? []);

    const clipDurationMs = Math.max(2, preRollSec + postRollSec) * 1000;

    if (videoRef.current && videoUrl) {
      const start = Math.max(0, ev.timestamp - preRollSec);
      videoRef.current.currentTime = start;
      videoRef.current.play().catch(() => {});
      setVideoPlaying(true);
    }

    reelTimerRef.current = window.setTimeout(() => {
      playClipAt(idx + 1);
    }, videoUrl ? clipDurationMs : 2800);
  };

  const startReelPlayback = () => {
    if (activeReelEvents.length === 0) return;
    setReelPlaying(true);
    playClipAt(0);
  };

  useEffect(() => {
    return () => {
      if (reelTimerRef.current) window.clearTimeout(reelTimerRef.current);
      exportCancelRef.current = true;
      trackCancelRef.current = true;
    };
  }, []);

  const handleExportTimestamps = () => {
    const payload = activeReelEvents.map((ev, i) => ({
      order: i + 1,
      startSec: Math.max(0, ev.timestamp - preRollSec),
      endSec: ev.timestamp + postRollSec,
      eventTime: formatTime(ev.timestamp),
      action: ACTION_MAP[ev.actionKey]?.label[lang] ?? ev.actionKey,
      rating: ev.rating,
      goalZone: ev.goalZone ?? null,
      note: ev.note ?? '',
      hasDrawings: (ev.drawings?.length ?? 0) > 0,
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gk-highlight-timestamps-${Date.now()}.json`;
    a.click();
  };

  const drawOverlayBanner = (
    ctx: CanvasRenderingContext2D,
    ev: MatchEvent,
    idx: number,
    total: number,
    w: number,
    h: number
  ) => {
    const label = ACTION_MAP[ev.actionKey]?.label[lang] ?? ev.actionKey;
    ctx.save();
    ctx.fillStyle = 'rgba(11, 17, 32, 0.82)';
    ctx.beginPath();
    ctx.roundRect(16, h - 68, Math.min(w - 32, 460), 52, 12);
    ctx.fill();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 12px Inter, Cairo, sans-serif';
    ctx.fillText(
      `GOOLKEPER ANALYSE DZ • ${UI.owner.nameAlt[lang]} • ${idx + 1}/${total} • ${formatTime(ev.timestamp)}`,
      30,
      h - 46
    );
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px Cairo, Inter, sans-serif';
    ctx.fillText(`${label}${ev.note ? ` — ${ev.note}` : ''}`, 30, h - 26);
    ctx.restore();
  };

  const handleExportWebm = async () => {
    if (activeReelEvents.length === 0 || isExporting) return;
    if (typeof MediaRecorder === 'undefined') {
      setToast('MediaRecorder is not supported in this browser.');
      return;
    }

    stopReel();
    exportCancelRef.current = false;
    setIsExporting(true);
    setExportProgress(0);

    const out = document.createElement('canvas');
    out.width = 960;
    out.height = 540;
    const ctx = out.getContext('2d');
    if (!ctx) {
      setIsExporting(false);
      return;
    }

    const stream = out.captureStream(25);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    });

    recorder.start();

    for (let i = 0; i < activeReelEvents.length; i++) {
      if (exportCancelRef.current) break;
      const ev = activeReelEvents[i];
      setExportProgress(Math.round(((i + 0.1) / activeReelEvents.length) * 100));

      const hasVideo = !!(videoUrl && videoRef.current && videoRef.current.readyState >= 2);
      const clipMs = hasVideo
        ? Math.min(8, Math.max(2, preRollSec + postRollSec)) * 1000
        : 2200;

      if (hasVideo && videoRef.current) {
        const v = videoRef.current;
        const start = Math.max(0, ev.timestamp - preRollSec);
        v.currentTime = start;
        await new Promise<void>((res) => {
          const onSeek = () => {
            v.removeEventListener('seeked', onSeek);
            res();
          };
          v.addEventListener('seeked', onSeek);
          window.setTimeout(res, 600);
        });
        v.play().catch(() => {});
      }

      const startWall = performance.now();
      while (performance.now() - startWall < clipMs && !exportCancelRef.current) {
        if (hasVideo && videoRef.current) {
          ctx.drawImage(videoRef.current, 0, 0, out.width, out.height);
        } else {
          drawPitchBackground(ctx, 'penalty_box', out.width, out.height);
        }
        const evalTime = hasVideo && videoRef.current ? videoRef.current.currentTime : 0;
        (ev.drawings ?? []).forEach((s) =>
          renderShape(ctx, getShapeAtTime(s, evalTime), out.width, out.height)
        );
        drawOverlayBanner(ctx, ev, i, activeReelEvents.length, out.width, out.height);

        const elapsed = performance.now() - startWall;
        const overall = (i + Math.min(1, elapsed / clipMs)) / activeReelEvents.length;
        setExportProgress(Math.round(overall * 100));
        await new Promise((r) => window.requestAnimationFrame(r));
      }

      if (hasVideo && videoRef.current) {
        videoRef.current.pause();
      }
    }

    recorder.stop();
    const blob = await donePromise;
    setIsExporting(false);
    setExportProgress(0);

    if (!exportCancelRef.current && blob.size > 0) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `goolkeper-analyse-dz-highlights-${Date.now()}.webm`;
      a.click();
      setToast(UI.highlights.exportDone[lang]);
      window.setTimeout(() => setToast(null), 2600);
    }
  };

  // Load saved drawings when switching selected event
  useEffect(() => {
    if (selectedEvent) {
      setShapes(selectedEvent.drawings ?? []);
      setHistory([]);
      setRedoStack([]);
      setConePoints([]);
      setSelectedShapeId(null);
      if (videoRef.current && videoUrl) {
        const target = Math.max(0, selectedEvent.timestamp + videoSyncOffsetSec - preRollSec);
        videoRef.current.currentTime = target;
        setVideoTime(target);
      }
    }
  }, [selectedEventId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup object URL
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  // Keep canvas size synced to container
  useEffect(() => {
    const syncSize = () => {
      const canvas = canvasRef.current;
      const box = containerRef.current;
      if (!canvas || !box) return;
      const rect = box.getBoundingClientRect();
      canvas.width = Math.max(320, Math.floor(rect.width));
      canvas.height = Math.max(180, Math.floor(rect.height));
      redraw();
    };
    syncSize();
    const obs = new ResizeObserver(syncSize);
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  });

  const redraw = (overrideTime?: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const evalTime =
      overrideTime !== undefined
        ? overrideTime
        : videoRef.current && videoUrl
          ? videoRef.current.currentTime
          : videoTime;

    ctx.clearRect(0, 0, w, h);

    // If no video loaded, draw crisp virtual goalkeeper pitch background
    if (!videoUrl) {
      drawPitchBackground(ctx, 'penalty_box', w, h);
    }

    const currentShapes = shapesRef.current;
    const currentSelected = selectedShapeIdRef.current;
    currentShapes.forEach((s) => {
      const evaluated = getShapeAtTime(s, evalTime);
      renderShape(ctx, evaluated, w, h);
      if (s.id === currentSelected) {
        drawSelectionRing(ctx, evaluated, w, h);
      }
    });
    if (activeShapeRef.current) renderShape(ctx, activeShapeRef.current, w, h);

    // Cone preview while placing 3 points
    const currentCone = conePointsRef.current;
    if (interactionMode === 'draw' && tool === 'cone' && currentCone.length > 0) {
      const previewPts = hoverPointRef.current ? [...currentCone, hoverPointRef.current] : currentCone;
      if (previewPts.length >= 2) {
        renderShape(
          ctx,
          { id: 'preview-cone', tool: 'cone', color, width: strokeWidth, points: previewPts },
          w,
          h
        );
      } else {
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(currentCone[0].x * w, currentCone[0].y * h, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  useEffect(() => {
    redraw();
  }, [shapes, activeShape, conePoints, hoverPoint, videoUrl, videoTime, color, strokeWidth, tool, selectedShapeId, interactionMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Smooth 60fps redraw loop while video plays so tracked drawings stick tightly
  useEffect(() => {
    if (!videoPlaying || !videoUrl) return;
    let rafId = 0;
    const tick = () => {
      if (videoRef.current) {
        redraw(videoRef.current.currentTime);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [videoPlaying, videoUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const commitShapes = (next: DrawShape[]) => {
    setHistory((h) => [...h, shapes]);
    setRedoStack([]);
    setShapes(next);
  };

  const getCurrentTime = () =>
    videoRef.current && videoUrl ? videoRef.current.currentTime : videoTime;

  const showToastMsg = (msg: string, ms = 2200) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), ms);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormPoint(e);
    const curTime = getCurrentTime();

    if (interactionMode === 'select') {
      const canvas = canvasRef.current;
      const w = canvas?.width ?? 960;
      const h = canvas?.height ?? 540;
      // Search top-most shape first
      let hit: DrawShape | null = null;
      for (let i = shapes.length - 1; i >= 0; i--) {
        const evalShape = getShapeAtTime(shapes[i], curTime);
        if (hitTestShape(evalShape, pt, w, h)) {
          hit = evalShape;
          break;
        }
      }
      if (hit) {
        setSelectedShapeId(hit.id);
        dragStateRef.current = {
          shapeId: hit.id,
          startPt: pt,
          origPoints: hit.points.map((p) => ({ x: p.x, y: p.y })),
          moved: false,
        };
      } else {
        setSelectedShapeId(null);
        dragStateRef.current = null;
      }
      return;
    }

    if (tool === 'cone') {
      const next = [...conePoints, pt];
      if (next.length === 3) {
        const newId = `sh-${Date.now()}`;
        const base: DrawShape = {
          id: newId,
          tool: 'cone',
          color,
          width: strokeWidth,
          points: next,
        };
        commitShapes([...shapes, videoUrl ? upsertKeyframe(base, curTime, next) : base]);
        setSelectedShapeId(newId);
        setConePoints([]);
      } else {
        setConePoints(next);
      }
      return;
    }

    if (tool === 'text') {
      const txt = window.prompt(UI.video.textPrompt[lang]);
      if (txt && txt.trim()) {
        const newId = `sh-${Date.now()}`;
        const base: DrawShape = {
          id: newId,
          tool: 'text',
          color,
          width: strokeWidth,
          points: [pt],
          text: txt.trim(),
        };
        commitShapes([...shapes, videoUrl ? upsertKeyframe(base, curTime, [pt]) : base]);
        setSelectedShapeId(newId);
      }
      return;
    }

    setActiveShape({
      id: `sh-${Date.now()}`,
      tool,
      color,
      width: strokeWidth,
      points: [pt, pt],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormPoint(e);

    if (interactionMode === 'select' && dragStateRef.current) {
      const ds = dragStateRef.current;
      const dx = pt.x - ds.startPt.x;
      const dy = pt.y - ds.startPt.y;
      if (Math.hypot(dx, dy) > 0.002) ds.moved = true;
      const curTime = getCurrentTime();
      const movedPts = translatePoints(ds.origPoints, dx, dy);
      setShapes((prev) =>
        prev.map((s) => {
          if (s.id !== ds.shapeId) return s;
          if (videoUrl) {
            return upsertKeyframe(s, curTime, movedPts);
          }
          return { ...s, points: movedPts };
        })
      );
      return;
    }

    if (tool === 'cone' && conePoints.length > 0) {
      setHoverPoint(pt);
    }
    if (!activeShape) return;

    if (activeShape.tool === 'pen') {
      setActiveShape({
        ...activeShape,
        points: [...activeShape.points, pt],
      });
    } else {
      setActiveShape({
        ...activeShape,
        points: [activeShape.points[0], pt],
      });
    }
  };

  const handlePointerUp = () => {
    if (interactionMode === 'select' && dragStateRef.current) {
      const ds = dragStateRef.current;
      dragStateRef.current = null;
      if (ds.moved && videoUrl) {
        showToastMsg(`${UI.video.trackSavedHint[lang]} ${formatTime(getCurrentTime())}`, 1500);
      }
      return;
    }
    if (!activeShape) return;
    const curTime = getCurrentTime();
    const finalized = videoUrl
      ? upsertKeyframe(activeShape, curTime, activeShape.points)
      : activeShape;
    commitShapes([...shapes, finalized]);
    setSelectedShapeId(finalized.id);
    setActiveShape(null);
  };

  const handleUndo = () => {
    if (conePoints.length > 0) {
      setConePoints([]);
      return;
    }
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRedoStack((r) => [...r, shapes]);
    setShapes(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setHistory((h) => [...h, shapes]);
    setShapes(next);
  };

  const handleClear = () => {
    if (shapes.length === 0 && conePoints.length === 0) return;
    setConePoints([]);
    setSelectedShapeId(null);
    commitShapes([]);
  };

  const selectedShape = shapes.find((s) => s.id === selectedShapeId) ?? null;

  const handleAddKeyframe = () => {
    if (!selectedShape) return;
    const t = getCurrentTime();
    const evalShape = getShapeAtTime(selectedShape, t);
    commitShapes(
      shapes.map((s) => (s.id === selectedShape.id ? upsertKeyframe(s, t, evalShape.points) : s))
    );
    showToastMsg(`${UI.video.trackSavedHint[lang]} ${formatTime(t)}`, 1600);
  };

  const handleRemoveKeyframe = () => {
    if (!selectedShape) return;
    const t = getCurrentTime();
    commitShapes(
      shapes.map((s) => (s.id === selectedShape.id ? removeKeyframeNear(s, t) : s))
    );
  };

  const handleClearTrack = () => {
    if (!selectedShape) return;
    const evalPts = getShapeAtTime(selectedShape, getCurrentTime()).points;
    commitShapes(
      shapes.map((s) =>
        s.id === selectedShape.id ? { ...s, points: evalPts, keyframes: undefined } : s
      )
    );
  };

  const handleDeleteSelectedShape = () => {
    if (!selectedShape) return;
    commitShapes(shapes.filter((s) => s.id !== selectedShape.id));
    setSelectedShapeId(null);
  };

  const handleStopTrack = () => {
    trackCancelRef.current = true;
    setIsTracking(false);
    setTrackProgress(0);
  };

  const handleAutoTrack = async () => {
    if (!selectedShape || isTracking) return;
    const v = videoRef.current;
    if (!videoUrl || !v || v.readyState < 2) {
      showToastMsg(UI.video.needVideoTrack[lang], 2600);
      return;
    }

    v.pause();
    setVideoPlaying(false);
    trackCancelRef.current = false;
    setIsTracking(true);
    setTrackProgress(0);

    const startTime = v.currentTime;
    const endTime = Math.min(videoDuration || startTime + trackDurationSec, startTime + trackDurationSec);
    const stepSec = 0.08; // ~12.5 fps keyframes — super smooth with linear interpolation!

    // Low-res offscreen canvas for fast template matching
    const tw = 320;
    const th = 180;
    const off = document.createElement('canvas');
    off.width = tw;
    off.height = th;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) {
      setIsTracking(false);
      return;
    }

    const waitForSeek = (target: number) =>
      new Promise<void>((resolve) => {
        const onSeek = () => {
          v.removeEventListener('seeked', onSeek);
          resolve();
        };
        v.addEventListener('seeked', onSeek);
        v.currentTime = target;
        window.setTimeout(() => {
          v.removeEventListener('seeked', onSeek);
          resolve();
        }, 350);
      });

    // Seed initial template from current frame
    const initialEval = getShapeAtTime(selectedShape, startTime);
    let curPoints = initialEval.points.map((p) => ({ x: p.x, y: p.y }));
    let curAnchor = getShapeAnchor(curPoints);
    let updatedShape = upsertKeyframe(selectedShape, startTime, curPoints);

    octx.drawImage(v, 0, 0, tw, th);
    let curFrame = octx.getImageData(0, 0, tw, th);
    let template = extractPatch(curFrame, curAnchor.x, curAnchor.y, 21);

    const totalSteps = Math.max(1, Math.ceil((endTime - startTime) / stepSec));
    let step = 0;

    for (let t = startTime + stepSec; t <= endTime + 0.001; t += stepSec) {
      if (trackCancelRef.current) break;
      const targetT = Math.min(endTime, t);
      await waitForSeek(targetT);
      if (trackCancelRef.current) break;

      octx.drawImage(v, 0, 0, tw, th);
      curFrame = octx.getImageData(0, 0, tw, th);

      const match = matchPatch(curFrame, template, curAnchor.x, curAnchor.y, 24);
      const dx = match.x - curAnchor.x;
      const dy = match.y - curAnchor.y;

      // Only accept reasonable shifts when confidence isn't terrible
      if (match.confidence > 0.25) {
        curPoints = translatePoints(curPoints, dx, dy);
        curAnchor = getShapeAnchor(curPoints);
        updatedShape = upsertKeyframe(updatedShape, targetT, curPoints);

        // Gently adapt template to player rotation/lighting when match is strong
        if (match.confidence > 0.6) {
          const freshPatch = extractPatch(curFrame, curAnchor.x, curAnchor.y, 21);
          template = blendPatch(template, freshPatch, 0.14);
        }
      }

      // Live visual update
      const snapshot = updatedShape;
      setShapes((prev) => prev.map((s) => (s.id === snapshot.id ? snapshot : s)));
      setVideoTime(targetT);
      redraw(targetT);

      step += 1;
      setTrackProgress(Math.min(100, Math.round((step / totalSteps) * 100)));
    }

    setIsTracking(false);
    setTrackProgress(0);
    if (!trackCancelRef.current) {
      showToastMsg(UI.video.trackDoneToast[lang], 2200);
    }
  };

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setVideoPlaying(false);
    setVideoTime(0);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || !videoUrl) return;
    if (v.paused) {
      v.play();
      setVideoPlaying(true);
    } else {
      v.pause();
      setVideoPlaying(false);
    }
  };

  const seekBy = (delta: number) => {
    const v = videoRef.current;
    if (!v || !videoUrl) return;
    const next = Math.max(0, Math.min(videoDuration || 99999, v.currentTime + delta));
    v.currentTime = next;
    setVideoTime(next);
  };

  const changeSpeed = (s: number) => {
    setSpeed(s);
    if (videoRef.current) videoRef.current.playbackRate = s;
  };

  const handleSaveToEvent = () => {
    if (selectedEvent) {
      onSaveDrawingsToEvent(selectedEvent.id, shapes);
      setToast(UI.video.savedToast[lang]);
      window.setTimeout(() => setToast(null), 2000);
    } else {
      onQuickTagAtTime(Math.floor(videoTime), shapes);
      setToast(UI.live.taggedToast[lang]);
      window.setTimeout(() => setToast(null), 2000);
    }
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    if (videoUrl && videoRef.current && videoRef.current.readyState >= 2) {
      ctx.drawImage(videoRef.current, 0, 0, out.width, out.height);
    } else {
      drawPitchBackground(ctx, 'penalty_box', out.width, out.height);
    }
    const evalTime = videoUrl && videoRef.current ? videoRef.current.currentTime : videoTime;
    shapes.forEach((s) => renderShape(ctx, getShapeAtTime(s, evalTime), out.width, out.height));

    // Subtle brand & owner watermark
    ctx.font = 'bold 13px Inter, Cairo, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(
      `Goolkeper Analyse DZ • ${UI.owner.name[lang]} • ${formatTime(videoTime)}`,
      14,
      out.height - 14
    );

    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `gk-analyse-dz-${Date.now()}.png`;
    a.click();
  };

  // Video keyboard shortcuts (Space: play/pause, Left/Right: -/+2s)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!videoUrl) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-2);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(2);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleKickoffSync = () => {
    setVideoSyncOffsetSec(Math.round(videoTime));
    setToast(`${UI.sync.syncedToast[lang]} (+${Math.round(videoTime)}s)`);
    window.setTimeout(() => setToast(null), 2200);
  };

  const tools: { id: DrawTool; label: string; icon: typeof Pencil }[] = [
    { id: 'cone', label: UI.video.tools.cone[lang], icon: Triangle },
    { id: 'arrow', label: UI.video.tools.arrow[lang], icon: ArrowRight },
    { id: 'dashed', label: UI.video.tools.dashed[lang], icon: Minus },
    { id: 'circle', label: UI.video.tools.circle[lang], icon: Circle },
    { id: 'pen', label: UI.video.tools.pen[lang], icon: Pencil },
    { id: 'text', label: UI.video.tools.text[lang], icon: Type },
  ];

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-500/50 bg-slate-900/95 px-4 py-2 text-xs font-bold text-emerald-300 shadow-xl md:bottom-6">
          {toast}
        </div>
      )}

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleVideoFile}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
          >
            <Upload className="h-4 w-4" />
            {UI.video.uploadVideo[lang]}
          </button>
          {videoUrl && (
            <>
              <button
                onClick={handleKickoffSync}
                className="cursor-pointer rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
              >
                {UI.sync.kickoffSync[lang]} ({videoSyncOffsetSec}s)
              </button>
              <button
                onClick={() => {
                  URL.revokeObjectURL(videoUrl);
                  setVideoUrl(null);
                }}
                className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                {UI.video.switchVirtual[lang]}
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setShowClipper((v) => !v);
              setShowReel(false);
            }}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              showClipper
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
            }`}
          >
            <Scissors className="h-4 w-4" />
            {UI.clipper.openBtn[lang]}
          </button>
          <button
            onClick={() => {
              setShowReel((v) => !v);
              setShowClipper(false);
            }}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              showReel
                ? 'border-violet-400 bg-violet-500 text-white'
                : 'border-violet-500/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
            }`}
          >
            <Film className="h-4 w-4" />
            {UI.highlights.openBtn[lang]} ({activeReelEvents.length})
          </button>
          <button
            onClick={handleSaveToEvent}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
          >
            <Save className="h-4 w-4" />
            {selectedEvent ? UI.video.saveToEvent[lang] : UI.video.tagNow[lang]}
          </button>
          <button
            onClick={handleExportPng}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
          >
            <Download className="h-4 w-4" />
            {UI.video.exportPng[lang]}
          </button>
        </div>
      </div>

      {/* Match Video Clipper Panel */}
      {showClipper && (
        <VideoClipperPanel
          lang={lang}
          videoRef={videoRef}
          videoUrl={videoUrl}
          videoTime={videoTime}
          videoDuration={videoDuration}
          events={events}
          preRollSec={preRollSec}
          postRollSec={postRollSec}
          videoSyncOffsetSec={videoSyncOffsetSec}
          onToast={showToastMsg}
          onVideoTimeSync={setVideoTime}
        />
      )}

      {/* Highlight Reel Builder Panel */}
      {showReel && (
        <div className="rounded-2xl border border-violet-500/35 bg-slate-900/90 p-4 shadow-xl">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListVideo className="h-5 w-5 text-violet-400" />
              <h3 className="text-sm font-bold text-white">
                {UI.highlights.title[lang]}
              </h3>
              <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[11px] font-bold text-violet-300">
                {activeReelEvents.length} {UI.highlights.selectedCount[lang]}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1 text-[11px] text-slate-300">
                <span>{UI.video.preRoll[lang]}</span>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={preRollSec}
                  onChange={(e) => setPreRollSec(Number(e.target.value) || 0)}
                  className="w-11 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-center text-xs"
                />
              </label>
              <label className="flex items-center gap-1 text-[11px] text-slate-300">
                <span>{UI.highlights.postRoll[lang]}</span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={postRollSec}
                  onChange={(e) => setPostRollSec(Number(e.target.value) || 1)}
                  className="w-11 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-center text-xs"
                />
              </label>

              {reelPlaying ? (
                <button
                  onClick={stopReel}
                  className="flex cursor-pointer items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                >
                  <Pause className="h-3.5 w-3.5" />
                  {UI.highlights.stopReel[lang]}
                </button>
              ) : (
                <button
                  onClick={startReelPlayback}
                  disabled={activeReelEvents.length === 0}
                  className="flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-40"
                >
                  <Play className="h-3.5 w-3.5" />
                  {UI.highlights.playReel[lang]}
                </button>
              )}

              <button
                onClick={handleExportWebm}
                disabled={activeReelEvents.length === 0 || isExporting}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-violet-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-400 disabled:opacity-40"
              >
                <Film className="h-3.5 w-3.5" />
                {isExporting
                  ? `${UI.highlights.recording[lang]} ${exportProgress}%`
                  : UI.highlights.exportWebm[lang]}
              </button>

              <button
                onClick={handleExportTimestamps}
                disabled={activeReelEvents.length === 0}
                className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              >
                {UI.highlights.exportPlaylistJson[lang]}
              </button>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {(
              [
                ['all', UI.highlights.filterAll[lang]],
                ['saves', UI.highlights.filterSaves[lang]],
                ['goals', UI.highlights.filterGoals[lang]],
                ['drawings', UI.highlights.filterDrawings[lang]],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  setReelFilter(id);
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  reelFilter === id
                    ? 'bg-violet-500/30 text-violet-200 ring-1 ring-violet-400/50'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {reelCandidates.map((ev) => {
              const checked = reelSelectedIds.includes(ev.id);
              const def = ACTION_MAP[ev.actionKey];
              return (
                <button
                  key={ev.id}
                  onClick={() => toggleReelId(ev.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-start text-xs transition ${
                    checked
                      ? 'border-violet-400/70 bg-violet-500/15 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-violet-400" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-slate-600" />
                  )}
                  <span className="font-mono text-[11px] font-bold text-emerald-400">
                    {formatTime(ev.timestamp)}
                  </span>
                  <span className="truncate font-semibold">
                    {def ? def.label[lang] : ev.actionKey}
                  </span>
                </button>
              );
            })}
          </div>
          {reelPlaying && activeReelEvents[reelIndex] && (
            <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300">
              {UI.highlights.nowPlaying[lang]} ({reelIndex + 1}/{activeReelEvents.length}):{' '}
              {ACTION_MAP[activeReelEvents[reelIndex].actionKey]?.label[lang] ??
                activeReelEvents[reelIndex].actionKey}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Video + Telestration Canvas */}
        <div className="space-y-3 xl:col-span-8">
          {/* Drawing Tool Palette */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="flex flex-wrap items-center gap-1">
              <button
                onClick={() => {
                  setInteractionMode('select');
                  setConePoints([]);
                }}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold transition ${
                  interactionMode === 'select'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800/80 text-sky-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Move className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{UI.video.moveTool[lang]}</span>
              </button>
              <span className="mx-0.5 h-5 w-px bg-slate-700" />
              {tools.map((t) => {
                const Icon = t.icon;
                const active = interactionMode === 'draw' && tool === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setInteractionMode('draw');
                      setTool(t.id);
                      setConePoints([]);
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-bold transition ${
                      active
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {/* Colors */}
              <div className="flex items-center gap-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`h-5 w-5 cursor-pointer rounded-full border transition ${
                      color === c ? 'scale-125 border-white ring-2 ring-emerald-400/50' : 'border-slate-600'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <select
                value={strokeWidth}
                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                className="rounded-lg border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-200"
              >
                <option value={2}>2px</option>
                <option value={3}>3px</option>
                <option value={5}>5px</option>
                <option value={7}>7px</option>
              </select>
              <button
                onClick={handleUndo}
                title={UI.video.undo[lang]}
                className="cursor-pointer rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                onClick={handleRedo}
                title={UI.video.redo[lang]}
                className="cursor-pointer rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
              >
                <Redo2 className="h-4 w-4" />
              </button>
              <button
                onClick={handleClear}
                title={UI.video.clear[lang]}
                className="cursor-pointer rounded-lg bg-slate-800 p-1.5 text-rose-400 hover:bg-rose-500/20"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {interactionMode === 'draw' && tool === 'cone' && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-200">
              {UI.video.coneHint[lang]} ({conePoints.length}/3)
            </div>
          )}

          {/* Player / GK Motion Tracking Bar */}
          {(videoUrl || selectedShape) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-500/30 bg-sky-950/30 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                  <Crosshair className="h-3.5 w-3.5" />
                  {UI.video.trackTitle[lang]}
                </span>
                {selectedShape ? (
                  <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                    {selectedShape.keyframes?.length ?? 0} {UI.video.keyframesCount[lang]}
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    {UI.video.selectShapeHint[lang]}
                  </span>
                )}
              </div>

              {selectedShape && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {videoUrl && (
                    <>
                      <label className="flex items-center gap-1 text-[10px] text-slate-300">
                        <span>{UI.video.trackDuration[lang]}</span>
                        <input
                          type="number"
                          min={0.5}
                          max={10}
                          step={0.5}
                          value={trackDurationSec}
                          disabled={isTracking}
                          onChange={(e) =>
                            setTrackDurationSec(Math.max(0.5, Math.min(10, Number(e.target.value) || 3)))
                          }
                          className="w-12 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-center text-[11px] text-white"
                        />
                      </label>
                      {isTracking ? (
                        <button
                          onClick={handleStopTrack}
                          className="flex cursor-pointer items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950"
                        >
                          <Pause className="h-3 w-3" />
                          {UI.video.trackingProgress[lang]} {trackProgress}%
                        </button>
                      ) : (
                        <button
                          onClick={handleAutoTrack}
                          className="flex cursor-pointer items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-sky-400"
                        >
                          <Crosshair className="h-3 w-3" />
                          {UI.video.autoTrack[lang]}
                        </button>
                      )}
                      <button
                        onClick={handleAddKeyframe}
                        disabled={isTracking}
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                        {UI.video.addKeyframe[lang]}
                      </button>
                      {(selectedShape.keyframes?.length ?? 0) > 0 && (
                        <>
                          <button
                            onClick={handleRemoveKeyframe}
                            disabled={isTracking}
                            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 disabled:opacity-40"
                          >
                            {UI.video.removeKeyframe[lang]}
                          </button>
                          <button
                            onClick={handleClearTrack}
                            disabled={isTracking}
                            className="cursor-pointer rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-40"
                          >
                            {UI.video.clearTrack[lang]}
                          </button>
                        </>
                      )}
                    </>
                  )}
                  <button
                    onClick={handleDeleteSelectedShape}
                    disabled={isTracking}
                    title={UI.video.deleteShape[lang]}
                    className="cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/10 p-1 text-rose-400 hover:bg-rose-500/20 disabled:opacity-40"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Stage */}
          <div
            ref={containerRef}
            className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl"
          >
            {videoUrl && (
              <video
                ref={videoRef}
                src={videoUrl}
                onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setVideoDuration(e.currentTarget.duration)}
                onPlay={() => setVideoPlaying(true)}
                onPause={() => setVideoPlaying(false)}
                className="h-full w-full object-contain"
                playsInline
              />
            )}
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`touch-none-canvas absolute inset-0 h-full w-full ${
                interactionMode === 'select' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
              }`}
            />
            {!videoUrl && (
              <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-slate-950/70 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 backdrop-blur">
                {UI.video.noVideoHint[lang]}
              </div>
            )}
          </div>

          {/* Video Controls */}
          {videoUrl && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <button
                onClick={togglePlay}
                className="flex cursor-pointer items-center justify-center rounded-xl bg-emerald-500 p-2 text-slate-950 hover:bg-emerald-400"
              >
                {videoPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                onClick={() => seekBy(-5)}
                className="cursor-pointer rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                {UI.video.stepBack[lang]}
              </button>
              <button
                onClick={() => seekBy(5)}
                className="cursor-pointer rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                {UI.video.stepFwd[lang]}
              </button>

              <div className="relative flex min-w-[140px] flex-1 items-center">
                <input
                  type="range"
                  min={0}
                  max={videoDuration || 1}
                  step={0.05}
                  value={videoTime}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (videoRef.current) videoRef.current.currentTime = val;
                    setVideoTime(val);
                  }}
                  className="w-full accent-emerald-500"
                />
                {videoDuration > 0 &&
                  selectedShape?.keyframes?.map((kf, idx) => (
                    <span
                      key={idx}
                      style={{ left: `${Math.min(100, (kf.time / videoDuration) * 100)}%` }}
                      className="pointer-events-none absolute top-1/2 h-2.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400 shadow"
                    />
                  ))}
              </div>

              <span className="font-mono text-xs font-bold text-slate-200">
                {formatTime(videoTime)} / {formatTime(videoDuration)}
              </span>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">{UI.video.speed[lang]}</span>
                <select
                  value={speed}
                  onChange={(e) => changeSpeed(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                >
                  {SPEEDS.map((s) => (
                    <option key={s} value={s}>
                      {s}x
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Linked Events Sidebar */}
        <div className="flex max-h-[600px] flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-4 xl:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">
              {UI.video.linkedEvents[lang]}
            </h2>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <span>{UI.video.preRoll[lang]}</span>
              <input
                type="number"
                min={0}
                max={15}
                value={preRollSec}
                onChange={(e) => setPreRollSec(Number(e.target.value) || 0)}
                className="w-12 rounded-md border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-center text-xs text-white"
              />
            </label>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pe-1">
            {events.map((ev) => {
              const active = ev.id === selectedEventId;
              const def = ACTION_MAP[ev.actionKey];
              return (
                <button
                  key={ev.id}
                  onClick={() => setSelectedEventId(ev.id)}
                  className={`w-full cursor-pointer rounded-xl border p-3 text-start transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      {formatTime(ev.timestamp)}
                    </span>
                    <div className="flex items-center gap-1">
                      {ev.drawings && ev.drawings.length > 0 && (
                        <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold text-violet-300">
                          {UI.video.hasDrawing[lang]} ({ev.drawings.length})
                        </span>
                      )}
                      {ev.goalZone && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-300">
                          Z{ev.goalZone}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-100">
                    {def ? def.label[lang] : ev.actionKey}
                  </p>
                  {ev.note && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                      {ev.note}
                    </p>
                  )}
                </button>
              );
            })}
            <button
              onClick={() => onQuickTagAtTime(Math.floor(videoTime), shapes)}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-500/40 py-2.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/10"
            >
              <BookmarkPlus className="h-4 w-4" />
              {UI.video.tagNow[lang]} ({formatTime(videoTime)})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
