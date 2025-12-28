import React, { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, Loader2, Search, Map } from 'lucide-react';
import { generateText, getModelForTask } from '../services/geminiService';
import { FeatureType } from '../types';

interface ChatInterfaceProps {
  type: FeatureType;
  title: string;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ type, title }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Array<{role: string, text: string, grounding?: any}>>([]);
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setSelectedImage(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if (!input.trim() && !selectedImage) return;

    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);

    let tools: any[] | undefined = undefined;
    let toolConfig: any = undefined;
    let modelTask = 'chat';

    // Configure based on feature type
    if (type === FeatureType.SEARCH_GROUNDING) {
      tools = [{ googleSearch: {} }];
    } else if (type === FeatureType.MAPS_GROUNDING) {
      tools = [{ googleMaps: {} }];
    } else if (type === FeatureType.FAST_RESPONSE) {
      modelTask = 'fast';
    } else if (type === FeatureType.IMAGE_ANALYZE || type === FeatureType.VIDEO_UNDERSTAND) {
       modelTask = 'complex'; // Gemini 3 Pro for understanding
    }

    const modelId = getModelForTask(modelTask);

    try {
      // Note: Passing the user message as 'prompt'. In a real chat app, 
      // you would pass the full history. For simplicity here, we send the prompt.
      const result = await generateText(userMsg, modelId, undefined, tools, toolConfig, selectedImage || undefined);
      
      const responseText = result.text || "No response text generated.";
      
      // Extract grounding metadata if available
      const grounding = result.candidates?.[0]?.groundingMetadata;

      setMessages(prev => [...prev, { role: 'model', text: responseText, grounding }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'model', text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
      setSelectedImage(null);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-2rem)] md:h-screen bg-slate-900 text-white">
      <header className="p-4 border-b border-slate-700 bg-slate-800/50 backdrop-blur-md sticky top-0 z-10">
        <h2 className="text-xl font-bold flex items-center gap-2">
          {type === FeatureType.SEARCH_GROUNDING && <Search className="text-blue-400" />}
          {type === FeatureType.MAPS_GROUNDING && <Map className="text-green-400" />}
          {title}
        </h2>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-50">
             <p className="text-lg">Start a conversation with Gemini</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl ${
              m.role === 'user' 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'
            }`}>
              <div className="whitespace-pre-wrap">{m.text}</div>
              
              {/* Grounding Display */}
              {m.grounding?.groundingChunks && (
                <div className="mt-3 pt-3 border-t border-white/10 text-xs space-y-1">
                   <p className="font-semibold text-blue-300">Sources:</p>
                   {m.grounding.groundingChunks.map((chunk: any, idx: number) => {
                      if (chunk.web) return <div key={idx}><a href={chunk.web.uri} target="_blank" rel="noreferrer" className="underline hover:text-blue-300">{chunk.web.title}</a></div>;
                      if (chunk.maps) return <div key={idx}>Map: {chunk.maps.title}</div>
                      return null;
                   })}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-800 p-4 rounded-2xl rounded-bl-none flex items-center gap-2">
              <Loader2 className="animate-spin text-blue-400" size={16} />
              <span className="text-slate-400 text-sm">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-slate-800 border-t border-slate-700">
        <div className="flex flex-col gap-2">
           {selectedImage && (
             <div className="relative w-16 h-16">
               <img src={`data:image/jpeg;base64,${selectedImage}`} alt="Upload" className="w-full h-full object-cover rounded-lg border border-slate-600" />
               <button onClick={() => setSelectedImage(null)} className="absolute -top-2 -right-2 bg-red-500 rounded-full w-5 h-5 flex items-center justify-center text-xs">×</button>
             </div>
           )}
           <div className="flex gap-2">
            {(type === FeatureType.IMAGE_ANALYZE || type === FeatureType.GENERAL_TASK) && (
                <label className="p-3 bg-slate-700 rounded-xl cursor-pointer hover:bg-slate-600 transition-colors">
                  <ImageIcon size={20} className="text-slate-300" />
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
            )}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask Gemini..."
              className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-xl px-4 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            <button
              onClick={handleSend}
              disabled={loading || (!input && !selectedImage)}
              className="p-3 bg-blue-600 rounded-xl disabled:opacity-50 hover:bg-blue-500 transition-colors"
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
