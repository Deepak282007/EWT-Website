import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/big-shoulders-display';
import '@fontsource-variable/dynapuff';
import '@fontsource-variable/syne';
import '@fontsource/permanent-marker/latin-400.css';
import '@fontsource/caveat-brush/latin-400.css';
import '@fontsource/newsreader/latin-500-italic.css';
import '@fontsource/chivo-mono/latin-400.css';
import '@fontsource/chivo-mono/latin-500.css';
import './index.css';
import App from './App';
import { hydrateLocalMedia } from '@/lib/local-media';

const rootEl = document.getElementById('root');
if (rootEl) {
  hydrateLocalMedia().finally(() => {
    createRoot(rootEl).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
}
