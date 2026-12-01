'use client';

import { Camera, ScanFace } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import styles from '@/app/photo-sharing/sharing.module.css';

type CameraState = 'closed' | 'opening' | 'live' | 'capturing';

export default function GuestSelfie({ disabled, onSelect }: {
  disabled: boolean;
  onSelect: (photo: Blob | undefined) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream>(null);
  const cameraRequest = useRef(0);
  const [camera, setCamera] = useState<CameraState>('closed');
  const [preview, setPreview] = useState<{ url: string; camera: boolean }>();
  const [message, setMessage] = useState('');
  const active = camera !== 'closed';

  const releaseCamera = useCallback(() => {
    cameraRequest.current += 1;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);

  const closeCamera = useCallback(() => {
    releaseCamera();
    setCamera('closed');
  }, [releaseCamera]);

  useEffect(() => {
    window.addEventListener('pagehide', closeCamera);
    return () => {
      window.removeEventListener('pagehide', closeCamera);
      releaseCamera();
    };
  }, [closeCamera, releaseCamera]);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  function selectPhoto(photo: Blob, fromCamera: boolean) {
    setPreview({ url: URL.createObjectURL(photo), camera: fromCamera });
    setMessage('Selfie ready. It will be checked when you register.');
    onSelect(photo);
  }

  async function openCamera() {
    const player = video.current;
    if (!player || active) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage('The camera is unavailable in this browser. Choose a photo instead.');
      return;
    }

    const request = ++cameraRequest.current;
    setPreview(undefined);
    onSelect(undefined);
    setCamera('opening');
    setMessage('Allow camera access when prompted.');
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      if (request !== cameraRequest.current) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = media;
      for (const track of media.getVideoTracks()) {
        track.addEventListener('ended', () => {
          if (request !== cameraRequest.current) return;
          closeCamera();
          setMessage('The camera stopped. Reopen it or choose a photo.');
        }, { once: true });
      }
      player.srcObject = media;
      await player.play();
      if (request !== cameraRequest.current) return;
      setCamera('live');
      setMessage('Center your face in the guide, look straight ahead and keep other people out of the frame.');
    } catch (error) {
      if (request !== cameraRequest.current) return;
      closeCamera();
      setMessage(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'Camera access was blocked. Allow it in your browser or choose a photo.'
        : 'The camera could not start. Try again or choose a photo.');
    }
  }

  async function capture() {
    const player = video.current;
    if (camera !== 'live' || !player?.videoWidth || !player.videoHeight) return;
    const request = cameraRequest.current;
    const side = Math.min(player.videoWidth, player.videoHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(side, 1280);
    const context = canvas.getContext('2d');
    if (!context) {
      setMessage('This browser could not capture the selfie. Choose a photo instead.');
      return;
    }

    setCamera('capturing');
    context.drawImage(player, (player.videoWidth - side) / 2, (player.videoHeight - side) / 2,
      side, side, 0, 0, canvas.width, canvas.height);
    const photo = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
    if (request !== cameraRequest.current) return;
    if (!photo) {
      setCamera('live');
      setMessage('The selfie could not be captured. Try again or choose a photo.');
      return;
    }
    closeCamera();
    selectPhoto(photo, true);
  }

  return <fieldset className={styles.stack} disabled={disabled}>
    <legend className={styles.selfieLegend}>Selfie verification</legend>
    <div className={styles.selfiePanel}>
      <div className={styles.selfieCircle}>
        <video ref={video} className={styles.selfieMirror} hidden={!active} muted playsInline aria-label="Live selfie preview" />
        {!active && (preview
          ? <img src={preview.url} className={preview.camera ? styles.selfieMirror : styles.selfieUploadPreview} alt="Your selected selfie" />
          : <ScanFace size={56} strokeWidth={1.15} aria-hidden="true" />)}
        {active && <div className={styles.selfieGuide} aria-hidden="true" />}
      </div>
      <p className={styles.selfieHint} role="status">{message || 'Use good lighting and keep your face centered in the circle.'}</p>
      <div className={styles.selfieActions}>
        {active ? <>
          <button type="button" className={styles.primary} onClick={() => void capture()} disabled={camera !== 'live'}>
            <Camera size={17} aria-hidden="true" /> Take selfie
          </button>
          <button type="button" className={styles.secondary} onClick={() => {
            closeCamera();
            setMessage('');
          }}>Close camera</button>
        </> : <button type="button" className={styles.primary} onClick={() => void openCamera()}>
          <Camera size={17} aria-hidden="true" /> {preview ? 'Take a new selfie' : 'Open camera'}
        </button>}
      </div>
      <label className={styles.selfieFile}>
        <span>Or choose a photo</span>
        <input type="file" className="field" accept="image/*" onChange={event => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          if (!file) return;
          closeCamera();
          selectPhoto(file, false);
          input.value = '';
        }} />
      </label>
    </div>
  </fieldset>;
}
