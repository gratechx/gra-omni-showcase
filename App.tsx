import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar, MobileNav } from './components/Sidebar';
import { ChatInterface } from './pages/ChatInterface';
import { LiveInterface } from './pages/LiveInterface';
import { MediaGen } from './pages/MediaGen';
import { AppFeature, FeatureType } from './types';

// Declare global types for AI Studio helpers mentioned in guide
declare global {
    interface AIStudio {
        hasSelectedApiKey: () => Promise<boolean>;
        openSelectKey: () => Promise<void>;
    }
}

const features: AppFeature[] = [
  { id: '1', type: FeatureType.LIVE_AUDIO, title: "Live Audio", icon: "audio_spark", description: "Real-time conversation", route: "/live" },
  { id: '2', type: FeatureType.CHAT_BOT, title: "AI Chatbot", icon: "voice_chat", description: "Gemini 3 Pro Chat", route: "/chat" },
  { id: '3', type: FeatureType.VEO_VIDEO, title: "Veo Video", icon: "video_spark", description: "Generate Video", route: "/veo" },
  { id: '4', type: FeatureType.IMAGE_GEN_PRO, title: "Image Gen Pro", icon: "image", description: "Generate 4K Images", route: "/image-gen" },
  { id: '5', type: FeatureType.IMAGE_EDIT, title: "Image Editor", icon: "image_edit_auto", description: "Edit with prompts", route: "/image-edit" },
  { id: '6', type: FeatureType.SEARCH_GROUNDING, title: "Google Search", icon: "google", description: "Search Grounded", route: "/search" },
  { id: '7', type: FeatureType.MAPS_GROUNDING, title: "Google Maps", icon: "google_pin", description: "Maps Grounded", route: "/maps" },
  { id: '8', type: FeatureType.VEO_PROMPT, title: "Prompt Video", icon: "movie", description: "Prompt to Video", route: "/veo-prompt" },
  { id: '9', type: FeatureType.ASPECT_RATIO, title: "Aspect Ratios", icon: "aspect_ratio", description: "Custom sizes", route: "/ratios" },
  { id: '10', type: FeatureType.IMAGE_ANALYZE, title: "Analyze Image", icon: "document_scanner", description: "Multimodal Analysis", route: "/analyze" },
  { id: '11', type: FeatureType.FAST_RESPONSE, title: "Fast AI", icon: "bolt", description: "Flash Lite Model", route: "/fast" },
  { id: '12', type: FeatureType.VIDEO_UNDERSTAND, title: "Video Analysis", icon: "video_library", description: "Understand Video", route: "/video-analysis" }
];

function App() {
  return (
    <HashRouter>
      <div className="flex h-screen bg-slate-950 text-white font-sans">
        <Sidebar features={features} />
        <main className="flex-1 overflow-hidden relative pb-16 md:pb-0">
          <Routes>
            <Route path="/" element={<Navigate to="/live" replace />} />
            
            {/* Live Feature */}
            <Route path="/live" element={<LiveInterface />} />
            
            {/* Chat / Text Features */}
            <Route path="/chat" element={<ChatInterface type={FeatureType.CHAT_BOT} title="Gemini 3 Pro Chat" />} />
            <Route path="/search" element={<ChatInterface type={FeatureType.SEARCH_GROUNDING} title="Search Grounding" />} />
            <Route path="/maps" element={<ChatInterface type={FeatureType.MAPS_GROUNDING} title="Maps Grounding" />} />
            <Route path="/fast" element={<ChatInterface type={FeatureType.FAST_RESPONSE} title="Flash Lite Fast" />} />
            <Route path="/analyze" element={<ChatInterface type={FeatureType.IMAGE_ANALYZE} title="Image Analysis" />} />
            <Route path="/video-analysis" element={<ChatInterface type={FeatureType.VIDEO_UNDERSTAND} title="Video Understanding" />} />

            {/* Media Generation Features */}
            <Route path="/veo" element={<MediaGen type={FeatureType.VEO_VIDEO} />} />
            <Route path="/veo-prompt" element={<MediaGen type={FeatureType.VEO_PROMPT} />} />
            <Route path="/image-gen" element={<MediaGen type={FeatureType.IMAGE_GEN_PRO} />} />
            <Route path="/image-edit" element={<MediaGen type={FeatureType.IMAGE_EDIT} />} />
            <Route path="/ratios" element={<MediaGen type={FeatureType.ASPECT_RATIO} />} />

          </Routes>
        </main>
        <MobileNav features={features} />
      </div>
    </HashRouter>
  );
}

export default App;