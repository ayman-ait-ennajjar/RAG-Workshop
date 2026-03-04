import React, { useState, useRef, useEffect } from 'react';
import { Send, FileText, Upload, AlertCircle, Bot, User, Loader2 } from 'lucide-react';
import { uploadPDF, askQuestion } from './services/apiService';
import { Message, LoadingState } from './types';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Hello! Please upload a PDF to get started, or ask me a question if you have already ingested a document.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState<LoadingState>('idle');
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Please upload a valid PDF file.');
      return;
    }

    setLoading('ingesting');
    setError(null);

    try {
      await uploadPDF(file);
      setMessages(prev => [...prev, { role: 'system', content: `Successfully ingested: ${file.name}` }]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to ingest PDF. Is the backend running?');
    } finally {
      setLoading('idle');
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || loading !== 'idle') return;

    const question = input.trim();
    setInput('');
    setError(null);
    setLoading('asking');

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: question }]);

    try {
      const response = await askQuestion(question);
      setMessages(prev => [...prev, { role: 'assistant', content: response.answer }]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to get an answer. Is the backend running?');
      // Optionally remove the user message if it failed, or show an error state in chat
      setMessages(prev => [...prev, { role: 'system', content: `Error: ${err.message || 'Connection failed'}` }]);
    } finally {
      setLoading('idle');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto bg-white shadow-xl overflow-hidden md:rounded-lg md:my-4 md:h-[95vh] border border-gray-200">
      
      {/* Header */}
      <header className="bg-white border-b border-gray-100 p-4 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg leading-tight">RAG Assistant</h1>
            <p className="text-xs text-gray-500">Connected to 127.0.0.1:8000</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileUpload}
            className="hidden"
            ref={fileInputRef}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={loading === 'ingesting'}
            className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-medium rounded-md transition-colors border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 disabled:opacity-50"
          >
            {loading === 'ingesting' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            {loading === 'ingesting' ? 'Ingesting...' : 'Upload PDF'}
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50 scroll-smooth">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex max-w-[85%] md:max-w-[75%] gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                msg.role === 'user' ? 'bg-blue-600' : msg.role === 'assistant' ? 'bg-emerald-600' : 'bg-gray-400'
              }`}>
                {msg.role === 'user' ? (
                  <User className="w-5 h-5 text-white" />
                ) : msg.role === 'assistant' ? (
                  <Bot className="w-5 h-5 text-white" />
                ) : (
                  <FileText className="w-4 h-4 text-white" />
                )}
              </div>

              {/* Message Bubble */}
              <div
                className={`p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : msg.role === 'assistant'
                    ? 'bg-white border border-gray-100 text-gray-800 rounded-tl-none'
                    : 'bg-gray-100 text-gray-600 text-xs py-2 px-4 rounded-full mx-auto' 
                }`}
              >
                {msg.role !== 'system' ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : (
                    <div className="flex items-center gap-2">
                        <span>{msg.content}</span>
                    </div>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {loading === 'asking' && (
           <div className="flex w-full justify-start">
             <div className="flex max-w-[85%] gap-3 flex-row">
               <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center shrink-0">
                 <Bot className="w-5 h-5 text-white" />
               </div>
               <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                 <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                 </div>
               </div>
             </div>
           </div>
        )}
        
        {error && (
            <div className="flex justify-center my-4">
                <div className="bg-red-50 text-red-600 text-xs px-4 py-2 rounded-full border border-red-100 flex items-center gap-2">
                    <AlertCircle className="w-3 h-3" />
                    {error}
                </div>
            </div>
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="bg-white p-4 border-t border-gray-100 shrink-0">
        <div className="relative flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading !== 'idle'}
            placeholder={loading === 'ingesting' ? "Wait for ingestion to complete..." : "Ask a question about your documents..."}
            className="w-full bg-gray-50 text-gray-900 placeholder-gray-400 border border-gray-200 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || loading !== 'idle'}
            className="absolute right-2 p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-2 text-center">
            <p className="text-[10px] text-gray-400">
                Ensure your backend is running at <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-500">http://127.0.0.1:8000</code>
            </p>
        </div>
      </footer>
    </div>
  );
}