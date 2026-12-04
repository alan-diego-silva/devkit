import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider, detectInitialLocale, loadLocale } from './i18n';
import App from './App';
import './styles/theme.css';

const initialLocale = detectInitialLocale();

function render() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nProvider initialLocale={initialLocale}>
        <App />
      </I18nProvider>
    </StrictMode>,
  );
}

// Wait for a non-English language so the first paint is already translated; fall back to English if it fails.
loadLocale(initialLocale).then(render, render);
