import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './results.css';
import './world.css';

const root = document.getElementById('root');
if (!root) throw new Error('게임 UI를 표시할 루트 요소를 찾을 수 없습니다.');

// Phaser owns a canvas lifecycle, so the development-only StrictMode double mount is avoided here.
createRoot(root).render(<App />);
