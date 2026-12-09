import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { startRemote } from './services';
import './index.css';

startRemote();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
