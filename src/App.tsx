import { useState, useEffect } from 'react';
import { Scene3D } from './components/Scene';

function App() {
  const [isDark, setIsDark] = useState(true);

  // Opcional: Escutar mensagens de iframes pai (ex: para mudar tema dark/light)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'SET_THEME') {
        setIsDark(event.data.theme === 'dark');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', background: isDark ? '#000' : '#fff' }}>
      <Scene3D isDark={isDark} />
    </div>
  );
}

export default App;
