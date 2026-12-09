import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './index.css';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import App from './App';

// iOS Safari: its own pinch gesture events zoom the page even where touch-action is ignored (older versions)
for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, (e) => e.preventDefault());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {/* Vercel Web Analytics: cookieless page views, served from /_vercel/insights on the same domain */}
    <Analytics />
    {/* Vercel Speed Insights: real-user Core Web Vitals */}
    <SpeedInsights />
  </StrictMode>,
);
