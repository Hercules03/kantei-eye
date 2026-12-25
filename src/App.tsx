import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Dices,
  FlipHorizontal2,
  FileJson2,
  Globe,
  ImagePlus,
  ListChecks,
  QrCode,
  Smile,
  Sparkles,
  SwitchCamera,
  Users,
  Volume2,
  VolumeX,
  Eye,
} from 'lucide-react';
import { CaptureModal } from './components/CaptureModal';
import { FaceOverlay } from './components/FaceOverlay';
import { ImportModal } from './components/ImportModal';
import { QuizModal } from './components/QuizModal';
import { RosterModal } from './components/RosterModal';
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
  detectExpressionBuff,
  getFaceLandmarker,
  type ExpressionBuff,
} from './lib/expressionBuff';
import { scanQrBadgeFromVideo } from './lib/qrScanner';
import {
  detectFaces,
  detectFacesInImage,
  getFaceDetector,
  reconcileTrackedFaces,
  type TrackedFace,
} from './lib/faceTracker';
import { clearSharedHash, readSharedProfileFromHash } from './lib/shareLink';
import { playCaptureSfx, playLockOnSfx, playRerollSfx } from './lib/soundFx';

type StageMode = 'idle' | 'demo' | 'camera' | 'photo';
type ActiveModal = 'none' | 'roster' | 'quiz' | 'import' | 'capture';
const SFX_STORAGE_KEY = 'kantei-eye-sfx';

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
  const [stageMode, setStageMode] = useState<StageMode>('idle');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrored, setMirrored] = useState(true);
  const [profile, setProfile] = useState<AppraisalProfile>(() => getPresetProfiles(getInitialLocale())[0]);
  const [scanKey, setScanKey] = useState<string>(() => getPresetProfiles(getInitialLocale())[0].id);
  const [roster, setRoster] = useState<AppraisalProfile[]>(() => loadRoster());
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [captureBlob, setCaptureBlob] = useState<Blob | null>(null);
  const [captureLoading, setCaptureLoading] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [trackerStatus, setTrackerStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [exprEnabled, setExprEnabled] = useState(false);
  const [exprStatus, setExprStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [activeBuff, setActiveBuff] = useState<ExpressionBuff | null>(null);
  const [qrScanEnabled, setQrScanEnabled] = useState(false);
  const lastExprTimeRef = useRef<number>(0);
  const lastQrScanTimeRef = useRef<number>(0);
  const lastQrPayloadRef = useRef<string>('');
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [faces, setFaces] = useState<TrackedFace[]>([]);
  const [activeSlotId, setActiveSlotId] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const entryFileRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackedFacesRef = useRef<TrackedFace[]>([]);
  const nextSlotIdRef = useRef<number>(1);
  const slotProfilesRef = useRef<Map<number, AppraisalProfile>>(new Map());
  const lastVideoTimeRef = useRef<number>(-1);
  const missedFramesRef = useRef<number>(0);
  const mirroredRef = useRef<boolean>(mirrored);
  const toastTimerRef = useRef<number | null>(null);
  mirroredRef.current = mirrored;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Open shared #card=... profile automatically if launched from a QR / share link.
  useEffect(() => {
    const shared = readSharedProfileFromHash(getInitialLocale());
    if (shared) {
      setProfile(shared);
      setScanKey(`${shared.id}-shared`);
      setStageMode('demo');
      clearSharedHash();
      showToast(UI_TEXT[getInitialLocale()].sharedToast);
    }
  }, [showToast]);

  useEffect(() => {
    document.documentElement.lang = text.htmlLang;
    document.title = text.docTitle;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage access errors in private iframes.
    }
  }, [locale, text.docTitle, text.htmlLang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SFX_STORAGE_KEY, sfxEnabled ? '1' : '0');
    } catch {
      // Ignore storage access errors in private iframes.
    }
  }, [sfxEnabled]);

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

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    trackedFacesRef.current = [];
    slotProfilesRef.current.clear();
    setFaces([]);
    setActiveSlotId(null);
  }, []);

  const startCamera = useCallback(
    async (desiredFacing: 'user' | 'environment') => {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(UI_TEXT[locale].errNoGetUserMedia);
        setStageMode('idle');
        return;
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
        setStageMode('camera');
        setMirrored(desiredFacing === 'user');
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : '';
        if (message.toLowerCase().includes('denied') || message.toLowerCase().includes('permission')) {
          setCameraError(UI_TEXT[locale].errPermissionDenied);
        } else {
          setCameraError(UI_TEXT[locale].errNoCamera);
        }
        setStageMode('idle');
      }
    },
    [locale, stopCamera],
  );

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

  // Live MediaPipe face tracking loop (VIDEO mode + requestAnimationFrame).
  useEffect(() => {
    if (stageMode !== 'camera') {
      setTrackerStatus('idle');
      return;
    }

    let cancelled = false;
    let rafId = 0;
    lastVideoTimeRef.current = -1;
    missedFramesRef.current = 0;
    setTrackerStatus('loading');

    getFaceDetector()
      .then((detector) => {
        if (cancelled) return;
        setTrackerStatus('ready');

        const loop = () => {
          if (cancelled) return;
          const video = videoRef.current;
          if (video && video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = video.currentTime;
            try {
              const rawFaces = detectFaces(
                detector,
                video,
                performance.now(),
                window.innerWidth,
                window.innerHeight,
                mirroredRef.current,
              );
              if (rawFaces.length > 0) {
                missedFramesRef.current = 0;
                const nextFaces = reconcileTrackedFaces(
                  trackedFacesRef.current,
                  rawFaces,
                  nextSlotIdRef,
                  0.25,
                );
                trackedFacesRef.current = nextFaces;
                setFaces(nextFaces);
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
        if (!cancelled) {
          setTrackerStatus('error');
        }
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode]);

  // Demo mode shows 2 holographic targets so tap-to-switch multi-face works without a camera.
  useEffect(() => {
    if (stageMode !== 'demo') return;

    slotProfilesRef.current.clear();
    const presets = getPresetProfiles(locale);
    slotProfilesRef.current.set(1, profile.source === 'json' || profile.source === 'text' || profile.source === 'github' || profile.source === 'jd' ? profile : presets[0]);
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
            {
              slotId: 1,
              x: w * 0.25 - boxSize / 2 + swayX,
              y: h * 0.44 - boxSize / 2 + swayY,
              width: boxSize,
              height: boxSize * 1.12,
              confidence: 0.98,
            },
            {
              slotId: 2,
              x: w * 0.8 - boxSize * 0.42 - swayX * 0.7,
              y: h * 0.47 - boxSize * 0.44 - swayY * 0.7,
              width: boxSize * 0.84,
              height: boxSize * 0.94,
              confidence: 0.93,
            },
          ]
        : [
            {
              slotId: 1,
              x: w * 0.29 - boxSize / 2 + swayX,
              y: Math.max(82, Math.round((h - 310 - boxSize * 1.12) * 0.52)) + swayY,
              width: boxSize,
              height: boxSize * 1.12,
              confidence: 0.98,
            },
            {
              slotId: 2,
              x: w * 0.73 - (boxSize * 0.86) / 2 - swayX * 0.8,
              y: Math.max(96, Math.round((h - 310 - boxSize) * 0.56)) - swayY * 0.8,
              width: boxSize * 0.86,
              height: boxSize * 0.96,
              confidence: 0.93,
            },
          ];

      setFaces(demoFaces);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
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
    if (activeSlotId !== null) {
      slotProfilesRef.current.set(activeSlotId, next);
    }
    setProfile(next);
    setScanKey(`${next.id}-${Date.now()}`);
    if (sfxType === 'reroll') playRerollSfx(sfxEnabled);
    if (sfxType === 'lock') playLockOnSfx(sfxEnabled);
    triggerRarityHaptic(next);
  };

  const handleSelectFace = (slotId: number) => {
    setActiveSlotId(slotId);
    let slotProfile = slotProfilesRef.current.get(slotId);
    if (!slotProfile) {
      const presets = getPresetProfiles(locale);
      slotProfile =
        slotId <= presets.length ? presets[slotId - 1] : rollRandomProfile(locale);
      slotProfilesRef.current.set(slotId, slotProfile);
    }
    setProfile(slotProfile);
    setScanKey(`${slotProfile.id}-slot${slotId}-${Date.now()}`);
    playLockOnSfx(sfxEnabled);
    triggerRarityHaptic(slotProfile);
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
      for (const p of profiles) {
        next = upsertRetainer(next, p);
      }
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
    if (stageMode === 'camera') {
      void startCamera(nextFacing);
    }
  };

  const handleEnterDemo = () => {
    stopCamera();
    setPhotoUrl(null);
    setCameraError(null);
    setStageMode('demo');
  };

  const displayProfile =
    stageMode === 'camera' && exprEnabled && activeBuff
      ? applyExpressionBuff(profile, activeBuff, locale)
      : profile;

  // Lazy FaceLandmarker expression-buff loop (throttled ~6 FPS so phones stay cool).
  useEffect(() => {
    if (stageMode !== 'camera' || !exprEnabled) {
      setExprStatus('idle');
      setActiveBuff(null);
      return;
    }

    let cancelled = false;
    let rafId = 0;
    lastExprTimeRef.current = 0;
    setExprStatus('loading');

    getFaceLandmarker()
      .then((landmarker) => {
        if (cancelled) return;
        setExprStatus('ready');

        const loop = (now: number) => {
          if (cancelled) return;
          const video = videoRef.current;
          if (video && video.readyState >= 2 && now - lastExprTimeRef.current >= 165) {
            lastExprTimeRef.current = now;
            try {
              const detected = detectExpressionBuff(landmarker, video, now);
              setActiveBuff((prev) => (prev?.key === detected?.key ? prev : detected));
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
          setExprStatus('error');
          setActiveBuff(null);
        }
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode, exprEnabled]);

  // Live Conference QR Badge scanner loop (pure-JS jsQR, ~3.5 FPS so mobile stays cool).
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
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode, qrScanEnabled, locale]);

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
      });
      setCaptureBlob(blob);
    } catch {
      setCaptureError(UI_TEXT[locale].captureError);
    } finally {
      setCaptureLoading(false);
    }
  };

  return (
    <main className="app-shell">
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

      {/* Static Uploaded Photo Layer */}
      {stageMode === 'photo' && photoUrl && (
        <img
          ref={photoRef}
          src={photoUrl}
          alt="Uploaded appraisal photo"
          className="photo-stage-img"
          onLoad={() => void handlePhotoLoaded()}
        />
      )}

      {/* Deep-blue Holographic Backdrop (Idle & Demo) */}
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

      {/* Slim Top Bar */}
      <header className={`top-bar ${stageMode === 'camera' ? 'top-bar--camera' : ''}`}>
        <div className="brand-mark">
          <Eye size={18} strokeWidth={2.2} className="brand-icon" />
          <span className="brand-zh">{text.brandTitle}</span>
          <span className="brand-en">{text.brandSub}</span>
        </div>

        <div className="top-actions">
          <button
            type="button"
            className="top-btn"
            onClick={() => setSfxEnabled((s) => !s)}
            aria-label={sfxEnabled ? text.sfxOnTitle : text.sfxOffTitle}
            title={sfxEnabled ? text.sfxOnTitle : text.sfxOffTitle}
          >
            {sfxEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button
            type="button"
            className="top-btn top-btn--lang"
            onClick={handleToggleLocale}
            aria-label={text.toggleAria}
            title={text.toggleAria}
          >
            <Globe size={14} />
            <span>{text.toggleLabel}</span>
          </button>
          {stageMode === 'camera' && (
            <>
              <span
                className={`status-pill ${
                  trackerStatus === 'ready' ? 'is-live' : trackerStatus === 'error' ? 'is-error' : ''
                }`}
              >
                <i className="status-dot" aria-hidden="true" />
                <span className="status-text">
                  {trackerStatus === 'loading'
                    ? text.statusLoading
                    : trackerStatus === 'error'
                      ? text.statusError
                      : text.statusLive}
                </span>
              </span>
              <button
                type="button"
                className="top-btn"
                onClick={() => setMirrored((m) => !m)}
                aria-label={text.mirrorTitle}
                title={text.mirrorTitle}
              >
                <FlipHorizontal2 size={16} />
              </button>
              <button
                type="button"
                className="top-btn"
                onClick={handleFlipCamera}
                aria-label={text.flipTitle}
                title={text.flipTitle}
              >
                <SwitchCamera size={16} />
              </button>
              <button type="button" className="top-btn top-btn--text" onClick={handleEnterDemo}>
                {text.demoBtn}
              </button>
            </>
          )}
          {stageMode === 'photo' && (
            <>
              <button
                type="button"
                className="top-btn top-btn--text"
                onClick={() => entryFileRef.current?.click()}
              >
                {text.photoExitBtn}
              </button>
              <button
                type="button"
                className="top-btn top-btn--primary"
                onClick={() => void startCamera(facingMode)}
              >
                <Camera size={15} />
                {text.openCameraBtn}
              </button>
            </>
          )}
          {stageMode === 'demo' && (
            <button
              type="button"
              className="top-btn top-btn--primary"
              onClick={() => void startCamera(facingMode)}
            >
              <Camera size={15} />
              {text.openCameraBtn}
            </button>
          )}
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="toast-pill" role="status">
          {toast}
        </div>
      )}

      {/* Floating camera mode toggles (Expression Buff + Conference QR Badge scanner) */}
      {stageMode === 'camera' && (
        <div className="camera-pills-row">
          <button
            type="button"
            className={`expr-pill ${exprEnabled ? 'is-on' : ''} ${exprStatus === 'error' ? 'is-error' : ''}`}
            aria-pressed={exprEnabled}
            onClick={() => setExprEnabled((prev) => !prev)}
          >
            <Smile size={14} />
            <span>
              {!exprEnabled
                ? text.exprBtnOff
                : exprStatus === 'loading'
                  ? text.exprBtnLoading
                  : exprStatus === 'error'
                    ? text.exprBtnError
                    : activeBuff
                      ? `${locale === 'ja' ? activeBuff.labelJa : activeBuff.labelZh} · ${locale === 'ja' ? activeBuff.summaryJa : activeBuff.summaryZh}`
                      : text.exprBtnOff}
            </span>
          </button>
          <button
            type="button"
            className={`expr-pill ${qrScanEnabled ? 'is-qr-on' : ''}`}
            aria-pressed={qrScanEnabled}
            onClick={() => setQrScanEnabled((prev) => !prev)}
          >
            <QrCode size={14} />
            <span>{qrScanEnabled ? text.qrScanActive : text.qrScanBtn}</span>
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

      {/* Idle Entry Stage */}
      {stageMode === 'idle' && (
        <section className="entry-stage">
          <div className="entry-panel">
            <div className="entry-eye-ring" aria-hidden="true">
              <Eye size={34} strokeWidth={1.6} />
            </div>
            <h1 className="entry-title">{text.entryTitle}</h1>
            <p className="entry-desc">{text.entryDesc}</p>
            {cameraError && <p className="form-error">{cameraError}</p>}
            <div className="entry-actions">
              <button
                type="button"
                className="btn-primary btn-lg"
                onClick={() => void startCamera(facingMode)}
              >
                <Camera size={18} />
                {text.entryStartBtn}
              </button>
              <button type="button" className="btn-secondary btn-lg" onClick={handleEnterDemo}>
                <Sparkles size={17} />
                {text.entryDemoBtn}
              </button>
              <button
                type="button"
                className="btn-ghost btn-lg"
                onClick={() => entryFileRef.current?.click()}
              >
                <ImagePlus size={17} />
                {text.entryPhotoBtn}
              </button>
            </div>
            <p className="entry-note">{text.entryNote}</p>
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
            isSearchingFace={stageMode === 'camera' && trackerStatus === 'ready'}
            isSaved={isCurrentSaved}
            onSaveRetainer={handleSaveRetainer}
          />

          <nav className="bottom-dock" aria-label={text.hudAriaPrefix}>
            <button type="button" className="dock-btn dock-btn--primary" onClick={handleReroll}>
              <Dices size={17} />
              <span>{text.dockReroll}</span>
            </button>
            <button
              type="button"
              className="dock-btn"
              onClick={() => setActiveModal('roster')}
            >
              <Users size={17} />
              <span>{text.dockPresets}</span>
            </button>
            <button type="button" className="dock-btn" onClick={() => setActiveModal('quiz')}>
              <ListChecks size={17} />
              <span>{text.dockQuiz}</span>
            </button>
            <button type="button" className="dock-btn" onClick={() => setActiveModal('import')}>
              <FileJson2 size={17} />
              <span>{text.dockImport}</span>
            </button>
            <button
              type="button"
              className="dock-btn dock-btn--accent"
              onClick={() => void handleCaptureCard()}
            >
              <Camera size={17} />
              <span>{text.dockCapture}</span>
            </button>
          </nav>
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
