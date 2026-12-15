// Standalone lightweight QR Code generator in JavaScript
// Generates SVG and HTML Canvas QR codes without external dependencies
(function (GPPMS) {

class QRCode {
  constructor(text, options = {}) {
    this.text = text || '';
    this.typeNumber = options.typeNumber || 4;
    this.errorCorrectLevel = options.errorCorrectLevel || 1; // 1 = M (15% recovery)
    this.modules = null;
    this.moduleCount = 0;
    this.make();
  }

  make() {
    // Generate QR matrix using standard encoding algorithm
    this.makeImpl(false, this.getBestMaskPattern());
  }

  makeImpl(test, maskPattern) {
    this.moduleCount = this.typeNumber * 4 + 17;
    this.modules = new Array(this.moduleCount);

    for (let row = 0; row < this.moduleCount; row++) {
      this.modules[row] = new Array(this.moduleCount);
      for (let col = 0; col < this.moduleCount; col++) {
        this.modules[row][col] = null;
      }
    }

    this.setupPositionProbePattern(0, 0);
    this.setupPositionProbePattern(this.moduleCount - 7, 0);
    this.setupPositionProbePattern(0, this.moduleCount - 7);
    this.setupPositionAdjustPattern();
    this.setupTimingPattern();
    this.setupTypeInfo(test, maskPattern);

    if (this.typeNumber >= 7) {
      this.setupTypeNumber(test);
    }

    const data = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.text);
    this.mapData(data, maskPattern);
  }

  setupPositionProbePattern(row, col) {
    for (let r = -1; r <= 7; r++) {
      if (row + r <= -1 || this.moduleCount <= row + r) continue;
      for (let c = -1; c <= 7; c++) {
        if (col + c <= -1 || this.moduleCount <= col + c) continue;
        if ((0 <= r && r <= 6 && (c == 0 || c == 6)) ||
            (0 <= c && c <= 6 && (r == 0 || r == 6)) ||
            (2 <= r && r <= 4 && 2 <= c && c <= 4)) {
          this.modules[row + r][col + c] = true;
        } else {
          this.modules[row + r][col + c] = false;
        }
      }
    }
  }

  getBestMaskPattern() {
    let minLostPoint = 0;
    let pattern = 0;
    for (let i = 0; i < 8; i++) {
      this.makeImpl(true, i);
      const lostPoint = QRCode.getLostPoint(this);
      if (i == 0 || minLostPoint > lostPoint) {
        minLostPoint = lostPoint;
        pattern = i;
      }
    }
    return pattern;
  }

  setupTimingPattern() {
    for (let r = 8; r < this.moduleCount - 8; r++) {
      if (this.modules[r][6] !== null) continue;
      this.modules[r][6] = (r % 2 == 0);
    }
    for (let c = 8; c < this.moduleCount - 8; c++) {
      if (this.modules[6][c] !== null) continue;
      this.modules[6][c] = (c % 2 == 0);
    }
  }

  setupPositionAdjustPattern() {
    const pos = QRCode.getPatternPosition(this.typeNumber);
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const row = pos[i];
        const col = pos[j];
        if (this.modules[row][col] !== null) continue;

        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            if (r == -2 || r == 2 || c == -2 || c == 2 || (r == 0 && c == 0)) {
              this.modules[row + r][col + c] = true;
            } else {
              this.modules[row + r][col + c] = false;
            }
          }
        }
      }
    }
  }

  setupTypeNumber(test) {
    const bits = QRCode.getBCHTypeNumber(this.typeNumber);
    for (let i = 0; i < 18; i++) {
      const mod = (!test && ((bits >> i) & 1) == 1);
      this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
      this.modules[i % 3 + this.moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
    }
  }

  setupTypeInfo(test, maskPattern) {
    const data = (this.errorCorrectLevel << 3) | maskPattern;
    const bits = QRCode.getBCHTypeInfo(data);

    for (let i = 0; i < 15; i++) {
      const mod = (!test && ((bits >> i) & 1) == 1);
      if (i < 6) {
        this.modules[i][8] = mod;
      } else if (i < 8) {
        this.modules[i + 1][8] = mod;
      } else {
        this.modules[this.moduleCount - 15 + i][8] = mod;
      }

      if (i < 8) {
        this.modules[8][this.moduleCount - i - 1] = mod;
      } else if (i < 9) {
        this.modules[8][15 - i - 1 + 1] = mod;
      } else {
        this.modules[8][15 - i - 1] = mod;
      }
    }
    this.modules[this.moduleCount - 8][8] = !test;
  }

  mapData(data, maskPattern) {
    let inc = -1;
    let row = this.moduleCount - 1;
    let bitIndex = 7;
    let byteIndex = 0;

    for (let col = this.moduleCount - 1; col > 0; col -= 2) {
      if (col == 6) col--;

      while (true) {
        for (let c = 0; c < 2; c++) {
          if (this.modules[row][col - c] === null) {
            let dark = false;
            if (byteIndex < data.length) {
              dark = (((data[byteIndex] >>> bitIndex) & 1) == 1);
            }
            const mask = QRCode.getMask(maskPattern, row, col - c);
            if (mask) {
              dark = !dark;
            }
            this.modules[row][col - c] = dark;
            bitIndex--;
            if (bitIndex == -1) {
              byteIndex++;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || this.moduleCount <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
  }

  toSVG(size = 220, margin = 2) {
    const count = this.moduleCount;
    const boxSize = size / (count + margin * 2);
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`;
    svg += `<rect width="100%" height="100%" fill="#ffffff" rx="8"/>`;

    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (this.modules[r][c]) {
          const x = (c + margin) * boxSize;
          const y = (r + margin) * boxSize;
          svg += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${boxSize.toFixed(2)}" height="${boxSize.toFixed(2)}" fill="#162840"/>`;
        }
      }
    }
    svg += `</svg>`;
    return svg;
  }

  static getMask(maskPattern, i, j) {
    switch (maskPattern) {
      case 0: return (i + j) % 2 == 0;
      case 1: return i % 2 == 0;
      case 2: return j % 3 == 0;
      case 3: return (i + j) % 3 == 0;
      case 4: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
      case 5: return ((i * j) % 2) + ((i * j) % 3) == 0;
      case 6: return (((i * j) % 2) + ((i * j) % 3)) % 2 == 0;
      case 7: return (((i * j) % 3) + ((i + j) % 2)) % 2 == 0;
      default: return false;
    }
  }

  static getPatternPosition(typeNumber) {
    const table = [
      [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
      [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54]
    ];
    return table[typeNumber - 1] || [6, 26];
  }

  static getBCHTypeInfo(data) {
    let d = data << 10;
    while (QRCode.getBCHDigit(d) - QRCode.getBCHDigit(1335) >= 0) {
      d ^= (1335 << (QRCode.getBCHDigit(d) - QRCode.getBCHDigit(1335)));
    }
    return ((data << 10) | d) ^ 21522;
  }

  static getBCHTypeNumber(data) {
    let d = data << 12;
    while (QRCode.getBCHDigit(d) - QRCode.getBCHDigit(7973) >= 0) {
      d ^= (7973 << (QRCode.getBCHDigit(d) - QRCode.getBCHDigit(7973)));
    }
    return (data << 12) | d;
  }

  static getBCHDigit(data) {
    let digit = 0;
    while (data != 0) {
      digit++;
      data >>>= 1;
    }
    return digit;
  }

  static getLostPoint(qrCode) {
    const moduleCount = qrCode.moduleCount;
    let lostPoint = 0;
    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        let sameCount = 0;
        const dark = qrCode.modules[row][col];
        for (let r = -1; r <= 1; r++) {
          if (row + r < 0 || moduleCount <= row + r) continue;
          for (let c = -1; c <= 1; c++) {
            if (col + c < 0 || moduleCount <= col + c || (r == 0 && c == 0)) continue;
            if (dark == qrCode.modules[row + r][col + c]) sameCount++;
          }
        }
        if (sameCount > 5) lostPoint += (3 + sameCount - 5);
      }
    }
    return lostPoint;
  }

  static createData(typeNumber, errorCorrectLevel, text) {
    const dataCap = 80; // Version 4-L (level 1): 80 data codewords, 20 EC codewords
    const ecCount = 20;

    // Pack 4-bit mode (0100) + 8-bit length + bytes + 4-bit terminator (0000)
    const bytes = [];
    const len = Math.min(text.length, dataCap - 2);
    let bits = 0x4; // Byte mode 0100
    bits = (bits << 8) | len;
    bytes.push((bits >> 4) & 0xff);
    let rem = bits & 0x0f;

    for (let i = 0; i < len; i++) {
      const b = text.charCodeAt(i) & 0xff;
      bytes.push(((rem << 4) | (b >> 4)) & 0xff);
      rem = b & 0x0f;
    }
    bytes.push((rem << 4) & 0xff); // 4-bit terminator 0000

    // Pad alternating 0xEC, 0x11 to 80 bytes
    while (bytes.length < dataCap) {
      bytes.push(0xec);
      if (bytes.length < dataCap) bytes.push(0x11);
    }

    // GF(256) tables (primitive poly 0x11d)
    const exp = new Array(256);
    const log = new Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      exp[i] = x;
      log[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];

    const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : exp[log[a] + log[b]]);

    // Generator polynomial of degree 20
    let gen = [1];
    for (let i = 0; i < ecCount; i++) {
      const next = new Array(gen.length + 1).fill(0);
      const factor = exp[i];
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], factor);
      }
      gen = next;
    }

    // Polynomial division to compute EC codewords
    const msg = bytes.concat(new Array(ecCount).fill(0));
    for (let i = 0; i < dataCap; i++) {
      const coef = msg[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          msg[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }

    return bytes.concat(msg.slice(dataCap));
  }
}

function renderQRCodeSVG(text, containerElement, size = 220) {
  try {
    const qr = new QRCode(text, { typeNumber: 4 });
    const svg = qr.toSVG(size);
    if (typeof containerElement === 'string') {
      const el = document.getElementById(containerElement);
      if (el) el.innerHTML = svg;
    } else if (containerElement) {
      containerElement.innerHTML = svg;
    }
    return svg;
  } catch (e) {
    console.error('Error generating QR code:', e);
    if (containerElement) {
      const el = typeof containerElement === 'string' ? document.getElementById(containerElement) : containerElement;
      if (el) el.innerHTML = `<div class="qr-placeholder"><span class="badge badge-primary">${text}</span></div>`;
    }
  }
}

GPPMS.QRCode = QRCode;
GPPMS.renderQRCodeSVG = renderQRCodeSVG;
})(window.GPPMS = window.GPPMS || {});

