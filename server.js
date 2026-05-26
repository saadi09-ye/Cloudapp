const http = require('http');
const os = require('os');
const fs = require('fs');

let visitorCount = 0;

const html = (count, containerId, timestamp) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>CloudApp | K8s Dashboard</title>
  <link href="https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Rajdhani:wght@400;600;700&display=swap" rel="stylesheet"/>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg: #050a0e;
      --surface: #0d1b2a;
      --border: #1a3a5c;
      --accent: #00d4ff;
      --accent2: #00ff88;
      --accent3: #ff6b35;
      --text: #c9d6df;
      --muted: #4a6572;
      --glow: 0 0 20px rgba(0, 212, 255, 0.3);
    }

    body {
      background: var(--bg);
      color: var(--text);
      font-family: 'Share Tech Mono', monospace;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      overflow-x: hidden;
    }

    body::before {
      content: '';
      position: fixed;
      inset: 0;
      background:
        radial-gradient(ellipse at 20% 20%, rgba(0,212,255,0.05) 0%, transparent 50%),
        radial-gradient(ellipse at 80% 80%, rgba(0,255,136,0.04) 0%, transparent 50%);
      pointer-events: none;
    }

    .scanlines {
      position: fixed;
      inset: 0;
      background: repeating-linear-gradient(
        0deg,
        transparent,
        transparent 2px,
        rgba(0,0,0,0.15) 2px,
        rgba(0,0,0,0.15) 4px
      );
      pointer-events: none;
      z-index: 10;
    }

    .container {
      width: 100%;
      max-width: 820px;
      position: relative;
      z-index: 1;
    }

    .header {
      text-align: center;
      margin-bottom: 2.5rem;
      animation: fadeDown 0.8s ease both;
    }

    .badge {
      display: inline-block;
      background: rgba(0,212,255,0.1);
      border: 1px solid var(--accent);
      color: var(--accent);
      font-family: 'Share Tech Mono', monospace;
      font-size: 0.7rem;
      letter-spacing: 0.2em;
      padding: 0.3rem 1rem;
      border-radius: 2px;
      margin-bottom: 1rem;
      text-transform: uppercase;
    }

    h1 {
      font-family: 'Rajdhani', sans-serif;
      font-size: clamp(2rem, 5vw, 3.5rem);
      font-weight: 700;
      letter-spacing: 0.05em;
      color: #fff;
      text-shadow: 0 0 40px rgba(0,212,255,0.4);
      line-height: 1;
    }

    h1 span { color: var(--accent); }

    .subtitle {
      color: var(--muted);
      font-size: 0.8rem;
      letter-spacing: 0.15em;
      margin-top: 0.5rem;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1.2rem;
      margin-bottom: 1.5rem;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 1.4rem;
      position: relative;
      overflow: hidden;
      animation: fadeUp 0.8s ease both;
      transition: border-color 0.3s, box-shadow 0.3s;
    }

    .card:hover {
      border-color: var(--accent);
      box-shadow: var(--glow);
    }

    .card::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 2px;
      background: linear-gradient(90deg, transparent, var(--accent), transparent);
      opacity: 0;
      transition: opacity 0.3s;
    }

    .card:hover::before { opacity: 1; }

    .card:nth-child(2) { animation-delay: 0.1s; }
    .card:nth-child(3) { animation-delay: 0.2s; }

    .card-label {
      font-size: 0.65rem;
      letter-spacing: 0.2em;
      color: var(--muted);
      text-transform: uppercase;
      margin-bottom: 0.6rem;
    }

    .card-value {
      font-family: 'Share Tech Mono', monospace;
      font-size: 1rem;
      color: #fff;
      word-break: break-all;
    }

    .card-value.accent { color: var(--accent); font-size: 2rem; font-family: 'Rajdhani', sans-serif; font-weight: 700; }
    .card-value.green { color: var(--accent2); }
    .card-value.orange { color: var(--accent3); font-size: 0.85rem; }

    .card-icon {
      position: absolute;
      top: 1rem; right: 1rem;
      font-size: 1.4rem;
      opacity: 0.15;
    }

    .terminal {
      background: #020810;
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 1.2rem 1.4rem;
      animation: fadeUp 0.8s 0.35s ease both;
      margin-bottom: 1.5rem;
    }

    .terminal-bar {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 1rem;
      padding-bottom: 0.8rem;
      border-bottom: 1px solid var(--border);
    }

    .dot { width: 10px; height: 10px; border-radius: 50%; }
    .dot.r { background: #ff5f57; }
    .dot.y { background: #febc2e; }
    .dot.g { background: #28c840; }

    .term-title {
      font-size: 0.7rem;
      color: var(--muted);
      letter-spacing: 0.1em;
      margin-left: auto;
    }

    .term-line {
      font-size: 0.82rem;
      line-height: 1.8;
      color: var(--text);
    }

    .term-line .prompt { color: var(--accent2); }
    .term-line .cmd { color: var(--accent); }
    .term-line .output { color: var(--muted); }
    .term-line .val { color: #fff; }

    .status-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 0.8rem 1.4rem;
      font-size: 0.72rem;
      color: var(--muted);
      animation: fadeUp 0.8s 0.45s ease both;
    }

    .status-dot {
      display: inline-block;
      width: 7px; height: 7px;
      border-radius: 50%;
      background: var(--accent2);
      margin-right: 0.4rem;
      animation: pulse 1.5s infinite;
    }

    .cursor {
      display: inline-block;
      width: 8px; height: 1em;
      background: var(--accent);
      vertical-align: text-bottom;
      animation: blink 1s step-end infinite;
    }

    @keyframes blink { 50% { opacity: 0; } }
    @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
    @keyframes fadeDown { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: none; } }
    @keyframes fadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
  </style>
</head>
<body>
  <div class="scanlines"></div>
  <div class="container">

    <div class="header">
      <div class="badge">⬡ kubernetes · docker · aws ecr</div>
      <h1>CLOUD<span>APP</span></h1>
      <div class="subtitle">NODE.JS · CONTAINERIZED · ORCHESTRATED</div>
    </div>

    <div class="grid">
      <div class="card">
        <div class="card-icon">👁</div>
        <div class="card-label">Visitor Count</div>
        <div class="card-value accent">${count}</div>
      </div>
      <div class="card">
        <div class="card-icon">🐳</div>
        <div class="card-label">Container ID</div>
        <div class="card-value green">${containerId}</div>
      </div>
      <div class="card">
        <div class="card-icon">🕐</div>
        <div class="card-label">Server Timestamp</div>
        <div class="card-value orange">${timestamp}</div>
      </div>
    </div>

    <div class="terminal">
      <div class="terminal-bar">
        <div class="dot r"></div>
        <div class="dot y"></div>
        <div class="dot g"></div>
        <div class="term-title">kubectl — bash — 80×24</div>
      </div>
      <div class="term-line"><span class="prompt">$ </span><span class="cmd">kubectl get pods</span></div>
      <div class="term-line"><span class="output">NAME&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;READY&nbsp;&nbsp;STATUS&nbsp;&nbsp;&nbsp;RESTARTS&nbsp;&nbsp;AGE</span></div>
      <div class="term-line"><span class="val">cloudapp-deployment-xxxx &nbsp;1/1&nbsp;&nbsp;&nbsp;Running&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;2m</span></div>
      <div class="term-line">&nbsp;</div>
      <div class="term-line"><span class="prompt">$ </span><span class="cmd">kubectl get services</span></div>
      <div class="term-line"><span class="output">NAME&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;TYPE&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;CLUSTER-IP&nbsp;&nbsp;&nbsp;&nbsp;PORT(S)&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;AGE</span></div>
      <div class="term-line"><span class="val">cloudapp-svc &nbsp;&nbsp;NodePort &nbsp;&nbsp;10.96.0.1 &nbsp;&nbsp;&nbsp;3000:30080/TCP &nbsp;2m</span></div>
      <div class="term-line">&nbsp;</div>
      <div class="term-line"><span class="prompt">$ </span><span class="cursor"></span></div>
    </div>

    <div class="status-bar">
      <span><span class="status-dot"></span>SERVICE RUNNING · PORT 3000</span>
      <span>NODE ${process.version}</span>
      <span>HOST: ${os.hostname()}</span>
    </div>

  </div>
</body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      containerId: os.hostname(),
      visitors: visitorCount
    }));
    return;
  }

  visitorCount++;
  const timestamp = new Date().toLocaleString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }) + ' UTC';

  const containerId = os.hostname();

  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(html(visitorCount, containerId, timestamp));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`CloudApp running on port ${PORT}`);
  console.log(`Container ID: ${os.hostname()}`);
});
