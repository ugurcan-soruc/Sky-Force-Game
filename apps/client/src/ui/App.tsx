import { AnimatePresence } from 'motion/react';
import type { Controller } from '../game/controller';
import { useUi } from '../game/uiStore';
import { PerfOverlay } from '../perf/PerfOverlay';
import { Hud, PauseOverlay } from './Hud';
import { Menu } from './Menu';
import { Hangar, MapScreen } from './Panels';
import { CrewScreen } from './Crew';
import { Banner, Boot, Curtain, EndlessResult, Fps, Letterbox, Result } from './Screens';
import { StoryScreen } from './Story';
import { Tutorial } from './Tutorial';

export function App({ c }: { c: Controller }) {
  const screen = useUi((s) => s.screen);
  const endless = useUi((s) => s.endlessEnd !== null);
  const inGame = screen === 'game' || screen === 'outro';
  return (
    <>
      <AnimatePresence>{inGame && <Hud key="hud" c={c} />}</AnimatePresence>
      <Letterbox />
      <Banner />
      <AnimatePresence>{screen === 'menu' && <Menu key="menu" c={c} />}</AnimatePresence>
      <AnimatePresence>{screen === 'hangar' && <Hangar key="hangar" c={c} />}</AnimatePresence>
      <AnimatePresence>{screen === 'map' && <MapScreen key="map" c={c} />}</AnimatePresence>
      <AnimatePresence>{screen === 'crew' && <CrewScreen key="crew" c={c} />}</AnimatePresence>
      <AnimatePresence>{screen === 'result' && (endless ? <EndlessResult key="endless" c={c} /> : <Result key="result" c={c} />)}</AnimatePresence>
      <AnimatePresence>{screen === 'story' && <StoryScreen key="story" c={c} />}</AnimatePresence>
      <Tutorial c={c} />
      <PauseOverlay c={c} />
      <Curtain />
      <AnimatePresence>{screen === 'boot' && <Boot key="boot" />}</AnimatePresence>
      <Fps />
      <PerfOverlay />
    </>
  );
}
