import { createRoot } from 'react-dom/client';
import './App.css';
import App from './App.tsx';
import { ThemeProvider } from '../theme/ThemeProvider';
import { SidebarProvider } from '../providers/SidebarProvider';
import { AppStateProvider } from '../providers/AppStateProvider';
import { MqttProvider } from '../providers/MqttProvider.tsx';
import { VideoStreamProvider } from '../providers/VideoStreamProvider.tsx';
import { ControllerInputProvider } from '../providers/ControllerInputProvider.tsx';
import { selectInputSource } from '../utils/controllerInput/selectInputSource';

// One Input Source per page load.
const inputSource = selectInputSource(import.meta.env);

createRoot(document.getElementById('root')!).render(
  <AppStateProvider>
    <MqttProvider>
      <ControllerInputProvider source={inputSource}>
        <VideoStreamProvider>
          <ThemeProvider>
            <SidebarProvider>
              <App />
            </SidebarProvider>
          </ThemeProvider>
        </VideoStreamProvider>
      </ControllerInputProvider>
    </MqttProvider>
  </AppStateProvider>,
);
