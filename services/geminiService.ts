import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";

// Initialize the client
// API Key is assumed to be in process.env.API_KEY per instructions
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Helper to get models based on task
 */
export const getModelForTask = (task: string): string => {
  switch (task) {
    case 'fast': return 'gemini-2.5-flash-lite-latest';
    case 'complex': return 'gemini-3-pro-preview';
    case 'image_gen': return 'gemini-3-pro-image-preview';
    case 'image_edit': return 'gemini-2.5-flash-image';
    case 'video_gen': return 'veo-3.1-fast-generate-preview';
    case 'video_gen_hq': return 'veo-3.1-generate-preview';
    case 'live': return 'gemini-2.5-flash-native-audio-preview-09-2025';
    default: return 'gemini-2.5-flash';
  }
};

/**
 * Text Generation (Chat/Fast/Complex)
 */
export const generateText = async (
  prompt: string, 
  modelId: string, 
  systemInstruction?: string,
  tools?: any[],
  toolConfig?: any,
  image?: string // Base64
) => {
  const config: any = {};
  if (systemInstruction) config.systemInstruction = systemInstruction;
  if (tools) config.tools = tools;
  if (toolConfig) config.toolConfig = toolConfig;

  let contents: any = prompt;
  
  if (image) {
    contents = {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: image } },
        { text: prompt }
      ]
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: contents,
      config: config
    });
    return response;
  } catch (error) {
    console.error("Gemini Text Gen Error:", error);
    throw error;
  }
};

/**
 * Image Generation
 */
export const generateImage = async (
  prompt: string, 
  aspectRatio: string = "1:1", 
  imageSize: string = "1K"
) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
          imageSize: imageSize
        }
      },
    });
    return response;
  } catch (error) {
    console.error("Gemini Image Gen Error:", error);
    throw error;
  }
};

/**
 * Image Editing
 */
export const editImage = async (
  base64Image: string,
  prompt: string
) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: 'image/png', // Assuming PNG for edit uploads usually
            },
          },
          {
            text: prompt,
          },
        ],
      },
    });
    return response;
  } catch (error) {
    console.error("Gemini Image Edit Error:", error);
    throw error;
  }
};

/**
 * Video Generation (Veo)
 */
export const generateVeoVideo = async (
  prompt: string,
  aspectRatio: string = '16:9',
  imageInput?: string // Base64
) => {
  // Check for API key selection (specific to Veo requirements)
  if (window.aistudio && await window.aistudio.hasSelectedApiKey() === false) {
     throw new Error("KEY_SELECTION_REQUIRED");
  }

  // Re-init client to ensure key is picked up if changed via dialog
  const freshAi = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const config: any = {
    numberOfVideos: 1,
    resolution: '720p',
    aspectRatio: aspectRatio
  };

  const payload: any = {
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    config: config
  };

  if (imageInput) {
    payload.image = {
      imageBytes: imageInput,
      mimeType: 'image/png'
    };
  }

  try {
    let operation = await freshAi.models.generateVideos(payload);
    
    // Polling logic
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5s
      operation = await freshAi.operations.getVideosOperation({operation: operation});
    }

    if (operation.response?.generatedVideos?.[0]?.video?.uri) {
        const uri = operation.response.generatedVideos[0].video.uri;
        // Fetch the actual bytes using the key
        const videoRes = await fetch(`${uri}&key=${process.env.API_KEY}`);
        const blob = await videoRes.blob();
        return URL.createObjectURL(blob);
    }
    throw new Error("No video generated");

  } catch (error) {
    console.error("Veo Gen Error:", error);
    throw error;
  }
};

/**
 * Live API Connection Helper
 */
export class LiveClient {
    private sessionPromise: Promise<any> | null = null;
    private inputAudioContext: AudioContext | null = null;
    private outputAudioContext: AudioContext | null = null;
    private sources = new Set<AudioBufferSourceNode>();
    private nextStartTime = 0;
    
    constructor(private onMessage: (msg: string) => void, private onAudioData: (active: boolean) => void) {}

    async connect() {
        this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 16000});
        this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
        
        const outputNode = this.outputAudioContext.createGain();
        outputNode.connect(this.outputAudioContext.destination);

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        this.sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            callbacks: {
                onopen: () => {
                    this.onMessage("Session Opened");
                    // Setup mic streaming
                    if (!this.inputAudioContext) return;
                    const source = this.inputAudioContext.createMediaStreamSource(stream);
                    const scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
                    scriptProcessor.onaudioprocess = (e) => {
                        const inputData = e.inputBuffer.getChannelData(0);
                        const pcmBlob = this.createBlob(inputData);
                        this.sessionPromise?.then(session => {
                            session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(this.inputAudioContext.destination);
                },
                onmessage: async (message: LiveServerMessage) => {
                    const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                    if (audioData && this.outputAudioContext) {
                        this.onAudioData(true);
                        this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
                        const audioBuffer = await this.decodeAudioData(
                            this.decode(audioData),
                            this.outputAudioContext,
                            24000, 1
                        );
                        const source = this.outputAudioContext.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(outputNode);
                        source.addEventListener('ended', () => {
                            this.sources.delete(source);
                            this.onAudioData(this.sources.size > 0);
                        });
                        source.start(this.nextStartTime);
                        this.nextStartTime += audioBuffer.duration;
                        this.sources.add(source);
                    }

                    if (message.serverContent?.interrupted) {
                         this.sources.forEach(s => s.stop());
                         this.sources.clear();
                         this.nextStartTime = 0;
                         this.onMessage("Interrupted");
                    }
                },
                onerror: (e) => this.onMessage(`Error: ${e}`),
                onclose: () => this.onMessage("Closed")
            },
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
                }
            }
        });
    }

    async disconnect() {
        if (this.sessionPromise) {
            const session = await this.sessionPromise;
            session.close();
            this.inputAudioContext?.close();
            this.outputAudioContext?.close();
            this.sessionPromise = null;
        }
    }

    private createBlob(data: Float32Array) {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
            int16[i] = data[i] * 32768;
        }
        return {
            data: this.encode(new Uint8Array(int16.buffer)),
            mimeType: 'audio/pcm;rate=16000'
        };
    }

    private encode(bytes: Uint8Array) {
        let binary = '';
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    }

    private decode(base64: string) {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    }

    private async decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) {
        const dataInt16 = new Int16Array(data.buffer);
        const frameCount = dataInt16.length / numChannels;
        const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
        for (let channel = 0; channel < numChannels; channel++) {
             const channelData = buffer.getChannelData(channel);
             for (let i = 0; i < frameCount; i++) {
                 channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
             }
        }
        return buffer;
    }
}
