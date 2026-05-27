export interface ClipStyle {
  color?: string;
  fontSize?: number;
  fontFamily?: string;
  backgroundColor?: string;
  fontWeight?: string;
  textAlign?: 'left' | 'center' | 'right';
  transitionIn?: 'fade' | 'slide' | 'zoom' | 'spin' | 'none';
  transitionOut?: 'fade' | 'slide' | 'zoom' | 'spin' | 'none';
}

export interface TimelineClip {
  id: string;
  type: 'text' | 'image' | 'sticker' | 'audio' | 'effect';
  content: string; // Text text, sticker key, image or audio URL/Blob, effect name
  startTime: number; // in seconds (0 to 40)
  duration: number; // in seconds
  position: { x: number; y: number }; // Percentage from top-left (0 to 100)
  scale: number; // multiplier (e.g. 1.0)
  style: ClipStyle;
  name?: string; // Optional friendly name for audio or upload
}

export interface UploadedAsset {
  id: string;
  name: string;
  type: 'image' | 'audio' | 'document' | 'other';
  url: string; // blob URL or base64
  size: string;
  rawType: string;
}

export interface WebSearchItem {
  uri: string;
  title: string;
  snippet?: string;
}

export interface AssistantResponse {
  message: string;
  searchResult?: string;
  searchUrls?: WebSearchItem[];
  // Commands decoded from the assistant to apply directly to the state
  commands?: {
    action: 'add_text' | 'add_sticker' | 'set_effect' | 'add_image_url' | 'set_duration';
    params: any;
  }[];
}
