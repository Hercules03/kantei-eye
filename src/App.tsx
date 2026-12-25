import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Dices,
  FlipHorizontal2,
  FileJson2,
  Globe,
  ListChecks,
  Sparkles,
  SwitchCamera,
  Users,
  Eye,
} from 'lucide-react';
import { CaptureModal } from './components/CaptureModal';
import { FaceOverlay } from './components/FaceOverlay';
import { ImportModal } from './components/ImportModal';
import { PresetModal } from './components/PresetModal';
import { QuizModal } from './components/QuizModal';
import {
  getPresetProfiles,
  localizeProfile,
  rollRandomProfile,
} from './data/providers';
import type { AppraisalProfile } from './data/types';
import {
  getInitialLocale,
  LOCALE_STORAGE_KEY,
  UI_TEXT,
  type Locale,
} from './i18n/locale';
import { renderAppraisalCardPng } from './lib/exportCard';
import {
  getFaceDetector,
  pickPrimaryFace,
  smoothBox,
  type ScreenBox,
} from './lib/faceTracker';

type StageMode = 'idle' | 'demo' | 'camera';
type ActiveModal = 'none' | 'presets' | 'quiz' | 'import' | 'capture';

export function App() {
  const [locale, setLocale] = useState<Locale>(() => getInitialLocale());
  const text = UI_TEXT[locale];
  const [stageMode, setStageMode] = useState<StageMode>('idle');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrored, setMirrored] = useState(true);
  const [profile, setProfile] = useState<AppraisalProfile>(() => getPresetProfiles(getInitialLocale())[0]);
  const [scanKey, setScanKey] = useState<string>(() => getPresetProfiles(getInitialLocale())[0].id);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [captureBlob, setCaptureBlob] = useState<Blob | null>(null);
  const [captureLoading, setCaptureLoading] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [trackerStatus, setTrackerStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [faceBox, setFaceBox] = useState<ScreenBox | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const smoothedBoxRef = useRef<ScreenBox | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const missedFramesRef = useRef<number>(0);
  const mirroredRef = useRef<boolean>(mirrored);
  mirroredRef.current = mirrored;

  // Keep <html lang>, document title, and localStorage synced with active locale.
  useEffect(() => {
    document.documentElement.lang = text.htmlLang;
    document.title = text.docTitle;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage access errors in private iframes.
    }
  }, [locale, text.docTitle, text.htmlLang]);

  const handleToggleLocale = () => {
    const nextLocale: Locale = locale === 'zh' ? 'ja' : 'zh';
    setLocale(nextLocale);
    setCameraError(null);
    setProfile((current) => localizeProfile(current, nextLocale));
  };

  // Track viewport size cleanly across rotation & mobile URL bar collapse.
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
    smoothedBoxRef.current = null;
    setFaceBox(null);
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

  // Clean up tracks on unmount.
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  // Ensure <video> attaches stream when transitioning from idle/demo to camera.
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
              const detected = pickPrimaryFace(
                detector,
                video,
                performance.now(),
                window.innerWidth,
                window.innerHeight,
                mirroredRef.current,
              );
              if (detected) {
                missedFramesRef.current = 0;
                const next = smoothBox(smoothedBoxRef.current, detected, 0.24);
                smoothedBoxRef.current = next;
                setFaceBox(next);
              } else {
                missedFramesRef.current += 1;
                if (missedFramesRef.current > 18) {
                  smoothedBoxRef.current = null;
                  setFaceBox(null);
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

  // Demo mode gentle target motion so users immediately see the floating HUD tether in action.
  useEffect(() => {
    if (stageMode !== 'demo') return;

    let rafId = 0;
    const start = performance.now();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isWide = w >= 740 && w > h * 0.9;
      const boxSize = isWide
        ? Math.min(260, Math.round(h * 0.34), Math.round(w * 0.25))
        : Math.min(196, Math.round(w * 0.48), Math.max(132, Math.round(h * 0.26)));
      const swayX = reducedMotion ? 0 : Math.sin(t * 0.72) * (isWide ? 24 : 14);
      const swayY = reducedMotion ? 0 : Math.cos(t * 0.54) * (isWide ? 14 : 7);
      const baseX = isWide ? w * 0.29 - boxSize / 2 : w * 0.5 - boxSize / 2;
      const baseY = isWide
        ? h * 0.46 - boxSize / 2
        : Math.max(82, Math.round((h - 300 - boxSize * 1.12) * 0.52));

      setFaceBox({
        x: baseX + swayX,
        y: baseY + swayY,
        width: boxSize,
        height: boxSize * 1.12,
        confidence: 0.98,
      });

      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stageMode]);

  const applyProfile = (next: AppraisalProfile) => {
    setProfile(next);
    setScanKey(`${next.id}-${Date.now()}`);
  };

  const handleReroll = () => {
    applyProfile(rollRandomProfile(locale));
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
    setCameraError(null);
    setStageMode('demo');
  };

  const handleCaptureCard = async () => {
    setCaptureBlob(null);
    setCaptureError(null);
    setCaptureLoading(true);
    setActiveModal('capture');
    try {
      const blob = await renderAppraisalCardPng({
        profile,
        locale,
        video: stageMode === 'camera' ? videoRef.current : null,
        mirrored: mirroredRef.current,
        faceBox,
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
      {/* Camera Video Layer */}
      <video
        ref={videoRef}
        className={`camera-video ${stageMode === 'camera' ? 'is-visible' : ''} ${mirrored ? 'is-mirrored' : ''}`}
        playsInline
        muted
        autoPlay
      />

      {/* Deep-blue Holographic Backdrop (Idle & Demo) */}
      {stageMode !== 'camera' && (
        <div className="holo-backdrop" aria-hidden="true">
          <div className="holo-grid" />
          <div className="holo-glow" />
          {stageMode === 'demo' && faceBox && (
            <div
              className="demo-silhouette"
              style={{
                left: `${faceBox.x + faceBox.width / 2}px`,
                top: `${faceBox.y + faceBox.height / 2}px`,
                width: `${faceBox.width * 0.72}px`,
                height: `${faceBox.height * 0.84}px`,
              }}
            >
              <div className="silhouette-head" />
              <div className="silhouette-shoulders" />
            </div>
          )}
        </div>
      )}

      {/* Subtle global CRT / scan sheen */}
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
            </div>
            <p className="entry-note">{text.entryNote}</p>
          </div>
        </section>
      )}

      {/* Active Overlay (Camera or Demo) */}
      {stageMode !== 'idle' && (
        <>
          <FaceOverlay
            faceBox={faceBox}
            viewport={viewport}
            profile={profile}
            locale={locale}
            scanKey={scanKey}
            isDemo={stageMode === 'demo'}
            isSearchingFace={stageMode === 'camera' && trackerStatus === 'ready'}
          />

          {/* Compact Bottom Dock */}
          <nav className="bottom-dock" aria-label={text.hudAriaPrefix}>
            <button type="button" className="dock-btn dock-btn--primary" onClick={handleReroll}>
              <Dices size={17} />
              <span>{text.dockReroll}</span>
            </button>
            <button
              type="button"
              className="dock-btn"
              onClick={() => setActiveModal('presets')}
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
      {activeModal === 'presets' && (
        <PresetModal
          presets={getPresetProfiles(locale)}
          activeId={profile.id}
          locale={locale}
          onClose={() => setActiveModal('none')}
          onSelect={(next) => {
            applyProfile(next);
            setActiveModal('none');
          }}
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
        />
      )}
      {activeModal === 'capture' && (
        <CaptureModal
          locale={locale}
          profileName={profile.name}
          blob={captureBlob}
          loading={captureLoading}
          error={captureError}
          onClose={() => setActiveModal('none')}
        />
      )}
    </main>
  );
}
export default App;
