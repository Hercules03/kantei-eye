import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Dices,
  FileText,
  FlipHorizontal2,
  FileJson2,
  Glasses,
  Globe,
  Hand,
  ImagePlus,
  ListChecks,
  Menu,
  Mic,
  MicOff,
  QrCode,
  Radio,
  ScanFace,
  Smile,
  Sparkles,
  SwitchCamera,
  Users,
  Volume2,
  VolumeX,
  X,
  Eye,
} from 'lucide-react';
import { CaptureModal } from './components/CaptureModal';
import { FaceOverlay } from './components/FaceOverlay';
import { ImportModal } from './components/ImportModal';
import { QuizModal } from './components/QuizModal';
import { RosterModal } from './components/RosterModal';
import { fetchGitHubProfile } from './data/profileParser';
import {
  getOverallRank,
  getPresetProfiles,
  localizeProfile,
  rollRandomProfile,
} from './data/providers';
import { loadRoster, saveRoster, upsertRetainer } from './data/roster';
import type { AppraisalProfile } from './data/types';
import {
  getInitialLocale,
  LOCALE_STORAGE_KEY,
  UI_TEXT,
  type Locale,
} from './i18n/locale';
import { renderAppraisalCardPng } from './lib/exportCard';
import {
  applyExpressionBuff,
  detectFaceLandmarkerFrame,
  getFaceLandmarker,
  type ExpressionBuff,
} from './lib/expressionBuff';
import { renderSpatialTelemetry } from './lib/faceMeshHud';
import {
  detectFaces,
  detectFacesInImage,
  getFaceDetector,
  reconcileTrackedFaces,
  type TrackedFace,
} from './lib/faceTracker';
import { detectHandGesture, getHandLandmarker } from './lib/handGesture';
import { LiveOpticsTracker, type LiveOpticsSnapshot } from './lib/liveOptics';
import {
  loadOpticsHistory,
  recordOpticsSample,
  type DailyOpticsEntry,
} from './lib/opticsHistory';
import { scanQrBadgeFromVideo } from './lib/qrScanner';
import {
  clearGitHubDeepLink,
  clearSharedHash,
  readSharedGitHubUsername,
  readSharedProfileFromHash,
} from './lib/shareLink';
import { playCaptureSfx, playLockOnSfx, playRerollSfx } from './lib/soundFx';
import {
  isVoiceCoachSupported,
  startVoiceCoach,
  type VoiceCoachMetrics,
} from './lib/voiceCoach';
import { isVoiceSupported, startVoiceCommands, type VoiceAction } from './lib/voiceCommands';

type StageMode = 'idle' | 'demo' | 'camera' | 'photo';
type ActiveModal = 'none' | 'roster' | 'quiz' | 'import' | 'capture';
const SFX_STORAGE_KEY = 'kantei-eye-sfx';
const GLASS_STORAGE_KEY = 'kantei-eye-glass';

function getInitialGlass(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(GLASS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function getInitialSfx(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SFX_STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

function triggerRarityHaptic(profile: AppraisalProfile): void {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    const rank = getOverallRank(profile);
    if (rank === 'S') navigator.vibrate([24, 30, 42]);
    else if (rank === 'A') navigator.vibrate(18);
  } catch {
    // Ignore unsupported vibration errors.
  }
}

export function App() {
  const [locale, setLocale] = useState<Locale>(() => getInitialLocale());
  const text = UI_TEXT[locale];
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => getInitialSfx());
  const [glassMode, setGlassMode] = useState<boolean>(() => getInitialGlass());
  const [stageMode, setStageMode] = useState<StageMode>('idle');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrored, setMirrored] = useState(true);
  const [profile, setProfile] = useState<AppraisalProfile>(() => getPresetProfiles(getInitialLocale())[0]);
  const [scanKey, setScanKey] = useState<string>(() => getPresetProfiles(getInitialLocale())[0].id);
  const [roster, setRoster] = useState<AppraisalProfile[]>(() => loadRoster());
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [menuOpen, setMenuOpen] = useState(false);
  const [captureBlob, setCaptureBlob] = useState<Blob | null>(null);
  const [captureLoading, setCaptureLoading] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [scannedLinkedIn, setScannedLinkedIn] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [trackerStatus, setTrackerStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [bootStageIdx, setBootStageIdx] = useState<number>(-1);
  const [fpsReadout, setFpsReadout] = useState<number>(0);

  // Futuristic sensor toggles & real optical telemetry mode (zero fake random defaults on live camera)
  const [opticsMode, setOpticsMode] = useState(true);
  const [liveOptics, setLiveOptics] = useState<LiveOpticsSnapshot | null>(null);
  const [opticsHistory, setOpticsHistory] = useState<DailyOpticsEntry[]>(() => loadOpticsHistory());
  const [voiceCoachActive, setVoiceCoachActive] = useState(false);
  const [voiceCoach, setVoiceCoach] = useState<VoiceCoachMetrics | null>(null);
  const [meshEnabled, setMeshEnabled] = useState(true);
  const [exprEnabled, setExprEnabled] = useState(false);
  const [landmarkerStatus, setLandmarkerStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [activeBuff, setActiveBuff] = useState<ExpressionBuff | null>(null);
  const [qrScanEnabled, setQrScanEnabled] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [handEnabled, setHandEnabled] = useState(false);
  const [handStatus, setHandStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [handHint, setHandHint] = useState<string | null>(null);

  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [faces, setFaces] = useState<TrackedFace[]>([]);
  const [activeSlotId, setActiveSlotId] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const meshCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const entryFileRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackedFacesRef = useRef<TrackedFace[]>([]);
  const nextSlotIdRef = useRef<number>(1);
  const slotProfilesRef = useRef<Map<number, AppraisalProfile>>(new Map());
  const boundProfileRef = useRef<AppraisalProfile | null>(null);
  const hasBoundProfileRef = useRef<boolean>(false);
  const lastVideoTimeRef = useRef<number>(-1);
  const missedFramesRef = useRef<number>(0);
  const mirroredRef = useRef<boolean>(mirrored);
  const hudTopRef = useRef<number>(window.innerHeight - 208);
  const lastLandmarkerTimeRef = useRef<number>(0);
  const lastLandmarkerTsRef = useRef<number>(0);
  const lastFaceDetectRef = useRef<number>(0);
  const lastFaceTsRef = useRef<number>(0);
  const handEnabledRef = useRef<boolean>(handEnabled);
  const busySensorRef = useRef<number>(0);
  const lastOpticsEmitRef = useRef<number>(0);
  const lastHistorySaveRef = useRef<number>(0);
  const opticsTrackerRef = useRef<LiveOpticsTracker>(new LiveOpticsTracker());
  const lastHandTimeRef = useRef<number>(0);
  const lastHandTsRef = useRef<number>(0);
  handEnabledRef.current = handEnabled;
  const lastPinchRef = useRef<number>(0);
  const palmStartRef = useRef<number>(0);
  const latestFaceLmRef = useRef<Parameters<typeof renderSpatialTelemetry>[1]['faceLandmarks']>(null);
  const latestPoseRef = useRef<Parameters<typeof renderSpatialTelemetry>[1]['pose']>(null);
  const latestHandLmRef = useRef<Parameters<typeof renderSpatialTelemetry>[1]['handLandmarks']>(null);
  const latestPalmChargeRef = useRef<number>(0);
  const lastQrScanTimeRef = useRef<number>(0);
  const lastQrPayloadRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);
  const fpsCounterRef = useRef<{ frames: number; start: number }>({ frames: 0, start: 0 });
  const glassModeRef = useRef<boolean>(glassMode);
  mirroredRef.current = mirrored;
  glassModeRef.current = glassMode;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const handleHudTopChange = useCallback((topPx: number) => {
    hudTopRef.current = topPx;
  }, []);

  // Trigger brief 1.1s Optics Calibration sequence on entering Camera or Demo.
  useEffect(() => {
    if (stageMode !== 'camera' && stageMode !== 'demo') {
      setBootStageIdx(-1);
      return;
    }
    setBootStageIdx(0);
    const t1 = window.setTimeout(() => setBootStageIdx(1), 360);
    const t2 = window.setTimeout(() => setBootStageIdx(2), 740);
    const t3 = window.setTimeout(() => setBootStageIdx(-1), 1150);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [stageMode]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    trackedFacesRef.current = [];
    slotProfilesRef.current.clear();
    latestFaceLmRef.current = null;
    latestPoseRef.current = null;
    latestHandLmRef.current = null;
    latestPalmChargeRef.current = 0;
    setFaces([]);
    setActiveSlotId(null);
  }, []);

  const startCamera = useCallback(
    async (desiredFacing: 'user' | 'environment', fallbackToDemo = false): Promise<boolean> => {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        if (fallbackToDemo) setStageMode('demo');
        else {
          setCameraError(UI_TEXT[locale].errNoGetUserMedia);
          setStageMode('idle');
        }
        return false;
      }

      stopCamera();
      setPhotoUrl(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: desiredFacing,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        opticsTrackerRef.current.reset();
        setLiveOptics(null);
        // Keep bound profile attached to the first live tracked person!
        if (boundProfileRef.current) {
          slotProfilesRef.current.set(1, boundProfileRef.current);
          setOpticsMode(false);
        } else {
          setOpticsMode(!hasBoundProfileRef.current);
        }
        setStageMode('camera');
        setScanKey(`cam-${Date.now()}`);
        setMirrored(desiredFacing === 'user');
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        return true;
      } catch (err) {
        if (fallbackToDemo) {
          setStageMode('demo');
          return false;
        }
        const message = err instanceof Error ? err.message : '';
        if (message.toLowerCase().includes('denied') || message.toLowerCase().includes('permission')) {
          setCameraError(UI_TEXT[locale].errPermissionDenied);
        } else {
          setCameraError(UI_TEXT[locale].errNoCamera);
        }
        setStageMode('idle');
        return false;
      }
    },
    [locale, stopCamera],
  );

  // Open shared #card=... or #gh=username / ?gh=username automatically on boot and link to live camera!
  useEffect(() => {
    const initLocale = getInitialLocale();
    const shared = readSharedProfileFromHash(initLocale);
    if (shared) {
      boundProfileRef.current = shared;
      hasBoundProfileRef.current = true;
      setProfile(shared);
      setOpticsMode(false);
      setScanKey(`${shared.id}-shared`);
      clearSharedHash();
      showToast(UI_TEXT[initLocale].sharedToast);
      void startCamera('user', true);
      return;
    }

    const ghUser = readSharedGitHubUsername();
    if (ghUser) {
      clearGitHubDeepLink();
      showToast(UI_TEXT[initLocale].ghDeepLinkLoading(ghUser));
      void fetchGitHubProfile(ghUser, initLocale).then((res) => {
        if (res.profile) {
          boundProfileRef.current = res.profile;
          hasBoundProfileRef.current = true;
          setProfile(res.profile);
          setOpticsMode(false);
          setScanKey(`${res.profile.id}-ghlink`);
          showToast(UI_TEXT[initLocale].ghDeepLinkLoaded(ghUser));
          void startCamera('user', true);
        } else if (res.error) {
          showToast(res.error);
        }
      });
    }
  }, [showToast, startCamera]);

  useEffect(() => {
    document.documentElement.lang = text.htmlLang;
    document.title = text.docTitle;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage access errors.
    }
  }, [locale, text.docTitle, text.htmlLang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SFX_STORAGE_KEY, sfxEnabled ? '1' : '0');
    } catch {
      // Ignore storage access errors.
    }
  }, [sfxEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(GLASS_STORAGE_KEY, glassMode ? '1' : '0');
    } catch {
      // Ignore storage access errors.
    }
  }, [glassMode]);

  useEffect(() => {
    saveRoster(roster);
  }, [roster]);

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  const handleToggleLocale = () => {
    const nextLocale: Locale = locale === 'zh' ? 'ja' : 'zh';
    setLocale(nextLocale);
    setCameraError(null);
    slotProfilesRef.current.forEach((p, slotId) => {
      slotProfilesRef.current.set(slotId, localizeProfile(p, nextLocale));
    });
    setProfile((current) => localizeProfile(current, nextLocale));
  };

  useEffect(() => {
    const updateSize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', updateSize);
    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
    };
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    if (stageMode === 'camera' && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        void videoRef.current.play();
      }
    }
  }, [stageMode]);

  // Live multi-face tracking loop (VIDEO mode + rAF) + FPS telemetry
  useEffect(() => {
    if (stageMode !== 'camera') {
      setTrackerStatus('idle');
      setFpsReadout(0);
      return;
    }

    let cancelled = false;
    let rafId = 0;
    lastVideoTimeRef.current = -1;
    missedFramesRef.current = 0;
    fpsCounterRef.current = { frames: 0, start: performance.now() };
    setTrackerStatus('loading');

    getFaceDetector()
      .then((detector) => {
        if (cancelled) return;
        setTrackerStatus('ready');

        const loop = (now: number) => {
          if (cancelled) return;
          const video = videoRef.current;
          fpsCounterRef.current.frames += 1;
          if (now - fpsCounterRef.current.start >= 1000) {
            setFpsReadout(fpsCounterRef.current.frames);
            fpsCounterRef.current = { frames: 0, start: now };
          }

          const minFaceInterval = handEnabledRef.current ? 85 : 32;
          if (
            video &&
            video.readyState >= 2 &&
            video.currentTime !== lastVideoTimeRef.current &&
            now - lastFaceDetectRef.current >= minFaceInterval
          ) {
            lastVideoTimeRef.current = video.currentTime;
            lastFaceDetectRef.current = now;
            const ts = Math.max(lastFaceTsRef.current + 1, Math.round(performance.now()));
            lastFaceTsRef.current = ts;
            try {
              const rawFaces = detectFaces(
                detector,
                video,
                ts,
                window.innerWidth,
                window.innerHeight,
                mirroredRef.current,
              );
              if (rawFaces.length > 0) {
                const hadFaces = trackedFacesRef.current.length > 0;
                missedFramesRef.current = 0;
                const nextFaces = reconcileTrackedFaces(
                  trackedFacesRef.current,
                  rawFaces,
                  nextSlotIdRef,
                  0.25,
                );
                trackedFacesRef.current = nextFaces;
                setFaces(nextFaces);
                if (!hadFaces) {
                  setScanKey(`lock-${Math.round(now)}`);
                }
                setActiveSlotId((currentSlot) => {
                  if (currentSlot !== null && nextFaces.some((f) => f.slotId === currentSlot)) {
                    return currentSlot;
                  }
                  const primary = nextFaces.reduce((best, f) =>
                    f.width * f.height > best.width * best.height ? f : best,
                  );
                  return primary.slotId;
                });
              } else {
                missedFramesRef.current += 1;
                if (missedFramesRef.current > 18) {
                  trackedFacesRef.current = [];
                  setFaces([]);
                }
              }
            } catch {
              // Skip transient frame errors cleanly.
            }
          }
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      })
      .catch(() => {
        if (!cancelled) setTrackerStatus('error');
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode]);

  // Shared 3D Face Wireframe + Head Pose + Live Optics + Expression Buff loop (single FaceLandmarker pass!)
  useEffect(() => {
    const needLandmarker = stageMode === 'camera' && (meshEnabled || exprEnabled || opticsMode);
    if (!needLandmarker) {
      setLandmarkerStatus('idle');
      setActiveBuff(null);
      setLiveOptics(null);
      latestFaceLmRef.current = null;
      latestPoseRef.current = null;
      return;
    }

    let cancelled = false;
    let rafId = 0;
    lastLandmarkerTimeRef.current = 0;
    setLandmarkerStatus('loading');

    getFaceLandmarker()
      .then((landmarker) => {
        if (cancelled) return;
        setLandmarkerStatus('ready');

        const loop = (now: number) => {
          if (cancelled) return;
          const video = videoRef.current;
          const minInterval = handEnabledRef.current
            ? meshEnabled ? 96 : 160
            : meshEnabled ? 62 : 130;
          if (
            video &&
            video.readyState >= 2 &&
            now - lastLandmarkerTimeRef.current >= minInterval &&
            now - busySensorRef.current >= 16
          ) {
            lastLandmarkerTimeRef.current = now;
            busySensorRef.current = now;
            const ts = Math.max(lastLandmarkerTsRef.current + 1, Math.round(performance.now()));
            lastLandmarkerTsRef.current = ts;
            try {
              const frame = detectFaceLandmarkerFrame(landmarker, video, ts, mirroredRef.current);
              if (frame) {
                latestFaceLmRef.current = meshEnabled ? frame.landmarks : null;
                latestPoseRef.current = meshEnabled ? frame.pose : null;
                if (exprEnabled) {
                  setActiveBuff((prev) => (prev?.key === frame.buff?.key ? prev : frame.buff));
                }
                if (opticsMode && frame.pose) {
                  const snap = opticsTrackerRef.current.update(
                    video,
                    frame.landmarks,
                    frame.pose,
                    frame.blendshapes,
                    now,
                  );
                  if (now - lastOpticsEmitRef.current >= 160) {
                    lastOpticsEmitRef.current = now;
                    setLiveOptics(snap);
                    if (snap.warmed && now - lastHistorySaveRef.current >= 5000) {
                      lastHistorySaveRef.current = now;
                      setOpticsHistory((prev) => recordOpticsSample(prev, snap));
                    }
                  }
                }
              } else {
                latestFaceLmRef.current = null;
                latestPoseRef.current = null;
                if (exprEnabled) setActiveBuff(null);
                if (opticsMode && now - lastOpticsEmitRef.current >= 500) {
                  lastOpticsEmitRef.current = now;
                  setLiveOptics(null);
                }
              }
            } catch {
              // Skip transient frame errors.
            }
          }
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      })
      .catch(() => {
        if (!cancelled) {
          setLandmarkerStatus('error');
          setActiveBuff(null);
        }
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode, meshEnabled, exprEnabled, opticsMode]);

  // Paint unified high-DPI canvas for 3D Face Wireframe & Hand Skeleton
  useEffect(() => {
    const canvas = meshCanvasRef.current;
    if (!canvas) return;
    if (stageMode !== 'camera' || (!meshEnabled && !handEnabled)) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let cancelled = false;
    let rafId = 0;

    const draw = () => {
      if (cancelled) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext('2d');
      const video = videoRef.current;
      if (ctx && video && video.readyState >= 2) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const isWide = w >= 740 && w > h * 0.9;
        renderSpatialTelemetry(ctx, {
          faceLandmarks: meshEnabled ? latestFaceLmRef.current : null,
          pose: meshEnabled ? latestPoseRef.current : null,
          handLandmarks: handEnabled ? latestHandLmRef.current : null,
          palmCharge: latestPalmChargeRef.current,
          videoWidth: video.videoWidth,
          videoHeight: video.videoHeight,
          viewportWidth: w,
          viewportHeight: h,
          mirrored: mirroredRef.current,
          clipBottomPx: !isWide ? Math.max(0, h - hudTopRef.current) : 0,
          waveguide: glassModeRef.current,
        });
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode, meshEnabled, handEnabled]);

  // Demo mode with 2 holographic silhouettes
  useEffect(() => {
    if (stageMode !== 'demo') return;

    slotProfilesRef.current.clear();
    const presets = getPresetProfiles(locale);
    slotProfilesRef.current.set(
      1,
      profile.source === 'json' || profile.source === 'text' || profile.source === 'github' || profile.source === 'jd'
        ? profile
        : presets[0],
    );
    slotProfilesRef.current.set(2, presets[1]);
    setActiveSlotId(1);

    let rafId = 0;
    const start = performance.now();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isWide = w >= 740 && w > h * 0.9;
      const boxSize = isWide
        ? Math.min(230, Math.round(h * 0.3), Math.round(w * 0.22))
        : Math.min(156, Math.round(w * 0.38), Math.max(122, Math.round(h * 0.22)));
      const swayX = reducedMotion ? 0 : Math.sin(t * 0.72) * (isWide ? 16 : 8);
      const swayY = reducedMotion ? 0 : Math.cos(t * 0.54) * (isWide ? 10 : 5);

      const demoFaces: TrackedFace[] = isWide
        ? [
            { slotId: 1, x: w * 0.25 - boxSize / 2 + swayX, y: h * 0.44 - boxSize / 2 + swayY, width: boxSize, height: boxSize * 1.12, confidence: 0.98 },
            { slotId: 2, x: w * 0.8 - boxSize * 0.42 - swayX * 0.7, y: h * 0.47 - boxSize * 0.44 - swayY * 0.7, width: boxSize * 0.84, height: boxSize * 0.94, confidence: 0.93 },
          ]
        : [
            { slotId: 1, x: w * 0.29 - boxSize / 2 + swayX, y: Math.max(82, Math.round((h - 310 - boxSize * 1.12) * 0.52)) + swayY, width: boxSize, height: boxSize * 1.12, confidence: 0.98 },
            { slotId: 2, x: w * 0.73 - (boxSize * 0.86) / 2 - swayX * 0.8, y: Math.max(96, Math.round((h - 310 - boxSize) * 0.56)) - swayY * 0.8, width: boxSize * 0.86, height: boxSize * 0.96, confidence: 0.93 },
          ];

      setFaces(demoFaces);
      if (!reducedMotion) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode]);

  const handlePickPhoto = useCallback(
    (file: File) => {
      stopCamera();
      setCameraError(null);
      const nextUrl = URL.createObjectURL(file);
      setPhotoUrl(nextUrl);
      setPhotoLoading(true);
      setStageMode('photo');
    },
    [stopCamera],
  );

  const handlePhotoLoaded = useCallback(async () => {
    const img = photoRef.current;
    if (!img) return;
    setPhotoLoading(true);
    try {
      const detected = await detectFacesInImage(img, window.innerWidth, window.innerHeight);
      setFaces(detected);
      if (detected.length > 0) {
        const presets = getPresetProfiles(locale);
        detected.forEach((f, idx) => {
          slotProfilesRef.current.set(
            f.slotId,
            idx < presets.length ? presets[idx] : rollRandomProfile(locale),
          );
        });
        setActiveSlotId(detected[0].slotId);
        const first = slotProfilesRef.current.get(detected[0].slotId)!;
        setProfile(first);
        setScanKey(`${first.id}-photo-${Date.now()}`);
        playLockOnSfx(sfxEnabled);
      } else {
        showToast(UI_TEXT[locale].photoNoFaces);
      }
    } catch {
      showToast(UI_TEXT[locale].photoNoFaces);
    } finally {
      setPhotoLoading(false);
    }
  }, [locale, sfxEnabled, showToast]);

  const applyProfile = (next: AppraisalProfile, sfxType: 'lock' | 'reroll' | 'none' = 'lock') => {
    const slotKey = activeSlotId ?? 1;
    slotProfilesRef.current.set(slotKey, next);
    setProfile(next);
    setScanKey(`${next.id}-${Date.now()}`);
    if (next.source !== 'random') {
      boundProfileRef.current = next;
      hasBoundProfileRef.current = true;
      setOpticsMode(false);
    }
    if (sfxType === 'reroll') playRerollSfx(sfxEnabled);
    if (sfxType === 'lock') playLockOnSfx(sfxEnabled);
    triggerRarityHaptic(next);
  };

  const handleSelectFace = (slotId: number) => {
    setActiveSlotId(slotId);
    let slotProfile = slotProfilesRef.current.get(slotId);
    if (!slotProfile) {
      const presets = getPresetProfiles(locale);
      slotProfile = slotId <= presets.length ? presets[slotId - 1] : rollRandomProfile(locale);
      slotProfilesRef.current.set(slotId, slotProfile);
    }
    setProfile(slotProfile);
    setScanKey(`${slotProfile.id}-slot${slotId}-${Date.now()}`);
    playLockOnSfx(sfxEnabled);
    triggerRarityHaptic(slotProfile);
  };

  const handleCycleTarget = () => {
    if (faces.length > 1) {
      const curIdx = faces.findIndex((f) => f.slotId === activeSlotId);
      const next = faces[(curIdx + 1) % faces.length];
      handleSelectFace(next.slotId);
    } else if (stageMode === 'camera') {
      // Preserve real bound profiles instead of overwriting with a random roll!
      setOpticsMode((m) => !m);
      playLockOnSfx(sfxEnabled);
    } else {
      handleReroll();
    }
  };

  const handleSaveRetainer = () => {
    setRoster((prev) => upsertRetainer(prev, profile));
    playLockOnSfx(sfxEnabled);
    showToast(text.savedToast);
  };

  const handleDeleteRetainer = (id: string) => {
    setRoster((prev) => prev.filter((item) => item.id !== id));
  };

  const handleBatchImportRoster = (profiles: AppraisalProfile[]) => {
    setRoster((prev) => {
      let next = prev;
      for (const p of profiles) next = upsertRetainer(next, p);
      return next;
    });
    playLockOnSfx(sfxEnabled);
    showToast(text.csvImportedToast(profiles.length));
  };

  const handleSaveSpecificRetainer = (target: AppraisalProfile) => {
    setRoster((prev) => upsertRetainer(prev, target));
    playLockOnSfx(sfxEnabled);
    showToast(text.savedToast);
  };

  const isCurrentSaved = roster.some((item) => item.id === profile.id || item.name === profile.name);

  const handleReroll = () => {
    applyProfile(rollRandomProfile(locale), 'reroll');
  };

  const handleFlipCamera = () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    if (stageMode === 'camera') void startCamera(nextFacing);
  };

  const handleEnterDemo = () => {
    stopCamera();
    setPhotoUrl(null);
    setCameraError(null);
    setScanKey(`demo-${Date.now()}`);
    setStageMode('demo');
  };

  const displayProfile =
    stageMode === 'camera' && exprEnabled && activeBuff
      ? applyExpressionBuff(profile, activeBuff, locale)
      : profile;

  const handleCaptureCard = async () => {
    playCaptureSfx(sfxEnabled);
    setCaptureBlob(null);
    setCaptureError(null);
    setCaptureLoading(true);
    setActiveModal('capture');
    const activeFace =
      faces.find((f) => f.slotId === activeSlotId) ?? (faces.length > 0 ? faces[0] : null);
    try {
      const blob = await renderAppraisalCardPng({
        profile: displayProfile,
        locale,
        video: stageMode === 'camera' ? videoRef.current : null,
        photo: stageMode === 'photo' ? photoRef.current : null,
        mirrored: mirroredRef.current,
        faceBox: activeFace,
        viewport,
        liveOptics: stageMode === 'camera' && opticsMode ? liveOptics : null,
      });
      setCaptureBlob(blob);
    } catch {
      setCaptureError(UI_TEXT[locale].captureError);
    } finally {
      setCaptureLoading(false);
    }
  };

  // Ref for voice/hand actions so listeners never re-subscribe unnecessarily.
  const actionsRef = useRef({
    scan: handleReroll,
    capture: () => void handleCaptureCard(),
    next: handleCycleTarget,
    mesh: () => setMeshEnabled((m) => !m),
    index: () => setActiveModal('roster'),
    load_github: (user?: string) => {
      if (!user) return;
      showToast(UI_TEXT[locale].ghDeepLinkLoading(user));
      void fetchGitHubProfile(user, locale).then((res) => {
        if (res.profile) {
          applyProfile(res.profile, 'lock');
          showToast(UI_TEXT[locale].ghDeepLinkLoaded(user));
        } else if (res.error) {
          showToast(res.error);
        }
      });
    },
  });
  actionsRef.current = {
    scan: handleReroll,
    capture: () => void handleCaptureCard(),
    next: handleCycleTarget,
    mesh: () => setMeshEnabled((m) => !m),
    index: () => setActiveModal('roster'),
    load_github: (user?: string) => {
      if (!user) return;
      showToast(UI_TEXT[locale].ghDeepLinkLoading(user));
      void fetchGitHubProfile(user, locale).then((res) => {
        if (res.profile) {
          applyProfile(res.profile, 'lock');
          showToast(UI_TEXT[locale].ghDeepLinkLoaded(user));
        } else if (res.error) {
          showToast(res.error);
        }
      });
    },
  };

  // Voice-Triggered Command HUD (Web Speech API)
  useEffect(() => {
    if (!voiceEnabled) return;
    if (!isVoiceSupported()) {
      showToast(UI_TEXT[locale].voiceUnsupported);
      setVoiceEnabled(false);
      return;
    }

    const stop = startVoiceCommands(
      locale,
      (action: VoiceAction, phrase: string, arg?: string) => {
        showToast(`MIC · "${phrase}"`);
        actionsRef.current[action](arg);
      },
      () => {
        setVoiceEnabled(false);
        showToast(UI_TEXT[locale].voiceUnsupported);
      },
    );
    return stop;
  }, [voiceEnabled, locale, showToast]);

  // Opt-in Interview Voice Pace & Pause Coach
  useEffect(() => {
    if (!voiceCoachActive) return;
    if (!isVoiceCoachSupported()) {
      showToast(UI_TEXT[locale].coachUnsupported);
      setVoiceCoachActive(false);
      return;
    }

    const stop = startVoiceCoach(
      locale,
      (metrics) => setVoiceCoach(metrics),
      () => {
        setVoiceCoachActive(false);
        showToast(UI_TEXT[locale].coachUnsupported);
      },
    );
    return stop;
  }, [voiceCoachActive, locale, showToast]);

  // Opt-in Hand-Gesture Control (runs CPU delegate alongside GPU Face tracking so WebGL never stalls)
  useEffect(() => {
    if (stageMode !== 'camera' || !handEnabled) {
      setHandStatus('idle');
      setHandHint(null);
      latestHandLmRef.current = null;
      latestPalmChargeRef.current = 0;
      palmStartRef.current = 0;
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let consecutiveErrors = 0;
    lastHandTimeRef.current = 0;
    setHandStatus('loading');
    setHandHint('…');

    getHandLandmarker('CPU')
      .then((handLm) => {
        if (cancelled) return;
        setHandStatus('ready');
        setHandHint(null);

        const loop = (now: number) => {
          if (cancelled) return;
          const video = videoRef.current;
          // Time-slice away from FaceLandmarker frames so main thread stays responsive.
          if (
            video &&
            video.readyState >= 2 &&
            now - lastHandTimeRef.current >= 95 &&
            now - busySensorRef.current >= 16
          ) {
            lastHandTimeRef.current = now;
            busySensorRef.current = now;
            const ts = Math.max(lastHandTsRef.current + 1, Math.round(performance.now()));
            lastHandTsRef.current = ts;
            try {
              const detected = detectHandGesture(handLm, video, ts);
              consecutiveErrors = 0;
              if (detected) {
                latestHandLmRef.current = detected.landmarks;
                if (detected.gesture === 'pinch') {
                  palmStartRef.current = 0;
                  latestPalmChargeRef.current = 0;
                  setHandHint('🤏');
                  if (now - lastPinchRef.current > 1100) {
                    lastPinchRef.current = now;
                    actionsRef.current.next();
                  }
                } else if (detected.gesture === 'palm') {
                  if (!palmStartRef.current) palmStartRef.current = now;
                  const elapsed = now - palmStartRef.current;
                  const charge = Math.min(1, elapsed / 680);
                  latestPalmChargeRef.current = charge;
                  setHandHint(`✋${Math.round(charge * 100)}%`);
                  if (elapsed >= 680) {
                    palmStartRef.current = 0;
                    latestPalmChargeRef.current = 0;
                    setHandHint(null);
                    setHandEnabled(false);
                    actionsRef.current.capture();
                  }
                } else {
                  palmStartRef.current = 0;
                  latestPalmChargeRef.current = 0;
                  setHandHint('ON');
                }
              } else {
                latestHandLmRef.current = null;
                palmStartRef.current = 0;
                latestPalmChargeRef.current = 0;
                setHandHint(null);
              }
            } catch {
              consecutiveErrors += 1;
              if (consecutiveErrors >= 5) {
                setHandStatus('error');
                setHandHint('ERR');
              }
            }
          }
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      })
      .catch(() => {
        if (!cancelled) {
          setHandStatus('error');
          setHandHint('ERR');
          latestHandLmRef.current = null;
        }
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode, handEnabled]);

  // Live Conference QR Badge scanner loop (pure-JS jsQR)
  useEffect(() => {
    if (stageMode !== 'camera' || !qrScanEnabled) {
      lastQrPayloadRef.current = '';
      return;
    }

    let cancelled = false;
    let rafId = 0;
    const loop = (now: number) => {
      if (cancelled) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && now - lastQrScanTimeRef.current >= 280) {
        lastQrScanTimeRef.current = now;
        const found = scanQrBadgeFromVideo(video, locale);
        if (found?.profile && found.raw && found.raw !== lastQrPayloadRef.current) {
          lastQrPayloadRef.current = found.raw;
          applyProfile(found.profile, 'lock');
          setQrScanEnabled(false);
          showToast(UI_TEXT[locale].qrBadgeLoaded);
          return;
        }
        if (found?.linkedinUrl && found.raw && found.raw !== lastQrPayloadRef.current) {
          lastQrPayloadRef.current = found.raw;
          setQrScanEnabled(false);
          setScannedLinkedIn(found.linkedinUrl);
          showToast('LinkedIn QR Detected');
          return;
        }
        if (found?.githubUser && found.raw && found.raw !== lastQrPayloadRef.current) {
          lastQrPayloadRef.current = found.raw;
          setQrScanEnabled(false);
          const ghUser = found.githubUser;
          showToast(UI_TEXT[locale].ghDeepLinkLoading(ghUser));
          void fetchGitHubProfile(ghUser, locale).then((res) => {
            if (res.profile) {
              applyProfile(res.profile, 'lock');
              showToast(UI_TEXT[locale].ghDeepLinkLoaded(ghUser));
            } else if (res.error) {
              showToast(res.error);
            }
          });
          return;
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode, qrScanEnabled, locale]);

  return (
    <main className={`app-shell ${glassMode ? 'is-glass-mode' : ''}`}>
      <input
        ref={entryFileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handlePickPhoto(file);
          e.target.value = '';
        }}
      />

      {/* Camera Video Layer */}
      <video
        ref={videoRef}
        className={`camera-video ${stageMode === 'camera' ? 'is-visible' : ''} ${mirrored ? 'is-mirrored' : ''}`}
        playsInline
        muted
        autoPlay
      />

      {/* 3D Biometric Wireframe + Pose Gizmo + Hand Skeleton Canvas */}
      <canvas ref={meshCanvasRef} className="mesh-canvas" aria-hidden="true" />

      {/* Static Uploaded Photo Layer */}
      {stageMode === 'photo' && photoUrl && (
        <img
          ref={photoRef}
          src={photoUrl}
          alt="Uploaded analysis photo"
          className="photo-stage-img"
          onLoad={() => void handlePhotoLoaded()}
        />
      )}

      {/* Deep Obsidian-Navy Telemetry Backdrop (Idle & Demo) */}
      {(stageMode === 'idle' || stageMode === 'demo') && (
        <div className="holo-backdrop" aria-hidden="true">
          <div className="holo-grid" />
          <div className="holo-glow" />
          {stageMode === 'demo' &&
            faces.map((face) => (
              <div
                key={face.slotId}
                className={`demo-silhouette ${activeSlotId === face.slotId ? 'is-active' : 'is-secondary'}`}
                style={{
                  left: `${face.x + face.width / 2}px`,
                  top: `${face.y + face.height / 2}px`,
                  width: `${face.width * 0.72}px`,
                  height: `${face.height * 0.84}px`,
                }}
              >
                <div className="silhouette-head" />
                <div className="silhouette-shoulders" />
              </div>
            ))}
        </div>
      )}

      <div className="stage-vignette" aria-hidden="true" />

      {/* Optics Boot Calibration Flash */}
      {bootStageIdx >= 0 && (
        <div className="boot-banner" aria-hidden="true">
          <span className="boot-dot" />
          <span>{text.bootStages[bootStageIdx]}</span>
        </div>
      )}

      {/* Minimal Diegetic Viewfinder Header */}
      <header className={`top-bar ${stageMode === 'camera' ? 'top-bar--camera' : ''}`}>
        <div className="brand-mark">
          <Eye size={15} strokeWidth={2} className="brand-icon" />
          {stageMode === 'idle' ? (
            <span className="brand-standby">OPTICS // STANDBY</span>
          ) : (
            <>
              <span className="brand-zh">{text.brandTitle}</span>
              <span className="brand-en">{text.brandSub}</span>
            </>
          )}
          {stageMode === 'camera' && (
            <span
              className={`live-dot-inline ${
                trackerStatus === 'ready' ? 'is-live' : trackerStatus === 'error' ? 'is-error' : ''
              }`}
              title={
                trackerStatus === 'loading'
                  ? text.statusLoading
                  : trackerStatus === 'error'
                    ? text.statusError
                    : text.statusLive
              }
            />
          )}
          {stageMode === 'camera' && fpsReadout > 0 && (
            <span className="fps-tag">{fpsReadout} FPS</span>
          )}
        </div>

        <div className="top-actions">
          <button
            type="button"
            className={`top-btn ${glassMode ? 'is-glass-btn-on' : ''}`}
            onClick={() => setGlassMode((g) => !g)}
            aria-pressed={glassMode}
            aria-label={text.glassModeTitle}
            title={text.glassModeTitle}
          >
            <Glasses size={14} />
          </button>
          {stageMode === 'idle' && (
            <button
              type="button"
              className="top-btn top-btn--lang"
              onClick={handleToggleLocale}
              aria-label={text.toggleAria}
              title={text.toggleAria}
            >
              <Globe size={13} />
              <span>{text.toggleLabel}</span>
            </button>
          )}
          {stageMode === 'camera' && (
            <button
              type="button"
              className="top-btn"
              onClick={handleFlipCamera}
              aria-label={text.flipTitle}
              title={text.flipTitle}
            >
              <SwitchCamera size={14} />
            </button>
          )}
          {(stageMode === 'demo' || stageMode === 'photo') && (
            <button
              type="button"
              className="top-btn top-btn--primary"
              onClick={() => void startCamera(facingMode)}
            >
              <Camera size={14} />
              <span>{text.openCameraBtn}</span>
            </button>
          )}
        </div>
      </header>

      {/* Diegetic Active-Sensor Micro Badges (only visible when opt-in sensors are live) */}
      {stageMode === 'camera' && (exprEnabled || voiceEnabled || handEnabled || qrScanEnabled) && (
        <div className="live-sensor-strip" aria-live="polite">
          {exprEnabled && (
            <button type="button" className="sensor-badge is-gold" onClick={() => setExprEnabled(false)}>
              <Smile size={11} />
              <span>
                {activeBuff ? (locale === 'ja' ? activeBuff.labelJa : activeBuff.labelZh) : text.pillShort.expr}
              </span>
            </button>
          )}
          {voiceEnabled && (
            <button type="button" className="sensor-badge is-gold" onClick={() => setVoiceEnabled(false)}>
              <Mic size={11} />
              <span>MIC</span>
            </button>
          )}
          {handEnabled && (
            <button
              type="button"
              className={`sensor-badge ${handStatus === 'error' ? 'is-err' : 'is-gold'}`}
              onClick={() => setHandEnabled(false)}
            >
              <Hand size={11} />
              <span>{handStatus === 'loading' ? '…' : handHint ?? 'HAND'}</span>
            </button>
          )}
          {qrScanEnabled && (
            <button type="button" className="sensor-badge is-cyan" onClick={() => setQrScanEnabled(false)}>
              <QrCode size={11} />
              <span>QR SCAN</span>
            </button>
          )}
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="toast-pill" role="status">
          {toast}
        </div>
      )}

      {/* Consented LinkedIn QR Quick-Open Pill */}
      {scannedLinkedIn && (
        <div className="qr-link-banner">
          <a href={scannedLinkedIn} target="_blank" rel="noopener noreferrer">
            Open LinkedIn Profile ↗
          </a>
          <button type="button" onClick={() => setScannedLinkedIn(null)} aria-label="Close">
            ×
          </button>
        </div>
      )}

      {/* Photo Loading Pill */}
      {stageMode === 'photo' && photoLoading && (
        <div className="searching-pill">
          <span className="searching-dot" aria-hidden="true" />
          {text.photoLoading}
        </div>
      )}

      {/* Frameless RK800 Optical Standby Entry Stage */}
      {stageMode === 'idle' && (
        <section className="entry-stage" aria-label={text.entryTitle}>
          {/* Subtle matching optical corner registration marks */}
          <svg
            className="viewfinder-frame-svg"
            width={viewport.width}
            height={viewport.height}
            viewBox={`0 0 ${viewport.width} ${viewport.height}`}
            aria-hidden="true"
          >
            <g
              stroke={glassMode ? 'rgba(92, 255, 157, 0.24)' : 'rgba(186, 240, 255, 0.16)'}
              strokeWidth="1"
              fill="none"
            >
              <path d="M 14 70 L 14 54 L 30 54" />
              <path d={`M ${viewport.width - 30} 54 L ${viewport.width - 14} 54 L ${viewport.width - 14} 70`} />
              <path d={`M 14 ${viewport.height - 30} L 14 ${viewport.height - 14} L 30 ${viewport.height - 14}`} />
              <path d={`M ${viewport.width - 30} ${viewport.height - 14} L ${viewport.width - 14} ${viewport.height - 14} L ${viewport.width - 14} ${viewport.height - 30}`} />
            </g>
          </svg>

          <div className="entry-layout">
            {/* Upper Focal Optical Aperture (matching live RK800 face reticle) */}
            <div className="entry-aperture-wrap" aria-hidden="true">
              <svg className="entry-aperture" viewBox="0 0 240 240" width="212" height="212">
                <circle
                  cx="120"
                  cy="120"
                  r="96"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="1"
                  strokeDasharray="3 9"
                />
                <circle
                  className="entry-aperture-outer"
                  cx="120"
                  cy="120"
                  r="78"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.72"
                  strokeWidth="1.25"
                  strokeDasharray="62 28 36 28"
                  strokeLinecap="butt"
                />
                <circle
                  className="entry-aperture-inner"
                  cx="120"
                  cy="120"
                  r="52"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.44"
                  strokeWidth="1"
                  strokeDasharray="18 14"
                />
                <circle cx="120" cy="120" r="18" fill="none" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1" />
                <circle cx="120" cy="120" r="2.6" fill="currentColor" />
                <line x1="120" y1="8" x2="120" y2="26" stroke="currentColor" strokeOpacity="0.52" strokeWidth="1" />
                <line x1="120" y1="214" x2="120" y2="232" stroke="currentColor" strokeOpacity="0.52" strokeWidth="1" />
                <line x1="8" y1="120" x2="26" y2="120" stroke="currentColor" strokeOpacity="0.52" strokeWidth="1" />
                <line x1="214" y1="120" x2="232" y2="120" stroke="currentColor" strokeOpacity="0.52" strokeWidth="1" />
              </svg>
              <div className="entry-tether" />
            </div>

            {/* Frameless Left-Aligned Optical Boot Console */}
            <div className="entry-console">
              <div className="entry-status-line entry-reveal" style={{ animationDelay: '70ms' }}>
                <span className="entry-status-led" aria-hidden="true" />
                <span>LOCAL OPTICS · 478-PT MESH</span>
              </div>

              <h1 className="entry-title entry-reveal" style={{ animationDelay: '150ms' }}>
                {text.entryTitle}
              </h1>

              <div className="entry-rule" aria-hidden="true" />

              <p className="entry-desc entry-reveal" style={{ animationDelay: '280ms' }}>
                {text.entryDesc}
              </p>

              {cameraError && <p className="form-error">{cameraError}</p>}

              <div className="entry-actions entry-reveal" style={{ animationDelay: '390ms' }}>
                <button
                  type="button"
                  className="entry-cta-primary"
                  onClick={() => void startCamera(facingMode)}
                >
                  <Camera size={17} strokeWidth={2} />
                  <span>{text.entryStartBtn}</span>
                </button>

                <div className="entry-secondary-row">
                  <button
                    type="button"
                    className="entry-secondary-btn"
                    onClick={handleEnterDemo}
                  >
                    <Sparkles size={14} strokeWidth={2} />
                    <span>{text.entryDemoBtn}</span>
                  </button>
                  <span className="entry-secondary-sep" aria-hidden="true" />
                  <button
                    type="button"
                    className="entry-secondary-btn"
                    onClick={() => entryFileRef.current?.click()}
                  >
                    <ImagePlus size={14} strokeWidth={2} />
                    <span>{text.entryPhotoBtn}</span>
                  </button>
                </div>
              </div>

              <p className="entry-note entry-reveal" style={{ animationDelay: '490ms' }}>
                {text.entryNote}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Active Overlay (Camera, Demo, or Photo) */}
      {stageMode !== 'idle' && (
        <>
          <FaceOverlay
            faces={faces}
            activeSlotId={activeSlotId}
            onSelectFace={handleSelectFace}
            viewport={viewport}
            profile={displayProfile}
            locale={locale}
            scanKey={scanKey}
            isDemo={stageMode === 'demo'}
            meshActive={stageMode === 'camera' && meshEnabled}
            waveguide={glassMode}
            isSearchingFace={stageMode === 'camera' && trackerStatus === 'ready'}
            isSaved={isCurrentSaved}
            onSaveRetainer={handleSaveRetainer}
            onHudTopChange={handleHudTopChange}
            opticsMode={stageMode === 'camera' && opticsMode}
            liveOptics={liveOptics}
            onBindData={() => setActiveModal('import')}
            voiceCoachActive={voiceCoachActive}
            voiceCoach={voiceCoach}
            onToggleVoiceCoach={() => {
              if (!voiceCoachActive && voiceEnabled) setVoiceEnabled(false);
              setVoiceCoachActive((v) => !v);
            }}
            opticsHistory={opticsHistory}
          />

          {/* Floating 3-Control Diegetic Viewfinder Bar (Zero App-Tab Clutter) */}
          <nav className="vf-controls" aria-label={text.hudAriaPrefix}>
            <button
              type="button"
              className={`vf-pill ${menuOpen ? 'is-active' : ''}`}
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label={text.menuBtn}
            >
              <Menu size={16} />
              <span>{text.menuBtn}</span>
              {(voiceEnabled || handEnabled || qrScanEnabled || exprEnabled) && (
                <i className="vf-active-dot" aria-hidden="true" />
              )}
            </button>

            {stageMode === 'camera' ? (
              <button
                type="button"
                className="vf-pill vf-pill--mode"
                onClick={() => setOpticsMode((m) => !m)}
              >
                {opticsMode ? <FileText size={15} /> : <Radio size={15} />}
                <span>{opticsMode ? text.dockProfile : text.dockOptics}</span>
              </button>
            ) : (
              <button type="button" className="vf-pill vf-pill--mode" onClick={handleReroll}>
                <Dices size={15} />
                <span>{text.dockReroll}</span>
              </button>
            )}

            <button
              type="button"
              className="vf-shutter"
              onClick={() => void handleCaptureCard()}
              aria-label={text.dockCapture}
              title={text.dockCapture}
            >
              <span className="vf-shutter-core">
                <Camera size={16} />
              </span>
            </button>
          </nav>

          {/* Frosted Crystal Command Drawer (all sensors & tools neatly stowed) */}
          {menuOpen && (
            <div className="cmd-backdrop" onClick={() => setMenuOpen(false)}>
              <div
                className="cmd-drawer"
                role="dialog"
                aria-label={text.menuTitle}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="cmd-head">
                  <span className="cmd-eyebrow">{text.menuTitle}</span>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setMenuOpen(false)}
                    aria-label={text.closeAria}
                  >
                    <X size={16} />
                  </button>
                </div>

                {stageMode === 'camera' && (
                  <>
                    <div className="cmd-section-label">{text.menuSensors}</div>
                    <div className="cmd-grid">
                      <button
                        type="button"
                        className={`cmd-tile ${meshEnabled ? 'is-cyan' : ''}`}
                        onClick={() => setMeshEnabled((p) => !p)}
                      >
                        <ScanFace size={16} />
                        <span>{meshEnabled && landmarkerStatus === 'loading' ? text.meshLoading : text.meshBtn}</span>
                      </button>
                      <button
                        type="button"
                        className={`cmd-tile ${exprEnabled ? 'is-gold' : ''}`}
                        onClick={() => setExprEnabled((p) => !p)}
                      >
                        <Smile size={16} />
                        <span>{text.exprBtnOff}</span>
                      </button>
                      <button
                        type="button"
                        className={`cmd-tile ${voiceEnabled ? 'is-gold' : ''}`}
                        onClick={() => {
                          if (!voiceEnabled && voiceCoachActive) setVoiceCoachActive(false);
                          setVoiceEnabled((p) => !p);
                        }}
                      >
                        {voiceEnabled ? <Mic size={16} /> : <MicOff size={16} />}
                        <span>{voiceEnabled ? text.voiceListening : text.voiceBtn}</span>
                      </button>
                      <button
                        type="button"
                        className={`cmd-tile ${handEnabled ? 'is-gold' : ''} ${handStatus === 'error' ? 'is-err' : ''}`}
                        onClick={() => setHandEnabled((p) => !p)}
                      >
                        <Hand size={16} />
                        <span>
                          {handEnabled && handStatus === 'loading'
                            ? text.handLoading
                            : handEnabled && handHint
                              ? `${text.handBtn} · ${handHint}`
                              : text.handBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`cmd-tile ${qrScanEnabled ? 'is-cyan' : ''}`}
                        onClick={() => {
                          setQrScanEnabled((p) => !p);
                          setMenuOpen(false);
                        }}
                      >
                        <QrCode size={16} />
                        <span>{qrScanEnabled ? text.qrScanActive : text.qrScanBtn}</span>
                      </button>
                      <button
                        type="button"
                        className={`cmd-tile ${mirrored ? 'is-cyan' : ''}`}
                        onClick={() => setMirrored((m) => !m)}
                      >
                        <FlipHorizontal2 size={16} />
                        <span>{text.mirrorShort}</span>
                      </button>
                    </div>
                  </>
                )}

                <div className="cmd-section-label">{text.menuTools}</div>
                <div className="cmd-grid">
                  <button
                    type="button"
                    className="cmd-tile"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveModal('import');
                    }}
                  >
                    <FileJson2 size={16} />
                    <span>{text.dockImport}</span>
                  </button>
                  <button
                    type="button"
                    className="cmd-tile"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveModal('roster');
                    }}
                  >
                    <Users size={16} />
                    <span>{text.dockPresets}</span>
                  </button>
                  <button
                    type="button"
                    className="cmd-tile"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveModal('quiz');
                    }}
                  >
                    <ListChecks size={16} />
                    <span>{text.dockQuiz}</span>
                  </button>
                  <button
                    type="button"
                    className="cmd-tile"
                    onClick={() => {
                      setMenuOpen(false);
                      if (stageMode === 'photo') entryFileRef.current?.click();
                      else handleEnterDemo();
                    }}
                  >
                    <Sparkles size={16} />
                    <span>{stageMode === 'photo' ? text.photoExitBtn : text.demoBtn}</span>
                  </button>
                  <button type="button" className="cmd-tile" onClick={handleToggleLocale}>
                    <Globe size={16} />
                    <span>{text.toggleLabel}</span>
                  </button>
                  <button
                    type="button"
                    className={`cmd-tile ${sfxEnabled ? 'is-cyan' : ''}`}
                    onClick={() => setSfxEnabled((s) => !s)}
                  >
                    {sfxEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    <span>{sfxEnabled ? 'SFX ON' : 'SFX OFF'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {activeModal === 'roster' && (
        <RosterModal
          presets={getPresetProfiles(locale)}
          roster={roster}
          activeId={profile.id}
          locale={locale}
          onClose={() => setActiveModal('none')}
          onSelect={(next) => {
            applyProfile(next);
            setActiveModal('none');
          }}
          onDeleteRetainer={handleDeleteRetainer}
          onBatchImport={handleBatchImportRoster}
          onSaveProfile={handleSaveSpecificRetainer}
        />
      )}
      {activeModal === 'quiz' && (
        <QuizModal
          locale={locale}
          onClose={() => setActiveModal('none')}
          onComplete={(next) => {
            applyProfile(next);
            setActiveModal('none');
          }}
        />
      )}
      {activeModal === 'import' && (
        <ImportModal
          currentProfile={profile}
          locale={locale}
          onClose={() => setActiveModal('none')}
          onApply={(next) => {
            applyProfile(next);
            setActiveModal('none');
          }}
          onPickPhoto={handlePickPhoto}
        />
      )}
      {activeModal === 'capture' && (
        <CaptureModal
          locale={locale}
          profile={displayProfile}
          blob={captureBlob}
          loading={captureLoading}
          error={captureError}
          isSaved={isCurrentSaved}
          onSaveRetainer={handleSaveRetainer}
          onClose={() => setActiveModal('none')}
        />
      )}
    </main>
  );
}
export default App;
