import { useEffect, useRef, useState } from 'react';
import { PlayCircle, Volume2, VolumeX } from 'lucide-react';
import { FIRM_INFO } from '../data/firmData';
import { assetUrl } from '../utils/assetUrl';

export default function AutoPlayVideo() {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const inViewRef = useRef(false);
  const userPausedRef = useRef(false);
  const programmaticPauseRef = useRef(false);

  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inViewRef.current = entry.isIntersecting;
          if (entry.isIntersecting) {
            if (!userPausedRef.current && video.paused) {
              video.play().catch(() => {});
            }
          } else if (!video.paused) {
            programmaticPauseRef.current = true;
            video.pause();
          }
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const handlePause = () => {
    if (programmaticPauseRef.current) {
      programmaticPauseRef.current = false;
      return;
    }
    if (inViewRef.current) {
      userPausedRef.current = true;
    }
  };

  const handlePlay = () => {
    userPausedRef.current = false;
  };

  const toggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
      if (video.paused) {
        video.play().catch(() => {});
      }
    }
  };

  return (
    <div className="video-player-shell" ref={containerRef}>
      <div style={{ position: 'relative' }}>
        <video
          ref={videoRef}
          controls
          playsInline
          loop
          muted={muted}
          preload="auto"
          poster={assetUrl(FIRM_INFO.heroImage)}
          aria-label="MIT Counsel firm introduction film"
          onPause={handlePause}
          onPlay={handlePlay}
        >
          <source src={assetUrl(FIRM_INFO.videoUrl)} type="video/mp4" />
          Your browser does not support HTML5 video playback.
        </video>

        <button
          type="button"
          className="video-sound-pill"
          aria-label={muted ? 'Unmute firm film audio' : 'Mute firm film audio'}
          onClick={toggleMute}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          <span>{muted ? 'Unmute' : 'Sound On'}</span>
        </button>
      </div>

      <div className="video-meta-bar">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <PlayCircle size={15} color="#ca3636" />
          MIT Counsel · Firm Introduction Film (0:56)
        </span>
        <span>Ho Chi Minh City, Vietnam</span>
      </div>
    </div>
  );
}
