import React, { useState, useRef, useEffect } from 'react';
import { AppState, ChatMessage, MessageRole, FileReference } from './types';
import DriveSidebar from './components/DriveSidebar';
import ChatMessageList from './components/ChatMessageList';
import VoiceControls from './components/VoiceControls';
import { generateChatResponse, generateSpeech } from './services/geminiService';
import { decodeAudioData, playAudioBuffer } from './utils/audioUtils';

const App: React.FC = () => {
  const [files, setFiles] = useState<FileReference[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  
  // Audio Context
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    // Initialize AudioContext on first user interaction if needed, 
    // but usually okay to init lazily or in effect.
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    audioContextRef.current = new AudioContextClass();
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  const handleSendMessage = async (text: string) => {
    if ((!text.trim() && files.length === 0) || isLoading) return;
    if (!text.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: MessageRole.USER,
      text: text,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Prepare history for API (mapping to simple format)
      // We only send the last few turns to keep context manageable if needed, 
      // but Gemini 3 Pro handles large context well.
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const responseText = await generateChatResponse(text, files, history);

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: MessageRole.MODEL,
        text: responseText,
        timestamp: Date.now(),
      };

      setMessages(prev => [...prev, botMessage]);
      
      // Automatically play TTS for a "fluent, soothing voice" experience
      await playTTS(botMessage.id, responseText);

    } catch (error) {
      console.error("Error generating response:", error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: MessageRole.MODEL,
        text: "I apologize, but I encountered an error while processing your request. Please ensure you have selected valid files or try again.",
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const playTTS = async (messageId: string, text: string) => {
    if (!audioContextRef.current) return;
    
    // Stop current audio if playing
    if (currentSourceRef.current) {
      currentSourceRef.current.stop();
      setPlayingMessageId(null);
    }

    setPlayingMessageId(messageId);

    try {
      const base64Audio = await generateSpeech(text);
      const buffer = await decodeAudioData(base64Audio, audioContextRef.current);
      
      currentSourceRef.current = playAudioBuffer(buffer, audioContextRef.current, () => {
        setPlayingMessageId(null);
        currentSourceRef.current = null;
      });
    } catch (err) {
      console.error("TTS Error:", err);
      setPlayingMessageId(null);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      {/* Sidebar for Files */}
      <DriveSidebar files={files} setFiles={setFiles} />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full relative">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-200">
               <span className="material-icons text-white">voice_chat</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800 tracking-tight">Drive Assistant</h1>
              <p className="text-xs text-gray-500 font-medium">Powered by Gemini 3 Pro</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
             {files.length > 0 && (
                <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium border border-green-200">
                   {files.length} Sources Active
                </span>
             )}
          </div>
        </header>

        {/* Messages */}
        <ChatMessageList 
          messages={messages} 
          isLoading={isLoading} 
          onPlayAudio={playTTS}
          playingMessageId={playingMessageId}
        />

        {/* Input Area */}
        <div className="p-6 bg-white border-t border-gray-200">
          <div className="max-w-4xl mx-auto relative flex items-center gap-3">
             <VoiceControls 
               onTranscript={(text) => handleSendMessage(text)} 
               isProcessing={isLoading}
             />
             
             <div className="flex-1 relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(input)}
                  placeholder={files.length === 0 ? "Select files to enable context..." : "Ask about your files..."}
                  className="w-full bg-gray-50 text-gray-800 placeholder-gray-400 border border-gray-200 rounded-full py-3.5 pl-5 pr-12 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-inner"
                  disabled={isLoading}
                />
                <button 
                  onClick={() => handleSendMessage(input)}
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                >
                  <span className="material-icons">send</span>
                </button>
             </div>
          </div>
          <div className="text-center mt-2">
             <p className="text-[10px] text-gray-400">
               The AI will answer based on your uploaded files. Audio responses are generated automatically.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;