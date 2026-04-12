import { QRCodeSVG } from 'qrcode.react';
import { Button } from './ui/button';
import { Download } from 'lucide-react';

interface QRCodeGeneratorProps {
  equipmentId: string;
  equipmentName: string;
  size?: number;
  showDetails?: boolean;
}

export function QRCodeGenerator({
  equipmentId,
  equipmentName,
  size = 200,
  showDetails = false
}: QRCodeGeneratorProps) {
  const qrData = JSON.stringify({
    equipmentId,
    equipmentName,
    timestamp: new Date().toISOString(),
  });

  const handleDownload = () => {
    const svg = document.getElementById(`qr-${equipmentId}`);
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');

      const downloadLink = document.createElement('a');
      downloadLink.download = `${equipmentId}-qr.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  if (!showDetails) {
    return (
      <div className="flex justify-center">
        <QRCodeSVG
          id={`qr-${equipmentId}`}
          value={qrData}
          size={size}
          level="H"
          includeMargin={true}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleDownload}
        className="w-full"
      >
        <Download className="w-3 h-3 mr-2" />
        Download
      </Button>
    </div>
  );
}
