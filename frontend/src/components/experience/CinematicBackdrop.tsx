import React, { useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const VIDEO_SOURCE = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260514_135830_bb6491d1-9b66-4aec-9722-13b4dfe3fb46.mp4';

export function CinematicBackdrop() {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  return (
    <div className="cinematic-backdrop" aria-hidden="true">
      {!reduced && !failed && (
        <video className="cinematic-video" src={VIDEO_SOURCE} autoPlay muted loop playsInline
          preload="metadata" onError={() => setFailed(true)} />
      )}
      <div className="cinematic-shade" />
      <div className="cinematic-grid" />
      <div className="cinematic-dust" />
    </div>
  );
}

