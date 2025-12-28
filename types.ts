import { LucideIcon } from 'lucide-react';

export enum FeatureType {
  LIVE_AUDIO = 'live_audio',
  IMAGE_EDIT = 'image_edit',
  VEO_VIDEO = 'veo_video',
  SEARCH_GROUNDING = 'search_grounding',
  MAPS_GROUNDING = 'maps_grounding',
  IMAGE_GEN_PRO = 'image_gen_pro',
  GENERAL_TASK = 'general_task',
  CHAT_BOT = 'chat_bot',
  VEO_PROMPT = 'veo_prompt',
  ASPECT_RATIO = 'aspect_ratio',
  IMAGE_ANALYZE = 'image_analyze',
  FAST_RESPONSE = 'fast_response',
  VIDEO_UNDERSTAND = 'video_understand'
}

export interface AppFeature {
  id: string;
  type: FeatureType;
  title: string;
  icon: string; // We map string to Lucide icon in component
  description: string;
  route: string;
}

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  text: string;
  image?: string; // base64
  video?: string; // url
  isError?: boolean;
  groundingMetadata?: any;
}

export interface GenerationConfig {
  aspectRatio?: string;
  imageSize?: string;
  resolution?: string;
  thinkingBudget?: number;
}
