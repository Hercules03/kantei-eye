import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Dices,
  FlipHorizontal2,
  FileJson2,
  ListChecks,
  Sparkles,
  SwitchCamera,
  Users,
  Eye,
} from 'lucide-react';
import { FaceOverlay } from './components/FaceOverlay';
import { ImportModal } from './components/ImportModal';
import { PresetModal } from './components/PresetModal';
import { QuizModal } from './components/QuizModal';
import { PRESET_PROFILES, rollRandomProfile } from './data/providers';
import type { AppraisalProfile } from './data/types';
import {
  getFaceDetector,
  pickPrimaryFace,
  smoothBox,
  type ScreenBox,
} from './lib/faceTracker';

type StageMode = 'idle' | 'demo' | 'camera';
type ActiveModal = 'none' | 'presets' | 'quiz' | 'import';

export function App() {
  const [stageMode, setStageMode] = useState<StageMode>('idle');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrored, setMirrored] = useState(true);
  const [profile, setProfile] = useState<AppraisalProfile>(PRESET_PROFILES[0]);
  const [scanKey, setScanKey] = useState<string>(PRESET_PROFILES[0].id);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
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
        setCameraError(
          '瀏覽器未能開啟鏡頭。手機測試請用 HTTPS（npm run dev:mobile）並喺 Safari/Chrome 授權鏡頭。',
        );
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
          setCameraError('鏡頭權限被拒絕。請喺瀏覽器設定允許鏡頭，或者先玩「演示模式 Demo」。');
        } else {
          setCameraError('暫時搵唔到可用鏡頭，你可以直接玩「演示模式 Demo」。');
        }
        setStageMode('idle');
      }
    },
    [stopCamera],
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
        : Math.min(180, Math.round(w * 0.44), Math.max(120, Math.round(h * 0.21)));
      const swayX = reducedMotion ? 0 : Math.sin(t * 0.72) * (isWide ? 24 : 14);
      const swayY = reducedMotion ? 0 : Math.cos(t * 0.54) * (isWide ? 14 : 6);
      const baseX = isWide ? w * 0.29 - boxSize / 2 : w * 0.5 - boxSize / 2;
      const baseY = isWide
        ? h * 0.46 - boxSize / 2
        : Math.max(76, Math.min(h * 0.2 - boxSize / 2, h - 560 - boxSize * 1.12));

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
    applyProfile(rollRandomProfile());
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
      <header className="top-bar">
        <div className="brand-mark">
          <Eye size={18} strokeWidth={2.2} className="brand-icon" />
          <span className="brand-zh">鑑定眼</span>
          <span className="brand-en">Appraisal Eye</span>
        </div>

        <div className="top-actions">
          {stageMode === 'camera' && (
            <>
              <span
                className={`status-pill ${
                  trackerStatus === 'ready' ? 'is-live' : trackerStatus === 'error' ? 'is-error' : ''
                }`}
              >
                <i className="status-dot" aria-hidden="true" />
                {trackerStatus === 'loading'
                  ? '載入模型'
                  : trackerStatus === 'error'
                    ? '模型離線'
                    : 'LIVE'}
              </span>
              <button
                type="button"
                className="top-btn"
                onClick={() => setMirrored((m) => !m)}
                aria-label="切換鏡像"
                title="Mirror / 鏡像"
              >
                <FlipHorizontal2 size={16} />
              </button>
              <button
                type="button"
                className="top-btn"
                onClick={handleFlipCamera}
                aria-label="切換前後鏡頭"
                title="Switch camera / 切換鏡頭"
              >
                <SwitchCamera size={16} />
              </button>
              <button type="button" className="top-btn top-btn--text" onClick={handleEnterDemo}>
                Demo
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
              開鏡頭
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
            <h1 className="entry-title">鑑定眼 Appraisal Eye</h1>
            <p className="entry-desc">
              跟住人面飄浮嘅深藍全息鑑定面板 — 今日係娛樂 prototype，未來可直接駁入 CV、GitHub 或團隊 skill matrix。
            </p>
            {cameraError && <p className="form-error">{cameraError}</p>}
            <div className="entry-actions">
              <button
                type="button"
                className="btn-primary btn-lg"
                onClick={() => void startCamera(facingMode)}
              >
                <Camera size={18} />
                開啟鑑定鏡頭
              </button>
              <button type="button" className="btn-secondary btn-lg" onClick={handleEnterDemo}>
                <Sparkles size={17} />
                先玩演示 Demo
              </button>
            </div>
            <p className="entry-note">
              純本地人面定位 · 唔會儲存或上傳相片 · 亦唔會靠樣貌推斷真實性格
            </p>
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
            scanKey={scanKey}
            isDemo={stageMode === 'demo'}
            isSearchingFace={stageMode === 'camera' && trackerStatus === 'ready'}
          />

          {/* Compact Bottom Dock */}
          <nav className="bottom-dock" aria-label="鑑定模式">
            <button type="button" className="dock-btn dock-btn--primary" onClick={handleReroll}>
              <Dices size={17} />
              <span>再鑑定</span>
            </button>
            <button
              type="button"
              className="dock-btn"
              onClick={() => setActiveModal('presets')}
            >
              <Users size={17} />
              <span>預設</span>
            </button>
            <button type="button" className="dock-btn" onClick={() => setActiveModal('quiz')}>
              <ListChecks size={17} />
              <span>4題測驗</span>
            </button>
            <button type="button" className="dock-btn" onClick={() => setActiveModal('import')}>
              <FileJson2 size={17} />
              <span>匯入</span>
            </button>
          </nav>
        </>
      )}

      {/* Modals */}
      {activeModal === 'presets' && (
        <PresetModal
          presets={PRESET_PROFILES}
          activeId={profile.id}
          onClose={() => setActiveModal('none')}
          onSelect={(next) => {
            applyProfile(next);
            setActiveModal('none');
          }}
        />
      )}
      {activeModal === 'quiz' && (
        <QuizModal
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
          onClose={() => setActiveModal('none')}
          onApply={(next) => {
            applyProfile(next);
            setActiveModal('none');
          }}
        />
      )}
    </main>
  );
}
export default App;
