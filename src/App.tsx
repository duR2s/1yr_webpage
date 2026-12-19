import { useState } from 'react';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { SoundtrackDrawer } from '@/components/SoundtrackDrawer';
import { HeroSection } from '@/sections/HeroSection';
import { CounterSection } from '@/sections/CounterSection';
import { LetterSection } from '@/sections/LetterSection';
import { GallerySection } from '@/sections/GallerySection';
import { MessageSection } from '@/sections/MessageSection';

export function App() {
  useSmoothScroll(true);
  const [isGalleryExpanded, setIsGalleryExpanded] = useState(false);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      <main className="flex w-full flex-col">
        <HeroSection />
        <CounterSection />
        <LetterSection />
        <GallerySection onExpandedChange={setIsGalleryExpanded} />
        <MessageSection />
      </main>

      <SoundtrackDrawer isHidden={isGalleryExpanded} />
    </div>
  );
}

export default App;
