import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './app/App';
import { CustomizationProvider } from '@/shared/customization';
import { PreviewHostsProvider } from '@/shared/hosts';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootEl).render(
  <StrictMode>
    <CustomizationProvider>
      <PreviewHostsProvider>
        <App />
      </PreviewHostsProvider>
    </CustomizationProvider>
  </StrictMode>,
);
