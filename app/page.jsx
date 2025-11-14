'use client';

import { useState } from 'react';
import VideoGenerator from './components/VideoGenerator';

export default function Page() {
  const [show, setShow] = useState(true);
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ padding: '16px 24px', borderBottom: '1px solid #e5e7eb' }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>Video Generator</h1>
      </header>
      <div style={{ flex: 1 }}>
        <VideoGenerator />
      </div>
      <footer style={{ padding: '12px 24px', borderTop: '1px solid #e5e7eb', color: '#6b7280' }}>
        Built for Vercel deployment ? client-side rendering, no server required.
      </footer>
    </main>
  );
}
