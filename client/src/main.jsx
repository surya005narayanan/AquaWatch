import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register Service Worker for PWA shell caching and offline resilience
if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        console.log('[AquaWatch PWA] Service Worker registered with scope: ', registration.scope);
      })
      .catch((error) => {
        console.error('[AquaWatch PWA] Service Worker registration failed: ', error);
      });
  });
}
