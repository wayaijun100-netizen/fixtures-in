import { BroadcastStudio } from './components/BroadcastStudio';
import { VmixOutputView } from './components/VmixOutputView';

export default function App() {
  const isVmixOutput =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/vmix' ||
      new URLSearchParams(window.location.search).get('view') === 'vmix');

  if (isVmixOutput) {
    return <VmixOutputView />;
  }

  return <BroadcastStudio />;
}
