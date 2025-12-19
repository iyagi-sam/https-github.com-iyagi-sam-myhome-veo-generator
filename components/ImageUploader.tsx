import React, { useState } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';

interface ImageUploaderProps {
  onImageSelected: (base64: string, mimeType: string) => void;
  onClear: () => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelected, onClear }) => {
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 업로드할 수 있습니다.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setPreview(result);
      
      // Extract base64 data and mime type
      // result format: "data:image/jpeg;base64,/9j/4AAQSk..."
      const parts = result.split(',');
      const mimeType = parts[0].split(':')[1].split(';')[0];
      const base64Data = parts[1];
      
      onImageSelected(base64Data, mimeType);
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    setPreview(null);
    onClear();
  };

  if (preview) {
    return (
      <div className="relative w-full max-w-md mx-auto mb-6 group">
        <img 
          src={preview} 
          alt="Uploaded preview" 
          className="w-full h-auto rounded-xl shadow-lg border border-slate-700"
        />
        <button
          onClick={handleClear}
          className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full transition-colors backdrop-blur-sm"
        >
          <X size={20} />
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto mb-6">
      <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-slate-700 border-dashed rounded-xl cursor-pointer bg-slate-800/50 hover:bg-slate-800 transition-colors group">
        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-slate-400 group-hover:text-purple-400 transition-colors">
          <Upload className="w-10 h-10 mb-3" />
          <p className="mb-2 text-sm font-semibold">클릭하여 이미지 업로드</p>
          <p className="text-xs text-slate-500">PNG, JPG, WEBP (최대 10MB)</p>
        </div>
        <input 
          type="file" 
          className="hidden" 
          accept="image/*"
          onChange={handleFileChange}
        />
      </label>
    </div>
  );
};