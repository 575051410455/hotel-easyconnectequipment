import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, ArrowLeft, Settings2, Info, Download } from 'lucide-react';
import { useRoomDetail } from '@/hooks/useRooms';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

export const Route = createFileRoute('/sticker')({
  validateSearch: z.object({
    roomId: z.coerce.number().int().positive().optional(),
  }),
  component: StickerPrintPage,
});

// EasyConnect icon centered in QR code — served from /public/icons.svg
const LOGO_DATA_URL = '/icons.svg';

type LabelHeight = '62' | '70' | '80';
type QRLevel = 'M' | 'H';

interface StickerSettings {
  labelHeight: LabelHeight;
  copies: number;
  qrLevel: QRLevel;
  showFloor: boolean;
}

// mm → px at screen 96 DPI (for preview layout only)
const mmToPx = (mm: number) => (mm / 25.4) * 96;

// ── Shared: build sticker canvas at 300 DPI ───────────────────────────────────
async function buildStickerCanvas(
  room: { roomNumber: string; floor: number; roomType: string } | null | undefined,
  _qrUrl: string,
  settings: StickerSettings,
): Promise<HTMLCanvasElement> {
  const DPI = 300;
  const M   = DPI / 25.4;              // 1 mm → pixels at 300 DPI ≈ 11.81

  const W   = Math.round(62 * M);
  const H   = Math.round(Number(settings.labelHeight) * M);
  const pad = Math.round(2 * M);

  const canvas = document.createElement('canvas');
  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  await document.fonts.ready;   // Manrope is already loaded by the page

  // ── 1. White background ──────────────────────────────────────
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // ── 2. EasyConnect logo box (navy rounded rect + inverted icon) ──────
  const logoSz = Math.round(7 * M);
  const r      = Math.round(1.5 * M);

  ctx.fillStyle = '#162839';
  ctx.beginPath();
  ctx.roundRect(pad, pad, logoSz, logoSz, r);
  ctx.fill();

  // Load + draw the EasyConnect icon on top of the navy rectangle.
  // The icon uses black paint — we render white by compositing.
  try {
    const iconImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload  = () => resolve(img);
      img.onerror = reject;
      img.src     = '/icons.svg';
    });

    // Offscreen canvas to colour-invert the black icon to white/amber
    const off = document.createElement('canvas');
    off.width  = logoSz;
    off.height = logoSz;
    const offCtx = off.getContext('2d')!;
    const iconPad = Math.round(0.5 * M);
    offCtx.drawImage(iconImg, iconPad, iconPad, logoSz - iconPad * 2, logoSz - iconPad * 2);
    // Multiply source-in with amber — turns black pixels into #fed488
    offCtx.globalCompositeOperation = 'source-in';
    offCtx.fillStyle = '#fed488';
    offCtx.fillRect(0, 0, logoSz, logoSz);

    ctx.drawImage(off, pad, pad);
  } catch {
    // Fallback: draw "AL" text if the icon fails to load
    ctx.fillStyle    = '#fed488';
    ctx.font         = `700 ${Math.round(3.5 * M)}px Manrope, Arial, sans-serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AL', pad + logoSz / 2, pad + logoSz / 2);
  }

  // ── 3. Header text ───────────────────────────────────────────
  const textX = pad + logoSz + Math.round(2 * M);

  ctx.fillStyle    = '#162839';
  ctx.font         = `700 ${Math.round(3 * M)}px Manrope, Arial, sans-serif`;
  ctx.textAlign    = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Asset Ledger', textX, pad);

  ctx.fillStyle = '#94a3b8';
  ctx.font      = `400 ${Math.round(2 * M)}px Manrope, Arial, sans-serif`;
  ctx.fillText('Grand Richmond Hotel', textX, pad + Math.round(3.5 * M));

  // ── 4. Top separator ─────────────────────────────────────────
  const headerBottom = pad + logoSz + Math.round(1.5 * M);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth   = Math.round(0.3 * M);
  ctx.beginPath();
  ctx.moveTo(pad, headerBottom);
  ctx.lineTo(W - pad, headerBottom);
  ctx.stroke();

  // ── 5. QR code — serialize live DOM SVG → canvas ─────────────
  const qrEl = document.getElementById('sticker-qr-preview');
  if (qrEl) {
    const svgData = new XMLSerializer().serializeToString(qrEl);
    const blob    = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    await new Promise<void>((resolve, reject) => {
      const img   = new Image();
      img.onload  = () => {
        const qrSize = Math.round(50 * M);
        const qrX    = Math.round((W - qrSize) / 2);
        const qrY    = headerBottom + Math.round(2 * M);
        ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
        URL.revokeObjectURL(blobUrl);
        resolve();
      };
      img.onerror = () => { URL.revokeObjectURL(blobUrl); reject(); };
      img.src     = blobUrl;
    });
  }

  // ── 6. Bottom separator ──────────────────────────────────────
  // footer = 1.5 top-pad + 9 room-num + 0.8 gap + 2.2 floor + 2 bottom
  const footerH = Math.round((1.5 + 9 + 0.8 + 2.2 + 2) * M);
  const sepY2   = H - pad - footerH;
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(pad, sepY2);
  ctx.lineTo(W - pad, sepY2);
  ctx.stroke();

  // ── 7. Room number ───────────────────────────────────────────
  const roomNumY   = sepY2 + Math.round(1.5 * M);
  ctx.fillStyle    = '#162839';
  ctx.font         = `800 ${Math.round(9 * M)}px Manrope, Arial, sans-serif`;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(room?.roomNumber ?? '—', W / 2, roomNumY);

  // ── 8. Floor / room type ─────────────────────────────────────
  if (settings.showFloor && room) {
    const floorY = roomNumY + Math.round(9 * M) + Math.round(0.8 * M);
    ctx.fillStyle    = '#64748b';
    ctx.font         = `400 ${Math.round(2.2 * M)}px Manrope, Arial, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(`Floor ${room.floor}  ·  ${room.roomType}`, W / 2, floorY);
  }

  return canvas;
}

// ── Download PNG ───────────────────────────────────────────────────────────────
async function downloadStickerPng(
  room: { roomNumber: string; floor: number; roomType: string } | null | undefined,
  qrUrl: string,
  settings: StickerSettings,
) {
  const canvas  = await buildStickerCanvas(room, qrUrl, settings);
  const a       = document.createElement('a');
  a.download    = `room-${room?.roomNumber ?? 'sticker'}-62mm-300dpi.png`;
  a.href        = canvas.toDataURL('image/png');
  a.click();
}

// ── Print in new tab — opens a clean print-ready tab and auto-triggers dialog ──
async function printInNewTab(
  room: { roomNumber: string; floor: number; roomType: string } | null | undefined,
  qrUrl: string,
  settings: StickerSettings,
) {
  const canvas    = await buildStickerCanvas(room, qrUrl, settings);
  const imgSrc    = canvas.toDataURL('image/png');
  const roomLabel = room?.roomNumber ?? 'Sticker';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Room ${roomLabel} — QR Sticker</title>
  <style>
    @page {
      size: 62mm ${settings.labelHeight}mm;
      margin: 0;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 62mm;
      height: ${settings.labelHeight}mm;
      background: #fff;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }
    img {
      display: block;
      width: 62mm;
      height: ${settings.labelHeight}mm;
    }
  </style>
</head>
<body>
  <img src="${imgSrc}" alt="Room ${roomLabel} QR Sticker" />
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 300);
    });
  </script>
</body>
</html>`;

  const blob    = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const tab     = window.open(blobUrl, '_blank');
  // Revoke the blob URL after the tab has loaded (60 s grace period)
  if (tab) setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

// ── Page component ────────────────────────────────────────────────────────────
function StickerPrintPage() {
  const { roomId } = Route.useSearch();
  const { data: room, isLoading } = useRoomDetail(roomId ?? 0);

  const [settings, setSettings] = useState<StickerSettings>({
    labelHeight: '70',
    copies: 1,
    qrLevel: 'H',
    showFloor: true,
  });
  const [isDownloading, setIsDownloading] = useState(false);
  const [isPrinting,   setIsPrinting]   = useState(false);

  const set = <K extends keyof StickerSettings>(key: K, val: StickerSettings[K]) =>
    setSettings((s) => ({ ...s, [key]: val }));

  const qrUrl = roomId
    ? `${window.location.origin}/mobile-scan?roomId=${roomId}`
    : 'https://richmond-hotel.example/scan';

  const handleDownload = async () => {
    setIsDownloading(true);
    try { await downloadStickerPng(room, qrUrl, settings); }
    finally { setIsDownloading(false); }
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    try { await printInNewTab(room, qrUrl, settings); }
    finally { setIsPrinting(false); }
  };

  const SCALE    = 2.5;
  const stickerW = mmToPx(62);
  const stickerH = mmToPx(Number(settings.labelHeight));

  return (
    <>
      {/* ── Screen UI ────────────────────────────────────────────── */}
      <div className="no-print min-h-screen" style={{ background: '#f1f5f9' }}>

        {/* Top bar */}
        <div className="bg-white border-b shadow-sm px-6 py-3 flex items-center gap-3">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link to="/rooms"><ArrowLeft className="w-4 h-4 mr-1" />Rooms</Link>
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-md shrink-0 overflow-hidden" style={{ background: '#162839' }}>
              <img src="/icons.svg" alt="EasyConnect" className="w-full h-full object-contain p-0.5 invert" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold leading-none" style={{ fontFamily: 'Manrope, sans-serif', color: '#162839' }}>
                Print QR Sticker
              </h1>
              <p className="text-[11px] text-muted-foreground">Brother QL-820NWB · DK-22205 · 62mm</p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {room && (
              <span className="text-xs text-muted-foreground hidden sm:block">
                Room <strong className="text-foreground">{room.roomNumber}</strong>
              </span>
            )}
            {/* Download PNG button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={!room || isDownloading}
            >
              <Download className="w-4 h-4" />
              {isDownloading ? 'Saving…' : 'Download PNG'}
            </Button>
            {/* Print in new tab button */}
            <Button
              onClick={handlePrint}
              disabled={!room || isPrinting}
              size="sm"
              style={{ background: '#162839' }}
            >
              <Printer className="w-4 h-4" />
              {isPrinting ? 'Opening…' : 'Print'}
            </Button>
          </div>
        </div>

        {/* Main content */}
        <div className="flex gap-6 p-6 max-w-5xl mx-auto">

          {/* ── Settings panel ─────────────────────────────────── */}
          <div className="w-64 shrink-0 space-y-4">

            <Card>
              <CardHeader className="pb-3 pt-4 px-4">
                <CardTitle className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 text-muted-foreground">
                  <Settings2 className="w-3.5 h-3.5" />Label Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Label Height</Label>
                  <Select value={settings.labelHeight} onValueChange={(v) => set('labelHeight', v as LabelHeight)}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="62">62 × 62mm — Square</SelectItem>
                      <SelectItem value="70">62 × 70mm — Standard</SelectItem>
                      <SelectItem value="80">62 × 80mm — Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Copies</Label>
                  <Select value={String(settings.copies)} onValueChange={(v) => set('copies', Number(v))}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 5, 10].map((n) => (
                        <SelectItem key={n} value={String(n)}>{n} {n === 1 ? 'copy' : 'copies'}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">QR Error Correction</Label>
                  <Select value={settings.qrLevel} onValueChange={(v) => set('qrLevel', v as QRLevel)}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="M">M — Medium (15%)</SelectItem>
                      <SelectItem value="H">H — High (30%) + Logo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Printer specs */}
            <Card>
              <CardHeader className="pb-3 pt-4 px-4">
                <CardTitle className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 text-muted-foreground">
                  <Printer className="w-3.5 h-3.5" />Printer Info
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <dl className="space-y-2.5 text-xs">
                  {([
                    ['Model',       'Brother QL-820NWB'],
                    ['Label roll',  'DK-22205'],
                    ['Label width', '62mm'],
                    ['Print area',  '58mm usable'],
                    ['Resolution',  '300 DPI'],
                    ['Cut mode',    'Auto-cut'],
                  ] as [string, string][]).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>

            {/* Download info */}
            <Card className="border-green-200 bg-green-50">
              <CardContent className="px-4 py-3">
                <div className="flex gap-2">
                  <Download className="w-3.5 h-3.5 text-green-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-green-800 space-y-1">
                    <p className="font-semibold">Download PNG</p>
                    <p className="text-green-700 leading-relaxed">
                      Exports at 300 DPI — ready to send directly to the QL-820NWB via Brother iPrint&Label app or P-touch Editor.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Print setup tips */}
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="px-4 py-3">
                <div className="flex gap-2">
                  <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-blue-800 space-y-1">
                    <p className="font-semibold">Browser print setup</p>
                    <ol className="space-y-0.5 list-decimal list-inside text-blue-700">
                      <li>Select QL-820NWB as printer</li>
                      <li>Paper size → 62mm continuous</li>
                      <li>Margins → None</li>
                      <li>Scale → 100% (actual size)</li>
                    </ol>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ── Preview panel ───────────────────────────────────── */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Preview · 62 × {settings.labelHeight}mm · {settings.copies} {settings.copies === 1 ? 'copy' : 'copies'}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                disabled={!room || isDownloading}
                className="text-xs h-7 gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {isDownloading ? 'Saving…' : 'Download PNG'}
              </Button>
            </div>

            <div
              className="bg-white rounded-xl shadow-sm border flex flex-col items-center gap-8 py-10"
              style={{ minHeight: stickerH * SCALE + 80 }}
            >
              {isLoading ? (
                <Skeleton style={{ width: stickerW * SCALE, height: stickerH * SCALE }} className="rounded" />
              ) : (
                /* Explicit-size wrapper so the parent doesn't collapse under transform */
                <div style={{ width: stickerW * SCALE, height: stickerH * SCALE, position: 'relative', flexShrink: 0 }}>
                  <div style={{ transform: `scale(${SCALE})`, transformOrigin: 'top left' }}>
                    {/* id="sticker-qr-preview" is set on the QR SVG inside for canvas download */}
                    <StickerLabel room={room ?? null} qrUrl={qrUrl} settings={settings} qrId="sticker-qr-preview" />
                  </div>
                </div>
              )}
            </div>

            {!roomId && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                No room selected — open this page from a Room Detail page to load the correct QR code.
              </p>
            )}

            {/* Download size info */}
            {room && (
              <p className="text-xs text-muted-foreground mt-3 text-center">
                PNG output: {Math.round(62 * (300 / 25.4))} × {Math.round(Number(settings.labelHeight) * (300 / 25.4))} px at 300 DPI
              </p>
            )}
          </div>
        </div>
      </div>

    </>
  );
}

// ── Sticker label (shared by preview, print, and download source) ─────────────

interface StickerProps {
  room: { roomNumber: string; floor: number; roomType: string } | null;
  qrUrl: string;
  settings: Pick<StickerSettings, 'labelHeight' | 'qrLevel' | 'showFloor'>;
  /** ID forwarded to the QR SVG element — used by the canvas download function */
  qrId?: string;
}

function StickerLabel({ room, qrUrl, settings, qrId }: StickerProps) {
  const showLogo = settings.qrLevel === 'H';

  return (
    <div
      className="sticker-border"
      style={{
        width: '62mm',
        height: `${settings.labelHeight}mm`,
        background: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        overflow: 'hidden',
        padding: '2mm',
        boxSizing: 'border-box',
        fontFamily: 'Manrope, Arial, sans-serif',
        border: '0.4mm dashed #cbd5e1',  // screen only, removed at print via CSS
      }}
    >
      {/* ── Header ─────────────────────────────── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '2mm',
        width: '100%',
        paddingBottom: '1.5mm',
        borderBottom: '0.3mm solid #e2e8f0',
        marginBottom: '2mm',
        flexShrink: 0,
      }}>
        {/* EasyConnect logo badge */}
        <div style={{
          width: '7mm', height: '7mm',
          background: '#162839', borderRadius: '1.5mm',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
          overflow: 'hidden',
        }}>
          <img
            src="/icons.svg"
            alt="EasyConnect"
            style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '0.5mm', filter: 'invert(1)' }}
          />
        </div>
        {/* Hotel name */}
        <div style={{ lineHeight: 1.25 }}>
          <div style={{ fontSize: '3mm', fontWeight: 700, color: '#162839' }}>Asset Ledger</div>
          <div style={{ fontSize: '2mm', color: '#94a3b8' }}>Grand Richmond Hotel</div>
        </div>
      </div>

      {/* ── QR code ────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
        <div style={{ width: '52mm', height: '52mm' }}>
          <QRCodeSVG
            id={qrId}
            value={qrUrl}
            size={200}
            level={settings.qrLevel}
            bgColor="#ffffff"
            fgColor="#162839"
            style={{ display: 'block', width: '100%', height: 'auto' }}
            imageSettings={showLogo ? { src: LOGO_DATA_URL, height: 36, width: 36, excavate: true } : undefined}
          />
        </div>
      </div>

      {/* ── Room number ────────────────────────── */}
      <div style={{
        textAlign: 'center',
        flexShrink: 0,
        width: '100%',
        borderTop: '0.3mm solid #e2e8f0',
        paddingTop: '1.5mm',
        marginTop: '1.5mm',
      }}>
        <div style={{ fontSize: '9mm', fontWeight: 800, color: '#162839', lineHeight: 1, letterSpacing: '-0.3mm' }}>
          {room ? room.roomNumber : '—'}
        </div>
        {settings.showFloor && room && (
          <div style={{ fontSize: '2.2mm', color: '#64748b', marginTop: '0.8mm', letterSpacing: '0.1mm' }}>
            Floor {room.floor}&nbsp;&nbsp;·&nbsp;&nbsp;{room.roomType}
          </div>
        )}
      </div>
    </div>
  );
}
