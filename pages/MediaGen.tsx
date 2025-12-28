import React, { useState } from 'react';
import { generateImage, editImage, generateVeoVideo } from '../services/geminiService';
import { FeatureType } from '../types';
import { Wand2, Video, Edit, Download, Loader, AlertTriangle, Key } from 'lucide-react';

interface MediaGenProps {
  type: FeatureType;
}

export const MediaGen: React.FC<MediaGenProps> = ({ type }) => {
  const [prompt, setPrompt] = useState('');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Specific states for editing/config
  const [uploadImg, setUploadImg] = useState<string | null>(null); // base64
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [resolution, setResolution] = useState("1K");

  const isVideo = type === FeatureType.VEO_VIDEO || type === FeatureType.VEO_PROMPT;
  const isEdit = type === FeatureType.IMAGE_EDIT;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setUploadImg(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!prompt) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);

    try {
      if (isVideo) {
        // Handle Veo
        // Aspect ratio handling for video if feature allows
        const vidRatio = type === FeatureType.VEO_PROMPT ? aspectRatio : '16:9';
        const url = await generateVeoVideo(prompt, vidRatio, uploadImg || undefined);
        setResultUrl(url);
      } else if (isEdit) {
        if (!uploadImg) throw new Error("Image required for editing");
        const res = await editImage(uploadImg, prompt);
        // Find image part
        const part = res.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (part?.inlineData?.data) {
          setResultUrl(`data:image/png;base64,${part.inlineData.data}`);
        } else {
           throw new Error("No image returned");
        }
      } else {
        // Standard Image Gen
        const res = await generateImage(prompt, aspectRatio, resolution);
        const part = res.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (part?.inlineData?.data) {
          setResultUrl(`data:image/png;base64,${part.inlineData.data}`);
        } else {
           throw new Error("No image returned");
        }
      }
    } catch (e: any) {
       if (e.message === "KEY_SELECTION_REQUIRED" && window.aistudio) {
           setError("Please select a paid API Key for Veo.");
           await window.aistudio.openSelectKey();
       } else {
           setError(e.message);
       }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 h-full overflow-y-auto bg-slate-900 text-white">
      <div className="max-w-4xl mx-auto space-y-8">
        
        <div className="space-y-2">
            <h2 className="text-3xl font-bold flex items-center gap-2">
                {isVideo ? <Video className="text-pink-500"/> : isEdit ? <Edit className="text-yellow-500"/> : <Wand2 className="text-purple-500"/>}
                {isVideo ? "Veo Video Studio" : isEdit ? "Magic Editor" : "Imagen Studio"}
            </h2>
            <p className="text-slate-400">
                {isVideo ? "Generate high-fidelity videos (1080p/720p) with Veo." : "Create or edit professional assets using Gemini Pro Vision models."}
            </p>
        </div>

        <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Inputs Column */}
                <div className="md:col-span-1 space-y-4">
                    
                    {/* Configs */}
                    {!isEdit && (
                         <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <label className="text-xs text-slate-400 uppercase font-bold">Ratio</label>
                                <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-sm">
                                    <option value="1:1">1:1 (Square)</option>
                                    <option value="16:9">16:9 (Landscape)</option>
                                    <option value="9:16">9:16 (Portrait)</option>
                                    <option value="4:3">4:3</option>
                                    <option value="3:4">3:4</option>
                                </select>
                            </div>
                            {!isVideo && (
                                <div className="space-y-1">
                                    <label className="text-xs text-slate-400 uppercase font-bold">Size</label>
                                    <select value={resolution} onChange={(e) => setResolution(e.target.value)} className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-sm">
                                        <option value="1K">1K</option>
                                        <option value="2K">2K (Pro)</option>
                                        <option value="4K">4K (Pro)</option>
                                    </select>
                                </div>
                            )}
                         </div>
                    )}

                    {/* Upload for Edit or Veo Image-to-Video */}
                    {(isEdit || isVideo) && (
                        <div className="space-y-1">
                             <label className="text-xs text-slate-400 uppercase font-bold">{isEdit ? "Source Image" : "Ref Image (Optional)"}</label>
                             <div className="relative h-32 bg-slate-900 border-2 border-dashed border-slate-600 rounded-xl flex items-center justify-center overflow-hidden hover:border-blue-500 transition-colors">
                                 {uploadImg ? (
                                    <img src={`data:image/png;base64,${uploadImg}`} className="w-full h-full object-cover opacity-60" />
                                 ) : (
                                    <span className="text-xs text-slate-500">Click to upload</span>
                                 )}
                                 <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFileChange} />
                             </div>
                        </div>
                    )}

                    <div className="space-y-1">
                        <label className="text-xs text-slate-400 uppercase font-bold">Prompt</label>
                        <textarea 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="w-full h-32 bg-slate-900 border border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            placeholder={isEdit ? "Describe the changes..." : "Describe the scene..."}
                        ></textarea>
                    </div>

                    <button 
                        onClick={handleGenerate}
                        disabled={loading || !prompt}
                        className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 rounded-xl font-bold shadow-lg shadow-purple-900/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? <Loader className="animate-spin" /> : (isVideo ? <Video size={18} /> : <Wand2 size={18} />)}
                        {loading ? (isVideo ? "Generating Video..." : "Generating...") : "Generate"}
                    </button>
                    
                    {error && (
                        <div className="bg-red-500/20 text-red-300 p-3 rounded-lg text-xs flex gap-2 items-start">
                             <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                             <span>{error}</span>
                             {error.includes("API Key") && <Key size={14} className="cursor-pointer underline" onClick={() => window.aistudio?.openSelectKey()} />}
                        </div>
                    )}
                </div>

                {/* Preview Column */}
                <div className="md:col-span-2 bg-black/40 rounded-xl flex items-center justify-center min-h-[400px] border border-slate-700/50">
                    {resultUrl ? (
                         isVideo ? (
                             <video src={resultUrl} controls autoPlay loop className="max-w-full max-h-[500px] rounded-lg shadow-2xl" />
                         ) : (
                             <div className="relative group">
                                <img src={resultUrl} className="max-w-full max-h-[500px] rounded-lg shadow-2xl" />
                                <a href={resultUrl} download="generated.png" className="absolute top-4 right-4 bg-slate-900/80 p-2 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black">
                                    <Download size={20} />
                                </a>
                             </div>
                         )
                    ) : (
                        <div className="text-center text-slate-600">
                             {loading ? (
                                <div className="flex flex-col items-center gap-4">
                                     <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
                                     <p className="text-sm animate-pulse">{isVideo ? "Veo is dreaming..." : "Painting pixels..."}</p>
                                     {isVideo && <p className="text-xs max-w-xs">Video generation can take a few minutes.</p>}
                                </div>
                             ) : (
                                <p>Result will appear here</p>
                             )}
                        </div>
                    )}
                </div>

            </div>
        </div>

        {isVideo && (
             <div className="text-center text-xs text-slate-500">
                <p>Veo generation requires a paid API key via Google Cloud Project.</p>
                <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline hover:text-slate-300">View Billing Documentation</a>
             </div>
        )}
      </div>
    </div>
  );
};
