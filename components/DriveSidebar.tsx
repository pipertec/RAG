import React, { useRef } from 'react';
import { FileReference } from '../types';
import { fileToBase64, formatFileSize, getIconForMimeType } from '../utils/fileUtils';

interface DriveSidebarProps {
  files: FileReference[];
  setFiles: React.Dispatch<React.SetStateAction<FileReference[]>>;
}

const DriveSidebar: React.FC<DriveSidebarProps> = ({ files, setFiles }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const newFiles: FileReference[] = [];
      for (let i = 0; i < event.target.files.length; i++) {
        const file = event.target.files[i];
        // Basic validation for types mentioned in prompt
        // jpg,bmp,gif,mp4,mp3, PDF,DOCX,doc,txt,csv
        const validTypes = [
          'image/', 'video/', 'audio/', 'application/pdf', 
          'text/', 'application/msword', 
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/csv', 'application/vnd.ms-excel'
        ];
        
        // Loose check
        const isValid = validTypes.some(t => file.type.startsWith(t) || file.type === t) || file.name.endsWith('.csv') || file.name.endsWith('.doc');

        if (isValid) {
          try {
            const base64 = await fileToBase64(file);
            newFiles.push({
              id: Math.random().toString(36).substr(2, 9),
              name: file.name,
              type: file.type,
              size: file.size,
              data: base64,
              mimeType: file.type || 'application/octet-stream' // Fallback
            });
          } catch (e) {
            console.error("Failed to read file", file.name, e);
          }
        }
      }
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full flex-shrink-0">
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-2 text-indigo-600">
          <span className="material-icons">folder_shared</span>
          <h2 className="font-semibold text-lg">Drive Sources</h2>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          Select a folder or files to use as the knowledge base for the chatbot.
        </p>
        
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          multiple
          // @ts-ignore - webkitdirectory is standard in most modern browsers but not in TS definition
          webkitdirectory=""
          className="hidden"
        />
        
        {/* We also need a standard multiple file fallback for when folder selection is weird */}
        <input
           type="file"
           id="multi-file-input"
           onChange={handleFileSelect}
           multiple
           className="hidden"
        />

        <div className="flex gap-2">
           <button
            onClick={() => document.getElementById('multi-file-input')?.click()}
            className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <span className="material-icons text-sm">add</span>
            Add Files
          </button>
           <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
            title="Simulate adding a whole folder"
          >
            <span className="material-icons text-sm">create_new_folder</span>
            Folder
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {files.length === 0 ? (
          <div className="text-center py-10 opacity-50">
            <span className="material-icons text-4xl text-gray-300 mb-2">snippet_folder</span>
            <p className="text-sm text-gray-400">No sources selected.<br/>Add files to start.</p>
          </div>
        ) : (
          files.map(file => (
            <div key={file.id} className="group flex items-start gap-3 p-3 rounded-lg border border-gray-100 bg-gray-50 hover:bg-white hover:border-indigo-100 hover:shadow-sm transition-all">
              <span className="material-icons text-gray-400 group-hover:text-indigo-500 mt-0.5">
                {getIconForMimeType(file.mimeType)}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 truncate">{file.name}</p>
                <p className="text-xs text-gray-400">{formatFileSize(file.size)}</p>
              </div>
              <button 
                onClick={() => removeFile(file.id)}
                className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition-opacity"
              >
                <span className="material-icons text-sm">close</span>
              </button>
            </div>
          ))
        )}
      </div>
      
      <div className="p-4 border-t border-gray-100 bg-gray-50">
        <div className="flex items-center gap-2 text-xs text-gray-500">
           <span className="material-icons text-sm text-green-500">check_circle</span>
           <span>RAG Active: Using {files.length} sources</span>
        </div>
      </div>
    </div>
  );
};

export default DriveSidebar;
