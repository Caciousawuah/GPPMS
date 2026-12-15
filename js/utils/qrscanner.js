// Smart Camera & QR Code Scanner with Manual Entry & Selfie Capture
(function (GPPMS) {

class QRScanner {
  constructor(videoElementId, onScanSuccess, onScanError) {
    this.videoElement = document.getElementById(videoElementId);
    this.onScanSuccess = onScanSuccess;
    this.onScanError = onScanError;
    this.stream = null;
    this.scanning = false;
    this.barcodeDetector = null;

    if ('BarcodeDetector' in window) {
      try {
        this.barcodeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
      } catch (e) {
        console.warn('BarcodeDetector initialisation fallback:', e);
      }
    }
  }

  async startCamera(facingMode = 'environment') {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your browser.');
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facingMode, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });

      if (this.videoElement) {
        this.videoElement.srcObject = this.stream;
        await this.videoElement.play();
        this.scanning = true;
        this.startDetectionLoop();
      }
      return true;
    } catch (err) {
      console.warn('Camera could not be started:', err);
      if (this.onScanError) {
        this.onScanError(err.message || 'Camera permission denied or camera unavailable.');
      }
      return false;
    }
  }

  stopCamera() {
    this.scanning = false;
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
  }

  startDetectionLoop() {
    if (!this.scanning) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const scanFrame = async () => {
      if (!this.scanning || !this.videoElement || this.videoElement.readyState !== this.videoElement.HAVE_ENOUGH_DATA) {
        if (this.scanning) requestAnimationFrame(scanFrame);
        return;
      }

      if (this.barcodeDetector) {
        try {
          const barcodes = await this.barcodeDetector.detect(this.videoElement);
          if (barcodes && barcodes.length > 0) {
            const code = barcodes[0].rawValue;
            this.stopCamera();
            if (this.onScanSuccess) {
              this.onScanSuccess(code);
            }
            return;
          }
        } catch (e) {
          // ignore detection tick errors
        }
      }

      if (this.scanning) {
        requestAnimationFrame(scanFrame);
      }
    };

    requestAnimationFrame(scanFrame);
  }

  // Capture still image snapshot from the camera stream (for FR-ATT-08 selfie verification)
  captureSnapshot() {
    if (!this.videoElement || this.videoElement.readyState !== this.videoElement.HAVE_ENOUGH_DATA) {
      return null;
    }
    const canvas = document.createElement('canvas');
    canvas.width = this.videoElement.videoWidth || 320;
    canvas.height = this.videoElement.videoHeight || 240;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(this.videoElement, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  }
}

GPPMS.QRScanner = QRScanner;
})(window.GPPMS = window.GPPMS || {});

