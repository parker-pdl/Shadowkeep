import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { GameDataProvider } from './state/GameDataContext.jsx';
import './styles/global.css';

const rootEl = document.getElementById('root');
const loader = document.getElementById('shell-loader');

createRoot(rootEl).render(
  <StrictMode>
    <BrowserRouter>
      <GameDataProvider>
        <App />
      </GameDataProvider>
    </BrowserRouter>
  </StrictMode>
);

// The pre-rendered app-shell loader (see index.html) has done its job the
// instant the HTML parsed; once React has mounted real content, fade it out.
if (loader) {
  requestAnimationFrame(() => {
    loader.style.transition = 'opacity 180ms ease';
    loader.style.opacity = '0';
    setTimeout(() => loader.remove(), 220);
  });
}
