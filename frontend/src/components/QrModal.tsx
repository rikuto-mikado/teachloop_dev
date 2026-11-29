import { Copy, Maximize2, Minimize2 } from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import { formatRoomCode } from '@/features/host/logic';
import { hostCopy } from '@/features/host/copy';
import { cn } from '@/lib/cn';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { commonCopy } from '@/lib/commonCopy';

/** QR + huge room code + invite URL, with a full-screen projection mode (CLAUDE.md §2.3, §8.4). */
export function QrModal({
  open,
  onClose,
  roomCode,
  url,
  onCopy,
}: {
  open: boolean;
  onClose: () => void;
  roomCode: string;
  url: string;
  onCopy: () => void;
}) {
  const c = hostCopy.qr;
  const [projection, setProjection] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Leave projection mode whenever the modal closes or the browser exits fullscreen.
  useEffect(() => {
    if (!open) return;
    const onFs = () => {
      if (!document.fullscreenElement) setProjection(false);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, [open]);

  const close = () => {
    setProjection(false);
    onClose();
  };

  const toggleProjection = () => {
    const next = !projection;
    setProjection(next);
    const panel = panelRef.current;
    if (next && panel?.requestFullscreen) void panel.requestFullscreen().catch(() => undefined);
    if (!next && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={
        <span className="flex items-center gap-2">
          <Glyph name="phoneQr" className="size-6 text-brand" />
          {c.title}
        </span>
      }
      size={projection ? 'full' : 'md'}
      panelRef={panelRef}
      className={cn(projection && 'max-h-none')}
      footer={
        <>
          <Button
            variant="secondary"
            icon={<Copy className="size-4" aria-hidden="true" />}
            onClick={onCopy}
          >
            {c.copy}
          </Button>
          <Button
            variant="secondary"
            icon={
              projection ? (
                <Minimize2 className="size-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="size-4" aria-hidden="true" />
              )
            }
            onClick={toggleProjection}
          >
            {projection ? c.exitProjection : c.projection}
          </Button>
          <Button variant="dark" onClick={close}>
            {c.close}
          </Button>
        </>
      }
    >
      <div
        className={cn(
          'flex flex-col items-center text-center',
          projection && 'h-full justify-center gap-6 lg:flex-row lg:gap-16',
        )}
      >
        <div className="rounded-lg bg-white p-4 shadow-soft ring-1 ring-line">
          <QRCodeSVG
            value={url}
            level="M"
            marginSize={2}
            bgColor="#ffffff"
            fgColor="#0b1020"
            title={commonCopy.qrTitle(roomCode)}
            className={cn(
              'block h-auto',
              projection ? 'w-[min(70vmin,760px)]' : 'w-[min(70vmin,420px)]',
            )}
          />
        </div>
        <div
          className={cn(
            'mt-5 flex flex-col items-center',
            projection && 'lg:mt-0 lg:items-start lg:text-left',
          )}
        >
          <span className="text-sm font-bold text-muted">{hostCopy.roomCodeLabel}</span>
          <span
            className={cn(
              'tnum font-extrabold tracking-[0.06em] text-ink',
              projection ? 'text-[clamp(4rem,12vmin,9rem)] leading-none' : 'text-6xl',
            )}
          >
            {formatRoomCode(roomCode)}
          </span>
          <span
            className={cn(
              'mt-3 max-w-[420px] text-xs break-all text-muted select-all',
              projection && 'max-w-none text-[clamp(1rem,2.2vmin,1.6rem)]',
            )}
          >
            {url}
          </span>
        </div>
      </div>
    </Modal>
  );
}
