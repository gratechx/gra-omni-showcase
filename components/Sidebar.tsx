import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  AudioWaveform, ImagePlus, Clapperboard, Search, MapPin, 
  Sparkles, Zap, MessageSquare, Scaling, ScanEye, MonitorPlay
} from 'lucide-react';
import { AppFeature, FeatureType } from '../types';

interface SidebarProps {
  features: AppFeature[];
}

const IconMap: Record<string, any> = {
  audio_spark: AudioWaveform,
  image_edit_auto: ImagePlus,
  movie: Clapperboard,
  google: Search,
  google_pin: MapPin,
  image: ImagePlus,
  spark: Sparkles,
  voice_chat: MessageSquare,
  video_spark: MonitorPlay,
  aspect_ratio: Scaling,
  document_scanner: ScanEye,
  bolt: Zap,
  video_library: Clapperboard
};

export const Sidebar: React.FC<SidebarProps> = ({ features }) => {
  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-700 h-screen overflow-y-auto hidden md:block sticky top-0">
      <div className="p-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          Gemini Omni
        </h1>
        <p className="text-xs text-slate-400 mt-2">Showcase Suite</p>
      </div>
      
      <nav className="px-4 pb-6 space-y-1">
        {features.map((feature) => {
          const Icon = IconMap[feature.icon] || Sparkles;
          return (
            <NavLink
              key={feature.id}
              to={feature.route}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon size={20} className="group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium">{feature.title}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};

export const MobileNav: React.FC<SidebarProps> = ({ features }) => {
    return (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-700 z-50 overflow-x-auto">
            <div className="flex p-2 space-x-2 w-max">
                 {features.map((feature) => {
                    const Icon = IconMap[feature.icon] || Sparkles;
                    return (
                        <NavLink
                        key={feature.id}
                        to={feature.route}
                        className={({ isActive }) =>
                            `flex flex-col items-center justify-center min-w-[70px] p-2 rounded-lg ${
                            isActive ? 'text-blue-400' : 'text-slate-500'
                            }`
                        }
                        >
                        <Icon size={20} />
                        <span className="text-[10px] mt-1 truncate w-full text-center">{feature.title}</span>
                        </NavLink>
                    );
                })}
            </div>
        </div>
    )
}
