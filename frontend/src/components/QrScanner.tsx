import { CameraOff, ScanLine } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { extractRoomCode } from '@/lib/roomCode';
import { Spinner } from './ui/Spinner';
import { commonCopy } from '@/lib/commonCopy';

interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<DetectedBarcode[]>;
}
interface BarcodeDetectorCtor {
  new (options: { formats: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

async function nativeDetector(): Promise<BarcodeDetectorLike | null> {
  const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  if (!Ctor) return null;
  try {
    const formats = (await Ctor.getSupportedFormats?.()) ?? ['qr_code'];
    return formats.includes('qr_code') ? new Ctor({ formats: ['qr_code'] }) : null;
  } catch {
    return null;
  }
}

type Phase = 'starting' | 'scanning' | 'denied' | 'unsupported';

/**
 * Camera QR scanner. Uses the native BarcodeDetector when available, otherwise lazily
 * loads @zxing/browser. The camera stream is always stopped on unmount.
 */
export function QrScanner({
  onDetected,
  onUnavailable,
}: {
  onDetected: (code: string) => void;
  onUnavailable?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [phase, setPhase] = useState<Phase>('starting');
  const [foreign, setForeign] = useState(false);
  const onDetectedRef = useRef(onDetected);
  const onUnavailableRef = useRef(onUnavailable);
  useEffect(() => {
    onDetectedRef.current = onDetected;
    onUnavailableRef.current = onUnavailable;
  });

  useEffect(() => {
    let cancelled = false;
    // Read through a function: the flag flips in the cleanup while awaits are pending.
    const isCancelled = () => cancelled;
    const video = videoRef.current;
    let stream: MediaStream | null = null;
    let frame = 0;
    let stopZxing: (() => void) | null = null;

    const handleText = (text: string): boolean => {
      const code = extractRoomCode(text);
      if (code) {
        onDetectedRef.current(code);
        return true;
      }
      setForeign(true);
      return false;
    };

    const run = async () => {
      const media = (navigator as Partial<Navigator>).mediaDevices;
      if (!media || !video) {
        setPhase('unsupported');
        onUnavailableRef.current?.();
        return;
      }
      try {
        stream = await media.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        if (!isCancelled()) {
          setPhase('denied');
          onUnavailableRef.current?.();
        }
        return;
      }
      if (isCancelled()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      if (isCancelled()) return;
      setPhase('scanning');

      const detector = await nativeDetector();
      if (detector) {
        let last = 0;
        const tick = async (time: number) => {
          if (isCancelled()) return;
          if (time - last > 180 && video.readyState >= 2) {
            last = time;
            try {
              const found = await detector.detect(video);
              for (const b of found) if (handleText(b.rawValue)) return;
            } catch {
              /* transient detection error — keep scanning */
            }
          }
          frame = requestAnimationFrame((t) => void tick(t));
        };
        frame = requestAnimationFrame((t) => void tick(t));
        return;
      }

      const { BrowserQRCodeReader } = await import('@zxing/browser');
      if (isCancelled()) return;
      const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 180 });
      const controls = await reader.decodeFromVideoElement(video, (result, _error, ctl) => {
        if (result && handleText(result.getText())) ctl.stop();
      });
      stopZxing = () => controls.stop();
      if (isCancelled()) controls.stop();
    };

    void run();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stopZxing?.();
      stream?.getTracks().forEach((t) => t.stop());
      if (video) video.srcObject = null;
    };
  }, []);

  if (phase === 'denied' || phase === 'unsupported') {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg bg-surface-2 px-5 py-8 text-center">
        <CameraOff className="size-10 text-muted" aria-hidden="true" />
        <p className="font-bold text-ink">
          {phase === 'denied'
            ? commonCopy.scanner.deniedTitle
            : commonCopy.scanner.unsupportedTitle}
        </p>
        <p className="text-sm leading-relaxed text-muted">
          {phase === 'denied' ? commonCopy.scanner.deniedBody : commonCopy.scanner.unsupportedBody}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-black">
        <video
          ref={videoRef}
          className="size-full object-cover"
          playsInline
          muted
          aria-label={commonCopy.scanner.video}
        />
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="relative size-[68%] rounded-xl shadow-[0_0_0_100vmax_rgb(0_0_0/0.45)] ring-4 ring-white/90">
            <ScanLine
              className="absolute inset-x-0 top-1/2 mx-auto size-10 -translate-y-1/2 text-white/80"
              aria-hidden="true"
            />
          </div>
        </div>
        {phase === 'starting' ? (
          <div className="absolute inset-0 grid place-items-center text-white">
            <Spinner className="text-3xl" label={commonCopy.scanner.starting} />
          </div>
        ) : null}
      </div>
      <p className="text-center text-sm text-muted" aria-live="polite">
        {foreign ? commonCopy.scanner.notOurs : commonCopy.scanner.aim}
      </p>
    </div>
  );
}
