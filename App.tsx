import React, { useState, useEffect, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { generateImageDescription, generateVeoVideo, fetchVideoBlob } from './services/geminiService';
import { AspectRatio } from './types';
import { 
  Sparkles, 
  Video, 
  Key, 
  Loader2, 
  Wand2, 
  Download, 
  PlayCircle 
} from 'lucide-react';

const App: React.FC = () => {
  const [hasApiKey, setHasApiKey] = useState(false);
  const [checkingKey, setCheckingKey] = useState(true);
  
  // Image State
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  
  // Text State
  const [generatedImagePrompt, setGeneratedImagePrompt] = useState<string>('');
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [videoPrompt, setVideoPrompt] = useState<string>('');
  
  // Video Generation State
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.LANDSCAPE);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  // 1. API Key Handling
  const checkApiKey = useCallback(async () => {
    setCheckingKey(true);
    try {
      if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      } else {
        // Fallback for dev environments without the AI Studio wrapper
        console.warn("AI Studio environment not detected.");
        setHasApiKey(false);
      }
    } catch (e) {
      console.error("Error checking API key", e);
      setHasApiKey(false);
    } finally {
      setCheckingKey(false);
    }
  }, []);

  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);

  const handleSelectKey = async () => {
    try {
      if (window.aistudio && window.aistudio.openSelectKey) {
        await window.aistudio.openSelectKey();
        // Assume success after dialog interaction, but check again to be safe
        await checkApiKey();
        // Optimistic update if check fails due to race condition, though checkApiKey usually handles it
        setHasApiKey(true); 
      } else {
        alert("This feature is only available within the Google AI Studio environment.");
      }
    } catch (e) {
        console.error("Key selection failed", e);
        // Force retry logic if needed
        setError("키 선택 중 오류가 발생했습니다. 다시 시도해 주세요.");
    }
  };

  // 2. Handlers
  const handleImageSelected = (base64: string, mimeType: string) => {
    setImageBase64(base64);
    setImageMimeType(mimeType);
    setGeneratedImagePrompt('');
    setGeneratedVideoUrl(null);
    setError(null);
  };

  const handleClearImage = () => {
    setImageBase64(null);
    setImageMimeType(null);
    setGeneratedImagePrompt('');
    setVideoPrompt('');
    setGeneratedVideoUrl(null);
  };

  const handleGenerateImagePrompt = async () => {
    if (!imageBase64 || !imageMimeType) return;
    
    setIsGeneratingPrompt(true);
    setError(null);
    try {
      const description = await generateImageDescription(imageBase64, imageMimeType);
      setGeneratedImagePrompt(description);
      // Automatically suggest the description as a starting point for video if video prompt is empty
      if (!videoPrompt) {
        setVideoPrompt(description.slice(0, 150) + "..."); // Truncate for initial view
      }
    } catch (e: any) {
      setError(e.message || "이미지 프롬프트 생성 실패");
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!imageBase64 || !imageMimeType || !videoPrompt) {
        setError("이미지와 동영상 프롬프트가 모두 필요합니다.");
        return;
    }

    setIsGeneratingVideo(true);
    setGeneratedVideoUrl(null);
    setError(null);
    setStatusMessage("동영상 생성 요청 중...");

    try {
      // 1. Request Video Generation
      const videoUri = await generateVeoVideo(imageBase64, imageMimeType, videoPrompt, aspectRatio);
      
      setStatusMessage("동영상 다운로드 및 처리 중...");
      
      // 2. Fetch the actual blob securely
      const blobUrl = await fetchVideoBlob(videoUri);
      setGeneratedVideoUrl(blobUrl);

    } catch (e: any) {
        if (e.message?.includes("Requested entity was not found")) {
            setHasApiKey(false);
            setError("API 키가 유효하지 않거나 만료되었습니다. 키를 다시 선택해주세요.");
        } else {
            setError(e.message || "동영상 생성 중 오류가 발생했습니다.");
        }
    } finally {
      setIsGeneratingVideo(false);
      setStatusMessage('');
    }
  };

  // 3. UI Renders
  if (checkingKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <Loader2 className="animate-spin text-purple-500" size={48} />
      </div>
    );
  }

  if (!hasApiKey) {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-6 text-center">
            <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 shadow-2xl max-w-lg w-full">
                <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-purple-400">
                    <Key size={32} />
                </div>
                <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    API 키가 필요합니다
                </h1>
                <p className="text-slate-400 mb-8 leading-relaxed">
                    Veo 비디오 생성 모델을 사용하려면 결제가 가능한 Google Cloud 프로젝트와 연결된 API 키가 필요합니다.
                </p>
                <div className="flex flex-col gap-4">
                    <button 
                        onClick={handleSelectKey}
                        className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-3 px-6 rounded-xl transition-all transform hover:scale-[1.02] shadow-lg shadow-purple-500/25"
                    >
                        API 키 선택하기
                    </button>
                    <a 
                        href="https://ai.google.dev/gemini-api/docs/billing" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-slate-500 hover:text-purple-400 transition-colors underline"
                    >
                        결제 및 API 키 정보 확인하기
                    </a>
                </div>
            </div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 selection:bg-purple-500/30">
        {/* Header */}
        <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
            <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Video className="text-purple-400" size={24} />
                    <span className="text-xl font-bold tracking-tight">Veo Animator</span>
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-xs font-mono bg-slate-800 px-2 py-1 rounded text-slate-400 border border-slate-700">
                        Model: veo-3.1-fast
                    </span>
                    <button 
                        onClick={handleSelectKey}
                        className="text-xs text-slate-400 hover:text-white transition-colors"
                    >
                        키 변경
                    </button>
                </div>
            </div>
        </header>

        <main className="max-w-4xl mx-auto px-6 py-12">
            <div className="grid gap-12">
                
                {/* Step 1: Upload */}
                <section>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold border border-blue-500/30">1</div>
                        <h2 className="text-2xl font-semibold">이미지 업로드</h2>
                    </div>
                    <ImageUploader 
                        onImageSelected={handleImageSelected} 
                        onClear={handleClearImage}
                    />
                </section>

                {/* Step 2: Image Analysis (Optional but recommended by prompt) */}
                {imageBase64 && (
                    <section className="animate-fade-in-up">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-8 h-8 rounded-full bg-pink-500/20 text-pink-400 flex items-center justify-center font-bold border border-pink-500/30">2</div>
                            <h2 className="text-2xl font-semibold">이미지 프롬프트 생성</h2>
                        </div>
                        <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
                            <p className="text-slate-400 mb-4 text-sm">
                                AI가 업로드된 이미지를 분석하여 자세한 묘사를 생성합니다. 이 묘사는 동영상 생성 시 참고자료로 활용됩니다.
                            </p>
                            
                            <div className="mb-4">
                                <textarea
                                    value={generatedImagePrompt}
                                    readOnly
                                    placeholder="이미지 분석 결과가 여기에 표시됩니다..."
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-slate-300 focus:outline-none min-h-[100px] resize-none text-sm"
                                />
                            </div>

                            <button
                                onClick={handleGenerateImagePrompt}
                                disabled={isGeneratingPrompt}
                                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                            >
                                {isGeneratingPrompt ? (
                                    <>
                                        <Loader2 className="animate-spin" size={16} />
                                        분석 중...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={16} className="text-pink-400" />
                                        이미지 분석 실행
                                    </>
                                )}
                            </button>
                        </div>
                    </section>
                )}

                {/* Step 3: Video Prompt & Generation */}
                {imageBase64 && (
                    <section className="animate-fade-in-up">
                         <div className="flex items-center gap-3 mb-4">
                            <div className="w-8 h-8 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold border border-purple-500/30">3</div>
                            <h2 className="text-2xl font-semibold">동영상 생성</h2>
                        </div>

                        <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 space-y-6">
                            {/* Prompt Input */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    동영상 프롬프트 <span className="text-red-400">*</span>
                                </label>
                                <textarea
                                    value={videoPrompt}
                                    onChange={(e) => setVideoPrompt(e.target.value)}
                                    placeholder="예: 물이 흐르는 소리와 함께 카메라가 천천히 줌인합니다. / 나비가 날개를 펄럭입니다."
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-4 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none min-h-[120px]"
                                />
                                <p className="text-xs text-slate-500 mt-2 text-right">
                                    팁: 움직임, 카메라 앵글, 분위기를 구체적으로 묘사하세요.
                                </p>
                            </div>

                            {/* Aspect Ratio Selection */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-3">
                                    화면 비율
                                </label>
                                <div className="flex gap-4">
                                    <button
                                        onClick={() => setAspectRatio(AspectRatio.LANDSCAPE)}
                                        className={`flex-1 py-3 px-4 rounded-xl border transition-all ${
                                            aspectRatio === AspectRatio.LANDSCAPE
                                                ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                                                : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'
                                        }`}
                                    >
                                        <span className="block font-bold mb-1">가로 (16:9)</span>
                                        <div className="w-12 h-7 border-2 border-current rounded mx-auto opacity-50"></div>
                                    </button>
                                    <button
                                        onClick={() => setAspectRatio(AspectRatio.PORTRAIT)}
                                        className={`flex-1 py-3 px-4 rounded-xl border transition-all ${
                                            aspectRatio === AspectRatio.PORTRAIT
                                                ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                                                : 'bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-600'
                                        }`}
                                    >
                                        <span className="block font-bold mb-1">세로 (9:16)</span>
                                        <div className="w-7 h-10 border-2 border-current rounded mx-auto opacity-50"></div>
                                    </button>
                                </div>
                            </div>

                            {/* Error Message */}
                            {error && (
                                <div className="p-4 bg-red-900/30 border border-red-800/50 rounded-xl text-red-200 text-sm">
                                    ⚠️ {error}
                                </div>
                            )}

                            {/* Generate Button */}
                            <button
                                onClick={handleGenerateVideo}
                                disabled={isGeneratingVideo || !videoPrompt.trim()}
                                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-xl transition-all shadow-lg shadow-purple-900/20 flex items-center justify-center gap-3"
                            >
                                {isGeneratingVideo ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} />
                                        {statusMessage || "생성 중..."}
                                    </>
                                ) : (
                                    <>
                                        <Wand2 size={20} />
                                        동영상 생성하기
                                    </>
                                )}
                            </button>
                        </div>
                    </section>
                )}

                {/* Step 4: Result */}
                {generatedVideoUrl && (
                    <section className="animate-fade-in-up scroll-mt-24" id="result">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-8 h-8 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center font-bold border border-green-500/30">4</div>
                            <h2 className="text-2xl font-semibold text-green-400">완성된 동영상</h2>
                        </div>
                        
                        <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-2xl shadow-green-900/10">
                            <div className={`relative mx-auto overflow-hidden rounded-lg shadow-lg bg-black ${aspectRatio === AspectRatio.LANDSCAPE ? 'aspect-video w-full' : 'aspect-[9/16] max-w-sm'}`}>
                                <video 
                                    src={generatedVideoUrl} 
                                    controls 
                                    autoPlay 
                                    loop 
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <div className="flex justify-end mt-6">
                                <a 
                                    href={generatedVideoUrl} 
                                    download={`veo-video-${Date.now()}.mp4`}
                                    className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
                                >
                                    <Download size={18} />
                                    동영상 다운로드
                                </a>
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </main>
        
        {/* Footer */}
        <footer className="py-8 text-center text-slate-600 text-sm border-t border-slate-900 bg-slate-950">
            <p>Powered by Google Gemini & Veo</p>
        </footer>
    </div>
  );
};

export default App;