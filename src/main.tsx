/* App bootstrap */
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { replaceUnsafeLogging } from './utils/secureLogger'

// Initialize secure logging
replaceUnsafeLogging();

createRoot(document.getElementById("root")!).render(<App />);
