import { useEffect, useState } from 'react';
import type { BroadcastState } from '../types/fixture';
import { createDefaultBroadcastState } from '../utils/fixtureLogic';
import { FixtureBoard } from './FixtureBoard';

export function VmixOutputView() {
  const [state, setState] = useState<BroadcastState>(() => createDefaultBroadcastState());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Make page background transparent when alpha overlay mode is active in vMix
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';

    let mounted = true;

    fetch('/api/state')
      .then((res) => res.json())
      .then((data: { state?: BroadcastState }) => {
        if (mounted && data.state) {
          setState(data.state);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (mounted) setLoaded(true);
      });

    const eventSource = new EventSource('/api/stream');

    const handleStateEvent = (e: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(e.data) as BroadcastState;
        if (mounted) {
          setState(parsed);
          setLoaded(true);
        }
      } catch {
        // ignore malformed event
      }
    };

    const handleTriggerEvent = (e: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(e.data) as { action?: string; state?: BroadcastState };
        if (!mounted || !parsed.state) return;
        if (parsed.action === 'replay') {
          setState((prev) => ({ ...prev, visibility: 'out' }));
          window.setTimeout(() => {
            if (mounted && parsed.state) {
              setState(parsed.state);
            }
          }, 360);
        } else {
          setState(parsed.state);
        }
      } catch {
        // ignore
      }
    };

    eventSource.addEventListener('init', handleStateEvent);
    eventSource.addEventListener('state', handleStateEvent);
    eventSource.addEventListener('trigger', handleTriggerEvent);

    // Instant same-browser sync via BroadcastChannel as well
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('kabaddi-fixture-sync');
      channel.onmessage = (event) => {
        const msg = event.data as { type?: string; state?: BroadcastState };
        if (msg?.type === 'state' && msg.state && mounted) {
          setState(msg.state);
        }
      };
    }

    // Keyboard shortcuts inside vMix browser interaction (I = In, O = Out, R = Replay)
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'i') {
        setState((prev) => ({ ...prev, visibility: 'in', sequenceId: prev.sequenceId + 1 }));
      } else if (k === 'o') {
        setState((prev) => ({ ...prev, visibility: 'out' }));
      } else if (k === 'r') {
        setState((prev) => ({ ...prev, visibility: 'out' }));
        window.setTimeout(() => {
          setState((prev) => ({ ...prev, visibility: 'in', sequenceId: prev.sequenceId + 1 }));
        }, 360);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      mounted = false;
      eventSource.close();
      channel?.close();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (!loaded) {
    return <div className="w-screen h-screen bg-transparent" />;
  }

  return (
    <main className="w-screen h-screen overflow-hidden bg-transparent">
      <FixtureBoard state={state} />
    </main>
  );
}
