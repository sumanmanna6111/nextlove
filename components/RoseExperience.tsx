'use client';

import { useEffect, useRef, useState } from 'react';
import { CONFIG } from '@/lib/config';
import { mountRoseScene, type RoseSceneController } from '@/lib/roseScene';

export default function RoseExperience() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<RoseSceneController | null>(null);

  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [muted, setMuted] = useState(false);
  const [orbitUnlocked, setOrbitUnlocked] = useState(false);
  const [proposalVisible, setProposalVisible] = useState(false);
  const [finalVisible, setFinalVisible] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    document.documentElement.style.setProperty('--bg-top', CONFIG.colors.backgroundTop);
    document.documentElement.style.setProperty('--bg-bottom', CONFIG.colors.backgroundBottom);
    document.documentElement.style.setProperty('--accent', CONFIG.colors.accent);

    const controller = mountRoseScene(canvas, {
      onReady: (opts) => {
        setReducedMotion(opts.reducedMotion);
        setReady(true);
        if (opts.autoStarted) setStarted(true);
        if (opts.showProposal) setProposalVisible(true);
        if (opts.showFinal) setFinalVisible(true);
        if (opts.orbitUnlocked) setOrbitUnlocked(true);
      },
      onShowProposal: () => setProposalVisible(true),
      onShowFinal: () => setFinalVisible(true),
      onUnlockOrbit: () => setOrbitUnlocked(true),
      onWebGLFail: () => setWebglFailed(true),
    });

    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const handleStart = async () => {
    if (!ready || started) return;
    setStarted(true);
    await controllerRef.current?.start();
  };

  const handleReplay = () => {
    setProposalVisible(false);
    setFinalVisible(false);
    setOrbitUnlocked(false);
    controllerRef.current?.replay();
  };

  const handleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      controllerRef.current?.setMuted(next);
      return next;
    });
  };

  const handleAccept = () => {
    setProposalVisible(false);
    controllerRef.current?.accept();
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        id="stage"
        className={orbitUnlocked ? 'interactive' : undefined}
        style={webglFailed ? { display: 'none' } : undefined}
        aria-label="Interactive 3D rose and proposal couple made with love"
      />
      <div className="vignette" aria-hidden="true" />

      <div id="orbitHint" className={`orbit-hint${orbitUnlocked ? ' visible' : ''}`} aria-live="polite">
        22,000 × “I love you” · 117 languages · Drag to rotate
      </div>

      <div
        id="hudControls"
        className={`hud-controls${started ? ' visible' : ''}`}
        role="group"
        aria-label="Playback controls"
      >
        <button
          id="replayBtn"
          className="icon-btn"
          type="button"
          aria-label="Replay experience"
          onClick={handleReplay}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          <span className="btn-label">Replay</span>
        </button>

        <button
          id="muteBtn"
          className="icon-btn"
          type="button"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          aria-pressed={muted}
          onClick={handleMute}
        >
          {muted ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              <path d="M18.8 5.8a9 9 0 0 1 0 12.4" />
            </svg>
          )}
          <span className="btn-label">{muted ? 'Muted' : 'Sound'}</span>
        </button>
      </div>

      <div
        id="startOverlay"
        className={`start-overlay${started || webglFailed ? ' hidden' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="startTitle"
      >
        <h1 id="startTitle" className="start-title">
          A Rose Written for You
        </h1>
        <p id="startSub" className="start-sub">
          For {CONFIG.partnerName} — 22,000 “I love you”s in 117 languages, woven into a single rose.
        </p>
        <button
          id="startBtn"
          className="start-btn"
          type="button"
          disabled={!ready}
          onClick={handleStart}
        >
          {ready ? 'Tap to Begin' : 'Preparing...'}
        </button>
        <p id="startNote" className="start-note">
          {reducedMotion
            ? 'Tap to begin · Reduced motion enabled'
            : 'Tap to begin · Best experienced with sound'}
        </p>
      </div>

      <div className="story-overlay">
        <div
          id="proposalPanel"
          className={`proposal-panel${proposalVisible ? ' visible' : ''}`}
          aria-live="polite"
        >
          <h2 id="partnerNameEl" className="partner-name">
            {CONFIG.partnerName}
          </h2>
          <p id="proposalTextEl" className="proposal-text">
            {CONFIG.proposalText}
          </p>
          <div className="btn-row">
            <button id="yesBtn" className="primary-btn" type="button" onClick={handleAccept}>
              Yes
            </button>
            <button id="ofCourseBtn" className="secondary-btn" type="button" onClick={handleAccept}>
              Of course, yes
            </button>
          </div>
        </div>

        <div
          id="finalPanel"
          className={`final-panel${finalVisible ? ' visible' : ''}`}
          aria-live="polite"
        >
          <p id="finalMessageEl" className="final-message">
            {CONFIG.finalMessage}
          </p>
          {CONFIG.yourName ? (
            <p id="finalSignatureEl" className="final-signature">
              — {CONFIG.yourName}
            </p>
          ) : null}
        </div>
      </div>

      <div
        id="webglFallback"
        className={`webgl-fallback${webglFailed ? ' visible' : ''}`}
        role="alert"
      >
        <div className="fallback-rose" aria-hidden="true">
          🌹
        </div>
        <h1>{CONFIG.partnerName}</h1>
        <p>{CONFIG.proposalText}</p>
        {CONFIG.yourName ? <p>— {CONFIG.yourName}</p> : null}
        <p className="fallback-note">
          Your browser or device does not support WebGL 3D rendering, so the animated character rose cannot be shown here.
        </p>
      </div>
    </>
  );
}
