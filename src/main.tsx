import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Silently purge obsolete remote Google Fonts caches ONLY; never touch IndexedDB or LocalStorage
if (typeof window !== 'undefined' && 'caches' in window) {
  const LEGACY_FONT_CACHES = new Set(['google-fonts-cache', 'gstatic-fonts-cache']);
  void window.caches
    .keys()
    .then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              LEGACY_FONT_CACHES.has(key) ||
              (key.includes('font') && key !== 'local-be-vietnam-pro-fonts-v4'),
          )
          .map((key) => window.caches.delete(key)),
      ),
    )
    .catch(() => {
      // Ignore restricted CacheStorage contexts
    });
}

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    void updateSW(true);
  },
  onRegisteredSW(_swUrl, registration) {
    if (registration) {
      void registration.update();
    }
  },
});

createRoot(document.getElementById('root')!).render(<App />);
