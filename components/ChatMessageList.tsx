import React from 'react';
import { ChatMessage, MessageRole } from '../types';
import ReactMarkdown from 'react-markdown';

interface ChatMessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onPlayAudio: (messageId: string, text: string) => void;
  playingMessageId: string | null;
}

const ChatMessageList: React.FC<ChatMessageListProps> = ({ 
  messages, 
  isLoading, 
  onPlayAudio, 
  playingMessageId 
}) => {
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {messages.length === 0 && (
        <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
          <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center">
            <span className="material-icons text-3xl text-indigo-400">auto_awesome</span>
          </div>
          <p className="text-center max-w-sm">
            Hello! I'm your Drive Assistant. I can answer questions about your files. 
            <br />
            Select your source files on the left to get started.
          </p>
        </div>
      )}

      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex gap-4 ${msg.role === MessageRole.USER ? 'flex-row-reverse' : ''}`}
        >
          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
            msg.role === MessageRole.USER 
              ? 'bg-indigo-600 text-white' 
              : 'bg-teal-500 text-white'
          }`}>
            <span className="material-icons text-sm">
              {msg.role === MessageRole.USER ? 'person' : 'smart_toy'}
            </span>
          </div>

          <div className={`flex flex-col max-w-[80%] ${msg.role === MessageRole.USER ? 'items-end' : 'items-start'}`}>
            <div className={`p-4 rounded-2xl shadow-sm text-sm leading-relaxed ${
              msg.role === MessageRole.USER
                ? 'bg-indigo-600 text-white rounded-tr-sm'
                : 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
            }`}>
              {msg.role === MessageRole.MODEL ? (
                <ReactMarkdown 
                  components={{
                    p: ({children}) => <p className="mb-2 last:mb-0">{children}</p>,
                    ul: ({children}) => <ul className="list-disc pl-4 mb-2">{children}</ul>,
                    ol: ({children}) => <ol className="list-decimal pl-4 mb-2">{children}</ol>,
                    a: ({href, children}) => <a href={href} className="text-blue-500 underline" target="_blank" rel="noreferrer">{children}</a>
                  }}
                >
                  {msg.text}
                </ReactMarkdown>
              ) : (
                msg.text
              )}
            </div>
            
            {msg.role === MessageRole.MODEL && (
              <button
                onClick={() => onPlayAudio(msg.id, msg.text)}
                className={`mt-2 flex items-center gap-1 text-xs font-medium transition-colors ${
                  playingMessageId === msg.id 
                    ? 'text-teal-600 animate-pulse' 
                    : 'text-gray-400 hover:text-teal-600'
                }`}
                disabled={playingMessageId === msg.id}
              >
                <span className="material-icons text-base">
                  {playingMessageId === msg.id ? 'graphic_eq' : 'volume_up'}
                </span>
                {playingMessageId === msg.id ? 'Playing...' : 'Read Aloud'}
              </button>
            )}
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-teal-500 flex items-center justify-center flex-shrink-0">
             <span className="material-icons text-sm text-white animate-spin">sync</span>
          </div>
          <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-2">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatMessageList;
