import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Radio, Activity } from 'lucide-react';
import { LiveClient } from '../services/geminiService';

export const LiveInterface: React.FC = () => {
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("Ready to connect");
  const [isTalking, setIsTalking] = useState(false);
  const liveClientRef = useRef<LiveClient | null>(null);

  useEffect(() => {
    // Initialize client instance
    liveClientRef.current = new LiveClient(
        (msg) => setStatus(msg),
        (talking) => setIsTalking(talking)
    );
    return () => {
        liveClientRef.current?.disconnect();
    }
  }, []);

  const toggleConnection = async () => {
    if (connected) {
        await liveClientRef.current?.disconnect();
        setConnected(false);
        setStatus("Disconnected");
    } else {
        setStatus("Connecting...");
        try {
            await liveClientRef.current?.connect();
            setConnected(true);
        } catch (e: any) {
            setStatus(`Error: ${e.message}`);
            setConnected(false);
        }
    }
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-slate-950 relative overflow-hidden">
      {/* Background Pulse Effect */}
      {connected && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
           <div className={`w-64 h-64 bg-blue-500/20 rounded-full blur-3xl transition-all duration-300 ${isTalking ? 'scale-150 opacity-100' : 'scale-100 opacity-50'}`} />
           <div className={`absolute w-96 h-96 bg-purple-500/10 rounded-full blur-3xl transition-all duration-500 ${isTalking ? 'scale-110' : 'scale-90'}`} />
        </div>
      )}

      <div className="z-10 text-center space-y-8">
        <h2 className="text-3xl font-bold bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent">
          Gemini Live
        </h2>
        
        <div className="relative">
             <button
                onClick={toggleConnection}
                className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl ${
                    connected 
                    ? 'bg-red-500 hover:bg-red-600 shadow-red-900/50' 
                    : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/50'
                }`}
            >
                {connected ? <MicOff size={40} className="text-white" /> : <Mic size={40} className="text-white" />}
            </button>
            {connected && (
                <span className="absolute -top-2 -right-2 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-green-500"></span>
                </span>
            )}
        </div>

        <div className="bg-slate-900/80 backdrop-blur border border-slate-700 px-6 py-3 rounded-full flex items-center gap-3">
             {connected ? <Activity className={`text-green-400 ${isTalking ? 'animate-pulse' : ''}`} size={18} /> : <Radio className="text-slate-500" size={18} />}
             <span className="text-slate-300 font-mono text-sm">{status}</span>
        </div>
        
        <p className="text-slate-500 max-w-md text-sm">
           Connect to start a real-time voice conversation with Gemini. 
           Ensure your microphone permissions are granted.
        </p>
      </div>
    </div>
  );
};
