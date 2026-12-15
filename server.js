// Zero-dependency local development server for GPPMS
// Serves static ES modules, CSS, and HTML with appropriate MIME types

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'text/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=UTF-8'
};

// Helper: Format Ghana phone number to international E.164
function formatGhanaPhone(phone) {
  let cleaned = String(phone).replace(/[^\d+]/g, '');
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return '+233' + cleaned.substring(1);
  }
  if (!cleaned.startsWith('+') && cleaned.startsWith('233')) {
    return '+' + cleaned;
  }
  return cleaned;
}

// Helper: Detect telecom network in Ghana
function detectGhanaNetwork(phone) {
  const p = formatGhanaPhone(phone);
  if (p.startsWith('+23354') || p.startsWith('+23355') || p.startsWith('+23359') || p.startsWith('+23324')) {
    return 'MTN Ghana';
  }
  if (p.startsWith('+23320') || p.startsWith('+23350')) {
    return 'Telecel Ghana';
  }
  if (p.startsWith('+23327') || p.startsWith('+23357') || p.startsWith('+23326')) {
    return 'AT (AirtelTigo) Ghana';
  }
  return 'Cellular Network';
}

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // API Endpoint: /api/send-sms
  if (req.url === '/api/send-sms' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const recipients = payload.recipients || [];
        const messageText = payload.message || '';
        const provider = payload.provider || 'sandbox';
        const apiKey = payload.apiKey || '';
        const senderId = payload.senderId || 'GPPMS';

        console.log(`\n================= [GPPMS SMS GATEWAY DISPATCH] =================`);
        console.log(`Provider: ${provider.toUpperCase()}`);
        console.log(`Sender ID: ${senderId}`);
        console.log(`Message: "${messageText}"`);
        console.log(`Recipients Count: ${recipients.length}`);

        const results = [];

        let gatewayStatus = 'Simulated';
        let gatewayResponse = null;
        let gatewayError = null;

        // Real dispatch via mNotify Ghana API
        if (provider === 'mnotify' && apiKey) {
          try {
            const phoneList = recipients.map(r => formatGhanaPhone(r.phone || r).replace('+', ''));
            const mnotifyData = JSON.stringify({
              recipient: phoneList,
              sender: senderId || 'GPPMS',
              message: messageText,
              is_schedule: false
            });

            await new Promise((resolve) => {
              const reqApi = https.request(`https://api.mnotify.com/api/sms/quick?key=${encodeURIComponent(apiKey)}`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Content-Length': Buffer.byteLength(mnotifyData)
                }
              }, (apiRes) => {
                let resData = '';
                apiRes.on('data', chunk => resData += chunk);
                apiRes.on('end', () => {
                  console.log('mNotify Response:', resData);
                  try { gatewayResponse = JSON.parse(resData); } catch(e) { gatewayResponse = { raw: resData }; }
                  if (gatewayResponse.status === 'success' || gatewayResponse.code === '200' || gatewayResponse.code === 200) {
                    gatewayStatus = 'Delivered';
                  } else {
                    gatewayStatus = 'Failed';
                    gatewayError = gatewayResponse.message || 'mNotify delivery rejected';
                  }
                  resolve(resData);
                });
              });
              reqApi.on('error', err => {
                console.error('mNotify Error:', err);
                gatewayStatus = 'Failed';
                gatewayError = err.message;
                resolve(null);
              });
              reqApi.write(mnotifyData);
              reqApi.end();
            });
          } catch (e) {
            console.error('mNotify invocation failed:', e);
            gatewayStatus = 'Failed';
            gatewayError = e.message;
          }
        }

        // Real dispatch via Arkesel Ghana API
        if (provider === 'arkesel' && apiKey) {
          try {
            const phoneList = recipients.map(r => formatGhanaPhone(r.phone || r).replace('+', ''));
            const arkeselData = JSON.stringify({
              sender: senderId || 'GPPMS',
              message: messageText,
              recipients: phoneList
            });

            await new Promise((resolve) => {
              const reqApi = https.request('https://sms.arkesel.com/api/v2/sms/send', {
                method: 'POST',
                headers: {
                  'api-key': apiKey,
                  'Content-Type': 'application/json',
                  'Content-Length': Buffer.byteLength(arkeselData)
                }
              }, (apiRes) => {
                let resData = '';
                apiRes.on('data', chunk => resData += chunk);
                apiRes.on('end', () => {
                  console.log('Arkesel Response:', resData);
                  try { gatewayResponse = JSON.parse(resData); } catch(e) { gatewayResponse = { raw: resData }; }
                  if (gatewayResponse.status === 'success' || gatewayResponse.code === '100' || gatewayResponse.code === 100) {
                    gatewayStatus = 'Delivered';
                  } else {
                    gatewayStatus = 'Failed';
                    gatewayError = gatewayResponse.message || (gatewayResponse.code === '102' ? 'Authentication Failed (Code 102)' : 'Arkesel delivery error');
                  }
                  resolve(resData);
                });
              });
              reqApi.on('error', err => {
                console.error('Arkesel Error:', err);
                gatewayStatus = 'Failed';
                gatewayError = err.message;
                resolve(null);
              });
              reqApi.write(arkeselData);
              reqApi.end();
            });
          } catch (e) {
            console.error('Arkesel invocation failed:', e);
            gatewayStatus = 'Failed';
            gatewayError = e.message;
          }
        }

        for (const recipient of recipients) {
          const rawPhone = recipient.phone || recipient;
          const name = recipient.name || 'Member';
          const formattedPhone = formatGhanaPhone(rawPhone);
          const network = detectGhanaNetwork(rawPhone);
          const messageId = 'SMS_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6).toUpperCase();

          const finalStatus = (provider === 'sandbox')
            ? 'Simulated (Sandbox)'
            : (gatewayStatus === 'Delivered' ? 'Delivered' : `Failed: ${gatewayError || 'Not dispatched'}`);

          console.log(` -> Dispatched to: ${name} (${formattedPhone}) via ${network} | Status: ${finalStatus} | ID: ${messageId}`);

          results.push({
            name,
            phone: rawPhone,
            formattedPhone,
            network,
            status: finalStatus,
            deliveredToCarrier: (gatewayStatus === 'Delivered'),
            messageId,
            timestamp: new Date().toISOString()
          });
        }
        console.log(`=================================================================\n`);

        const isRealSuccess = (provider === 'sandbox') || (gatewayStatus === 'Delivered');

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: isRealSuccess,
          provider,
          gatewayStatus,
          gatewayError,
          gatewayResponse,
          message: messageText,
          senderId,
          totalSent: results.length,
          results
        }));
      } catch (err) {
        console.error('SMS API Error:', err);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  let reqPath = decodeURI(req.url.split('?')[0]);
  if (reqPath === '/' || reqPath === '') {
    reqPath = '/index.html';
  }

  let filePath = path.join(ROOT_DIR, reqPath);

  // Security check: ensure path is within root
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback for SPA routing to index.html
      filePath = path.join(ROOT_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error: ' + readErr.message);
        return;
      }

      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(content);
    });
  });
});

server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`  GPPMS Web Application v2.0 is running!`);
  console.log(`  Local Server URL: http://localhost:${PORT}`);
  console.log(`  IP Server URL:    http://127.0.0.1:${PORT}`);
  console.log(`====================================================`);
});
