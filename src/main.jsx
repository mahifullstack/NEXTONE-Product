import { createRoot } from 'react-dom/client';
import './index.css';
import './styles/taskManagement.css';
import App from './App.jsx';


if (typeof window !== 'undefined') {
  const isExtensionNoise = (msg = '', src = '', stack = '') => {
    const text = (String(msg) + ' ' + String(stack)).toLowerCase();
    const source = String(src).toLowerCase();
    const fromExt =
      source.includes('chrome-extension') ||
      source.includes('moz-extension') ||
      source.includes('safari-extension') ||
      source.includes('react-devtools') ||
      source.includes('__reactdevtools');
    const isVitals =
      text.includes('starttime') ||
      text.includes('reportallchanges') ||
      text.includes('largestcontentfulpaint') ||
      text.includes('layoutshift') ||
      text.includes('performanceobserver') ||
      text.includes('web-vitals') ||
      text.includes('web_vitals');
    return fromExt || isVitals;
  };


  window.onerror = (msg, url, _line, _col, error) => {
    if (isExtensionNoise(msg, url, error?.stack)) return true;
  };

  window.addEventListener('error', (e) => {
    if (isExtensionNoise(e.message, e.filename, e.error?.stack)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  window.addEventListener('unhandledrejection', (e) => {
    if (isExtensionNoise(e.reason?.message, '', e.reason?.stack)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
}


const container = document.getElementById('root');
if (!container) throw new Error('[Niltone] Root element #root not found in document.');

createRoot(container).render(<App />);
