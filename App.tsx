
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  Video as VideoIcon,
  Mic,
  MicOff,
  Search, 
  Loader2, 
  X, 
  MessageSquare, 
  History, 
  Sparkles,
  RefreshCcw,
  Zap,
  Type,
  Utensils,
  Volume2,
  Eye,
  Brain,
  Clock,
  BookOpen,
  Move,
  Heart,
  Accessibility,
  Info,
  AlertCircle,
  ShieldAlert,
  Layers,
  Monitor,
  ChevronRight,
  GanttChartSquare,
  Target,
  Download,
  FileText,
  FileCode,
  Printer,
  ChevronDown,
  Settings2,
  Stamp,
  Filter,
  Package,
  FileImage,
  Wand2,
  Camera,
  Play,
  Square,
  CheckCircle2,
  Layout,
  MousePointer2,
  Lightbulb,
  Tags
} from 'lucide-react';
import { 
  AnalysisState, 
  AnalysisResult, 
  QuickAction, 
  AppTab, 
  TimestampedInsight, 
  WatermarkConfig, 
  CommanderConfig, 
  VoiceCommandEntry, 
  HistoryTab,
  AnalysisPreset,
  DetectedRegion,
  CinematicBlueprintData
} from './types';
import { geminiService } from './services/geminiService';
import ReactMarkdown from 'react-markdown';
import JSZip from 'jszip';

const PlusCircle = ({className}: {className?: string}) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
  </svg>
);

const IconMap: Record<string, any> = { 
  Zap, Type, Search, Utensils, Heart, Clock, BookOpen, Move, Info, Monitor, 
  Layers, GanttChartSquare, Target, Layout, FileText, ImageIcon, Package 
};

const IMAGE_ACTIONS: QuickAction[] = [
  { id: 'describe', label: 'DESCRIBE', prompt: 'Provide a detailed technical description. Also, identify key regions of interest and describe their spatial coordinates [ymin, xmin, ymax, xmax] as percentages.', icon: 'Zap', color: 'text-blue-500' },
  { id: 'ocr', label: 'EXTRACT TEXT', prompt: 'Perform OCR and preserve the layout. Provide a JSON-like list of blocks with text, x, y, width, and height as percentages of the total image.', icon: 'Layout', color: 'text-emerald-500' },
  { id: 'objects', label: 'IDENTIFY OBJECTS', prompt: 'List all significant objects and provide their bounding boxes [ymin, xmin, ymax, xmax] as percentages.', icon: 'Target', color: 'text-amber-500' },
  { id: 'food', label: 'RECIPE/FOOD', prompt: 'Identify food items, portions, and nutritional data. Locate specific ingredients on the image.', icon: 'Utensils', color: 'text-rose-500' },
  { id: 'sentiment', label: 'ATMOSPHERE', prompt: 'Analyze the mood, lighting, and emotional atmosphere.', icon: 'Heart', color: 'text-purple-500' },
  { id: 'meta', label: 'TECHNICAL META', prompt: 'Estimate focal length, lighting setup, and camera positioning.', icon: 'Info', color: 'text-cyan-500' },
];

const ANALYSIS_PRESETS: AnalysisPreset[] = [
  { id: 'doc', label: 'Document Scan', icon: 'FileText', prompt: 'Analyze this as a formal document. Extract text blocks, preserve layout, and identify signatures or stamps.', description: 'OCR & Layout analysis' },
  { id: 'prod', label: 'Product Photo', icon: 'Package', prompt: 'Analyze this product image. Identify product features, text on packaging, materials, and quality of lighting.', description: 'Commerce optimization' },
  { id: 'art', label: 'Artwork', icon: 'ImageIcon', prompt: 'Analyze this artwork. Discuss style, brushwork, composition, and historical context if applicable.', description: 'Aesthetic evaluation' },
  { id: 'tech', label: 'Technical Diagram', icon: 'Monitor', prompt: 'Explain this technical diagram or blueprint. Identify components, labels, and flow relationships.', description: 'Technical breakdown' },
];

const VIDEO_ACTIONS: QuickAction[] = [
  { id: 'timeline', label: 'SCENE DETECTION', prompt: 'Identify every major scene change in this video. For each scene, provide a timestamp [MM:SS], a descriptive title, and a brief summary of the scene context and visual setting.', icon: 'Layers', color: 'text-blue-500' },
  { id: 'tracking', label: 'OBJECT TRACKER', prompt: 'Track moving objects. List timestamps [MM:SS] when significant objects appear or move significantly.', icon: 'Target', color: 'text-cyan-500' },
  { id: 'narrative', label: 'NARRATIVE ARC', prompt: 'Detect inciting incident, climax, and resolution in this clip.', icon: 'BookOpen', color: 'text-amber-500' },
  { id: 'motion', label: 'MOTION PROFILE', prompt: 'Analyze camera work (pans, tilts, zooms) and subject speed. List timestamps for camera movement shifts.', icon: 'Move', color: 'text-rose-500' },
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('image');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileMimeType, setFileMimeType] = useState<string>('');
  const [base64Data, setBase64Data] = useState<string>('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [state, setState] = useState<AnalysisState>(AnalysisState.IDLE);
  const [result, setResult] = useState<string | null>(null);
  const [insights, setInsights] = useState<TimestampedInsight[]>([]);
  const [regions, setRegions] = useState<DetectedRegion[]>([]);
  const [blueprint, setBlueprint] = useState<CinematicBlueprintData | null>(null);
  const [showOverlay, setShowOverlay] = useState(true);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const [suggestingPrompts, setSuggestingPrompts] = useState(false);
  const [suggestedPrompts, setSuggestedPrompts] = useState<string[]>([]);

  const [selectedInsightIdxs, setSelectedInsightIdxs] = useState<Set<number>>(new Set());
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [voiceHistory, setVoiceHistory] = useState<VoiceCommandEntry[]>([]);
  const [historyTab, setHistoryTab] = useState<HistoryTab>('archive');
  const [resultTab, setResultTab] = useState<'text' | 'production'>('text');
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'image' | 'video'>('all');
  const [error, setError] = useState<{ message: string; tips: string[] } | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isPresetsExpanded, setIsPresetsExpanded] = useState(true);
  const [isIndieMode, setIsIndieMode] = useState(false);
  const [viewfinderOpacity, setViewfinderOpacity] = useState(50);
  
  // Voice Commander
  const [isVoiceCommanderActive, setIsVoiceCommanderActive] = useState(false);
  const [voiceTranscription, setVoiceTranscription] = useState('');
  const [commanderConfig, setCommanderConfig] = useState<CommanderConfig>({
    wakeWords: ['station', 'neural'],
    sensitivity: 5
  });

  const [watermark, setWatermark] = useState<WatermarkConfig>({
    text: 'NEURAL_STATION_v2.5',
    opacity: 0.5,
    position: 'bottom-right',
    enabled: false
  });

  // Live Tab States
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState<string[]>([]);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        setVoiceTranscription(finalTranscript || interimTranscript);

        if (finalTranscript) {
          handleVoiceCommand(finalTranscript.toLowerCase());
          setTimeout(() => setVoiceTranscription(''), 2000);
        }
      };

      recognitionRef.current.onerror = () => setIsVoiceCommanderActive(false);
    }
  }, []);

  const handleVoiceCommand = (command: string) => {
    const wakeMatched = commanderConfig.wakeWords.length === 0 || 
      commanderConfig.wakeWords.some(w => command.includes(w.toLowerCase()));
    
    if (!wakeMatched) return;

    if (command.length < (10 - commanderConfig.sensitivity)) return;

    const actions = activeTab === 'image' ? IMAGE_ACTIONS : VIDEO_ACTIONS;
    const matchedAction = actions.find(a => command.includes(a.label.toLowerCase()) || command.includes(a.id.toLowerCase()));
    
    let entry: VoiceCommandEntry = { command, timestamp: Date.now() };

    if (matchedAction) {
      entry.triggeredAction = matchedAction.label;
      performAnalysis(matchedAction.prompt);
    } else if (command.includes('analyze') || command.includes('start')) {
      if (customPrompt.trim()) performAnalysis(customPrompt);
      else performAnalysis(actions[0].prompt);
      entry.triggeredAction = 'Analysis';
    } else if (command.includes('reset') || command.includes('clear')) {
      setSelectedFile(null);
      setResult(null);
      entry.triggeredAction = 'Reset';
    }

    setVoiceHistory(prev => [entry, ...prev.slice(0, 49)]);
  };

  useEffect(() => {
    if (isVoiceCommanderActive) recognitionRef.current?.start();
    else recognitionRef.current?.stop();
  }, [isVoiceCommanderActive]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const fullBase64 = event.target?.result as string;
        setSelectedFile(fullBase64);
        setBase64Data(fullBase64.split(',')[1]);
        setFileMimeType(file.type);
        setResult(null);
        setInsights([]);
        setRegions([]);
        setSelectedInsightIdxs(new Set());
        setError(null);
        setState(AnalysisState.IDLE);
        setSuggestedPrompts([]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setWatermark(prev => ({ ...prev, logoUrl: event.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const parseRegionsFromText = (text: string): DetectedRegion[] => {
    const parsed: DetectedRegion[] = [];
    const boxRegex = /\[(\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})\]\s*(.*?)(?=\n|\[|$)/g;
    let match;
    while ((match = boxRegex.exec(text)) !== null) {
      const [_, y1, x1, y2, x2, label] = match;
      const y = parseInt(y1);
      const x = parseInt(x1);
      const height = parseInt(y2) - y;
      const width = parseInt(x2) - x;
      parsed.push({
        id: Math.random().toString(36).substr(2, 9),
        label: label.trim() || 'Detected Region',
        description: `Region at (${x}%, ${y}%) with size ${width}x${height}`,
        x, y, width, height
      });
    }

    if (parsed.length === 0) {
      try {
        const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/);
        if (jsonMatch) {
          const data = JSON.parse(jsonMatch[1]);
          if (data.blocks && Array.isArray(data.blocks)) {
            data.blocks.forEach((block: any) => {
              parsed.push({
                id: Math.random().toString(36).substr(2, 9),
                label: block.text?.substring(0, 20) || 'Text Block',
                description: block.text || '',
                x: block.x, y: block.y, width: block.width, height: block.height
              });
            });
          }
        }
      } catch(e) {}
    }
    return parsed;
  };

  const performAnalysis = useCallback(async (prompt: string) => {
    if (!base64Data || !fileMimeType) return;
    setState(AnalysisState.ANALYZING);
    setError(null);
    setResult(null);
    setInsights([]);
    setRegions([]);
    setBlueprint(null);
    setSelectedInsightIdxs(new Set());
    try {
      // Single Analysis via FreeLLM API
      const text = await geminiService.analyzeMedia(base64Data, fileMimeType, prompt, 'gemini-2.5-flash', isIndieMode);
      
      // Attempt to extract the JSON blueprint segment
      let parsedBlueprint: CinematicBlueprintData | null = null;
      let cleanText = text;
      try {
        const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/);
        if (jsonMatch) {
          const data = JSON.parse(jsonMatch[1]);
          if (data.lights && data.camera && data.aiParameters) {
            parsedBlueprint = data;
            setBlueprint(data);
            // Optionally clean raw JSON from chatbot output text to keep rendering clean
            cleanText = text.replace(/```json\n([\s\S]*?)\n```/, "").trim();
          }
        }
      } catch (e) {
        console.error("Failed to parse blueprint JSON:", e);
      }

      setResult(cleanText);
      
      let parsedInsights: TimestampedInsight[] = [];
      let parsedRegions: DetectedRegion[] = [];

      if (activeTab === 'video') {
        const regex = /\[(\d{1,2}):(\d{2})\]\s*(.*?)(?=\n|\[|$)/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
          parsedInsights.push({
            timestamp: parseInt(match[1]) * 60 + parseInt(match[2]),
            label: (match[3].split(':')[0] || 'Neural Marker').trim(),
            description: match[3].trim(),
            type: 'scene'
          });
        }
        setInsights(parsedInsights.sort((a,b) => a.timestamp - b.timestamp));
      } else if (activeTab === 'image') {
        parsedRegions = parseRegionsFromText(text);
        setRegions(parsedRegions);
      }

      setState(AnalysisState.SUCCESS);
      setHistory(prev => [{
        text: cleanText,
        timestamp: Date.now(),
        mediaUrl: selectedFile!,
        prompt,
        type: activeTab === 'image' ? 'image' : 'video',
        insights: parsedInsights,
        regions: parsedRegions,
        blueprint: parsedBlueprint || undefined
      }, ...prev.slice(0, 49)]);
    } catch (err: any) {
      setError({ 
        message: err.message || "Neural Link Error", 
        tips: ["Verify local server is active on port 3001", "Check browser console (F12) for network/CORS blocks"] 
      });
      setState(AnalysisState.ERROR);
    }
  }, [base64Data, fileMimeType, selectedFile, activeTab]);

  const suggestPromptImprovements = async () => {
    if (!base64Data) return;
    setSuggestingPrompts(true);
    try {
      const suggestionPrompt = `Based on this image and my current prompt: "${customPrompt}", suggest 3 creative and highly technical improvements to this prompt that would get better results from a visionary AI. Output only the suggested prompts as a JSON list.`;
      const response = await geminiService.analyzeMedia(base64Data, fileMimeType, suggestionPrompt, 'gemini-3-flash-preview');
      const jsonMatch = response.match(/\[([\s\S]*?)\]/);
      if (jsonMatch) {
        const list = JSON.parse(jsonMatch[0]);
        setSuggestedPrompts(list);
      }
    } catch(e) {
      console.error(e);
    } finally {
      setSuggestingPrompts(false);
    }
  };

  const handleTTS = useCallback(async () => {
    if (!result || isSpeaking) return;
    setIsSpeaking(true);
    try {
      const audioBytes = await geminiService.generateSpeech(result);
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const dataInt16 = new Int16Array(audioBytes.buffer);
      const frameCount = dataInt16.length;
      const buffer = audioContext.createBuffer(1, frameCount, 24000);
      const channelData = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i] / 32768.0;
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.onended = () => setIsSpeaking(false);
      source.start();
    } catch (err) {
      console.error("TTS Error:", err);
      setIsSpeaking(false);
    }
  }, [result, isSpeaking]);

  const exportData = (format: 'md' | 'txt' | 'pdf', partial: boolean = false) => {
    if (!result) return;
    if (format === 'pdf') {
      window.print();
      return;
    }

    let exportContent = result;
    if (partial && selectedInsightIdxs.size > 0) {
      const selected = insights.filter((_, idx) => selectedInsightIdxs.has(idx));
      exportContent = "# Selected Insights Report\n\n" + selected.map(i => `## [${Math.floor(i.timestamp/60)}:${(i.timestamp%60).toString().padStart(2, '0')}] ${i.label}\n${i.description}`).join('\n\n');
    }

    const blob = new Blob([exportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = partial ? `selected-insights.${format}` : `neural-analysis.${format}`;
    link.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const seekTo = (timestamp: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = timestamp;
      videoRef.current.play().catch(() => {});
    }
  };

  const archiveHistory = async () => {
    const zip = new JSZip();
    const folder = zip.folder("neural-archive");
    
    for (let i = 0; i < history.length; i++) {
      const item = history[i];
      const timestamp = new Date(item.timestamp).toISOString().replace(/[:.]/g, '-');
      const itemFolder = folder!.folder(`analysis-${timestamp}`);
      
      itemFolder!.file("analysis.md", item.text);
      itemFolder!.file("metadata.json", JSON.stringify({
        prompt: item.prompt,
        timestamp: item.timestamp,
        type: item.type,
        insights: item.insights
      }, null, 2));
      
      if (item.mediaUrl.startsWith('data:')) {
        const parts = item.mediaUrl.split(',');
        const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
        const ext = mime.split('/')[1] || 'png';
        itemFolder!.file(`media.${ext}`, parts[1], { base64: true });
      }
    }

    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Neural-Station-Archive-${Date.now()}.zip`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const toggleInsightSelection = (idx: number) => {
    const next = new Set(selectedInsightIdxs);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setSelectedInsightIdxs(next);
  };

  const startLiveFeed = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (liveVideoRef.current) liveVideoRef.current.srcObject = stream;
      setCameraStream(stream);
      setIsLiveActive(true);
      
      const session = await geminiService.connectLive({
        onmessage: (msg: any) => {
          if (msg.serverContent?.outputTranscription) {
            setLiveTranscript(prev => [...prev.slice(-20), msg.serverContent.outputTranscription.text]);
          } else if (msg.serverContent?.inputTranscription) {
            setLiveTranscript(prev => [...prev.slice(-20), `User: ${msg.serverContent.inputTranscription.text}`]);
          }
        },
        onopen: () => console.log('Live connected'),
        onclose: () => stopLiveFeed(),
        onerror: (err: any) => console.error(err)
      });

      const frameRate = 1; 
      const interval = setInterval(() => {
        if (!isLiveActive || !liveCanvasRef.current || !liveVideoRef.current) {
          clearInterval(interval);
          return;
        }
        const ctx = liveCanvasRef.current.getContext('2d');
        if (ctx) {
          ctx.drawImage(liveVideoRef.current, 0, 0, 320, 240);
          const data = liveCanvasRef.current.toDataURL('image/jpeg', 0.6);
          session.sendRealtimeInput({ media: { data: data.split(',')[1], mimeType: 'image/jpeg' } });
        }
      }, 1000 / frameRate);

    } catch (err) {
      console.error(err);
      setError({ message: "Camera Access Failed", tips: ["Check permissions", "Verify device"] });
    }
  };

  const stopLiveFeed = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsLiveActive(false);
  };

  const filteredHistory = history.filter(item => {
    const matchesQuery = item.text.toLowerCase().includes(historyQuery.toLowerCase()) || 
                         item.prompt.toLowerCase().includes(historyQuery.toLowerCase());
    const matchesFilter = historyFilter === 'all' || item.type === historyFilter;
    return matchesQuery && matchesFilter;
  });

  const getWatermarkPositionStyles = () => {
    switch(watermark.position) {
      case 'top-left': return 'top-4 left-4';
      case 'top-right': return 'top-4 right-4 text-right';
      case 'bottom-left': return 'bottom-4 left-4';
      case 'bottom-right': return 'bottom-4 right-4 text-right';
      case 'center': return 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center';
      default: return 'bottom-4 right-4';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050810] text-slate-100 selection:bg-blue-500/30 transition-all">
      {/* Voice Commander Overlay */}
      {isVoiceCommanderActive && (
        <div className="fixed top-16 left-0 w-full z-40 px-6 py-2 bg-emerald-500/10 backdrop-blur-md border-b border-emerald-500/20 flex items-center justify-center animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-4 max-w-2xl w-full">
            <Mic className="w-4 h-4 text-emerald-500 animate-pulse shrink-0" />
            <p className="text-[10px] font-black tracking-widest text-emerald-400 uppercase truncate">
              {voiceTranscription || 'Listening for neural triggers...'}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <nav className="h-auto min-h-16 py-4 md:py-0 px-4 md:px-6 border-b border-white/5 flex flex-wrap md:flex-nowrap items-center justify-between gap-4 shrink-0 relative z-50 bg-[#050810]/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.4)]">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <span className="hidden sm:inline-block text-xs font-black tracking-[0.3em] uppercase opacity-60">Neural Station</span>
        </div>

        <div className="flex bg-slate-900/80 p-1 rounded-lg border border-white/5">
          {(['image', 'video', 'live'] as AppTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setSelectedFile(null); setResult(null); setInsights([]); setRegions([]); setError(null); stopLiveFeed(); }}
              className={`px-4 py-1.5 rounded text-[10px] font-bold tracking-widest transition-all uppercase ${
                activeTab === tab ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsVoiceCommanderActive(!isVoiceCommanderActive)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all text-[9px] font-black tracking-widest uppercase ${isVoiceCommanderActive ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' : 'bg-slate-900 border-white/5 text-slate-500'}`}
          >
            <Mic className="w-3.5 h-3.5" />
            Commander
          </button>
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 text-slate-500 hover:text-white transition-colors"
          >
            <Settings2 className="w-5 h-5" />
          </button>
        </div>
      </nav>

      <main className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
        {/* Left Panel */}
        <div className="w-full md:w-[450px] shrink-0 border-b md:border-b-0 md:border-r border-white/5 flex flex-col md:overflow-hidden bg-[#060a14]">
          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-black tracking-[0.2em] text-blue-500 uppercase">Input Buffer</h3>
                {activeTab === 'image' && regions.length > 0 && (
                   <button 
                    onClick={() => setShowOverlay(!showOverlay)}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[8px] font-black tracking-widest uppercase transition-all ${showOverlay ? 'bg-blue-600 border-blue-400 text-white' : 'bg-slate-900 border-white/10 text-slate-600'}`}
                  >
                    <MousePointer2 className="w-3 h-3" /> Overlay {showOverlay ? 'On' : 'Off'}
                  </button>
                )}
              </div>
              <div className={`dashed-border min-h-[200px] relative flex flex-col items-center justify-center p-6 border-white/10 ${!selectedFile ? 'hover:bg-blue-600/5' : ''}`}>
                {selectedFile ? (
                  <div className="w-full relative group">
                    <div className="relative rounded-lg overflow-hidden border border-white/10">
                      {activeTab === 'image' ? (
                        <div className="relative">
                          <img src={selectedFile} className="w-full h-auto max-h-64 object-contain bg-black/40" />
                          
                          {showOverlay && regions.map((region) => (
                            <div 
                              key={region.id}
                              className={`absolute border-2 transition-all cursor-help ${hoveredRegion === region.id ? 'border-blue-400 bg-blue-500/10' : 'border-blue-500/30 bg-blue-500/5'}`}
                              style={{ top: `${region.y}%`, left: `${region.x}%`, width: `${region.width}%`, height: `${region.height}%` }}
                              onMouseEnter={() => setHoveredRegion(region.id)}
                              onMouseLeave={() => setHoveredRegion(null)}
                            >
                              <div className="absolute top-0 left-0 bg-blue-600 text-white text-[7px] px-1 font-black whitespace-nowrap -translate-y-full opacity-0 group-hover:opacity-100 transition-opacity">
                                {region.label}
                              </div>
                            </div>
                          ))}

                          {watermark.enabled && (
                            <div className={`absolute ${getWatermarkPositionStyles()} pointer-events-none select-none flex flex-col items-end gap-1`} style={{ opacity: watermark.opacity }}>
                              {watermark.logoUrl && <img src={watermark.logoUrl} className="h-6 w-auto object-contain mix-blend-difference" />}
                              {watermark.text && <span className="font-black text-white mix-blend-difference tracking-widest uppercase text-[9px]">{watermark.text}</span>}
                            </div>
                          )}
                        </div>
                      ) : (
                        <video ref={videoRef} src={selectedFile} className="w-full h-44 object-contain" onLoadedMetadata={(e) => setVideoDuration(e.currentTarget.duration)} onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)} />
                      )}
                    </div>
                    <button onClick={() => {setSelectedFile(null); setInsights([]); setResult(null); setRegions([]);}} className="absolute top-2 right-2 p-1.5 bg-red-600/90 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-10"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-blue-600 mb-2" />
                    <button onClick={() => fileInputRef.current?.click()} className="px-6 py-2 bg-blue-600/10 border border-blue-500/20 rounded text-[10px] font-black tracking-widest uppercase text-blue-400">Browse Files</button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                  </>
                )}
              </div>
            </section>

            <section className="pt-2">
              <button
                onClick={() => setIsIndieMode(!isIndieMode)}
                className={`w-full p-4 rounded-xl border transition-all flex flex-col items-center justify-center gap-2 relative overflow-hidden group ${isIndieMode ? 'bg-orange-500/10 border-orange-500/50 shadow-[0_0_20px_rgba(249,115,22,0.2)]' : 'bg-slate-900 border-white/5 hover:border-orange-500/30'}`}
              >
                <div className="flex items-center gap-2">
                  <Zap className={`w-5 h-5 ${isIndieMode ? 'text-orange-500 animate-pulse' : 'text-slate-600 group-hover:text-orange-400'}`} />
                  <span className={`text-[11px] font-black tracking-widest uppercase ${isIndieMode ? 'text-orange-400' : 'text-slate-500 group-hover:text-orange-300'}`}>Hack The Budget: Indie Mode</span>
                </div>
                {isIndieMode && <span className="text-[8px] font-bold text-orange-500/70 tracking-wider">Constraint Engine Active: Prosumer Gear Only</span>}
              </button>
            </section>

            {activeTab === 'image' && (
              <section className="space-y-4">
                <button 
                  onClick={() => setIsPresetsExpanded(!isPresetsExpanded)}
                  className="flex items-center justify-between w-full group cursor-pointer"
                >
                  <h3 className="text-[10px] font-black tracking-[0.2em] text-blue-500 uppercase group-hover:text-blue-400 transition-colors">Analysis Presets</h3>
                  <div className="flex items-center gap-2">
                    <Tags className="w-3 h-3 text-slate-600" />
                    <ChevronDown className={`w-3 h-3 text-slate-600 transition-transform duration-200 ${isPresetsExpanded ? '' : '-rotate-90'}`} />
                  </div>
                </button>
                
                {isPresetsExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                    {ANALYSIS_PRESETS.map((preset) => {
                      const Icon = IconMap[preset.icon];
                      return (
                        <button 
                          key={preset.id} 
                          disabled={!selectedFile || state === AnalysisState.ANALYZING}
                          onClick={() => performAnalysis(preset.prompt)}
                          className="flex flex-col items-start gap-2 p-3 rounded-xl border border-white/5 bg-slate-900/40 hover:bg-blue-600/10 hover:border-blue-500/30 transition-all text-left group disabled:opacity-20"
                        >
                          <div className="flex items-center gap-2">
                            <Icon className="w-3.5 h-3.5 text-blue-400" />
                            <span className="text-[9px] font-black tracking-widest text-slate-300 uppercase">{preset.label}</span>
                          </div>
                          <p className="text-[7px] text-slate-600 uppercase font-bold leading-tight">{preset.description}</p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <section className="space-y-4">
              <h3 className="text-[10px] font-black tracking-[0.2em] text-blue-500 uppercase">Extraction Modules</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(activeTab === 'image' ? IMAGE_ACTIONS : VIDEO_ACTIONS).map((action) => {
                  const Icon = IconMap[action.icon];
                  return (
                    <button key={action.id} disabled={!selectedFile || state === AnalysisState.ANALYZING} onClick={() => performAnalysis(action.prompt)} className="flex flex-col items-start gap-2 p-4 rounded-xl border border-white/5 bg-slate-900/40 hover:bg-slate-900 transition-all text-left group disabled:opacity-20">
                      <Icon className={`w-4 h-4 ${action.color}`} />
                      <span className="text-[9px] font-bold tracking-[0.1em] text-slate-400 group-hover:text-white uppercase">{action.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-4 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-black tracking-[0.2em] text-blue-500 uppercase">AI Prompt Assist</h3>
                <button 
                  onClick={suggestPromptImprovements}
                  disabled={!selectedFile || suggestingPrompts}
                  className="p-1 rounded bg-blue-600/10 text-blue-400 hover:bg-blue-600 hover:text-white transition-all disabled:opacity-50"
                  title="Improve prompt"
                >
                  {suggestingPrompts ? <Loader2 className="w-3 h-3 animate-spin" /> : <Lightbulb className="w-3 h-3" />}
                </button>
              </div>
              <div className="space-y-3">
                <textarea 
                  value={customPrompt} 
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Ask neural network anything..."
                  className="w-full bg-slate-950 border border-white/10 rounded-xl p-3 text-[10px] font-bold tracking-widest placeholder:text-slate-800 h-20 resize-none outline-none focus:border-blue-500/50"
                />
                
                {suggestedPrompts.length > 0 && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                    <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Suggested Improvements:</p>
                    <div className="flex flex-col gap-1">
                      {suggestedPrompts.map((p, i) => (
                        <button 
                          key={i} 
                          onClick={() => setCustomPrompt(p)}
                          className="p-2 text-left bg-blue-500/5 border border-blue-500/10 rounded text-[9px] text-blue-300 hover:bg-blue-500/20 transition-all font-medium"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  onClick={() => performAnalysis(customPrompt)}
                  disabled={!selectedFile || !customPrompt.trim() || state === AnalysisState.ANALYZING}
                  className="w-full py-2 bg-blue-600 text-white rounded-lg text-[10px] font-black uppercase tracking-[0.2em] hover:bg-blue-500 disabled:opacity-20 transition-all"
                >
                  Initiate Custom Link
                </button>
              </div>
            </section>
          </div>

          <div className="h-72 border-t border-white/10 bg-black/40 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-white/5 flex gap-4">
              <button onClick={() => setHistoryTab('archive')} className={`text-[9px] font-black uppercase tracking-widest transition-all ${historyTab === 'archive' ? 'text-blue-500 border-b border-blue-500' : 'text-slate-600'}`}>Archive</button>
              <button onClick={() => setHistoryTab('voice')} className={`text-[9px] font-black uppercase tracking-widest transition-all ${historyTab === 'voice' ? 'text-emerald-500 border-b border-emerald-500' : 'text-slate-600'}`}>Voice Commands</button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
              {historyTab === 'archive' ? (
                <div className="space-y-3">
                  <div className="flex gap-2 mb-4">
                    <input type="text" value={historyQuery} onChange={(e) => setHistoryQuery(e.target.value)} placeholder="Search records..." className="flex-1 bg-slate-950 border border-white/5 rounded-lg px-3 py-1.5 text-[10px] outline-none" />
                  </div>
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                    {filteredHistory.map((item, idx) => (
                      <button key={idx} onClick={() => { setActiveTab(item.type); setSelectedFile(item.mediaUrl); setResult(item.text); setInsights(item.insights || []); setRegions(item.regions || []); setBlueprint(item.blueprint || null); }} className={`relative shrink-0 w-28 h-24 rounded-lg overflow-hidden border transition-all hover:scale-105 group ${selectedFile === item.mediaUrl ? 'border-blue-500' : 'border-white/5 grayscale'}`}>
                        {item.type === 'image' ? <img src={item.mediaUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-slate-900 flex items-center justify-center"><VideoIcon className="w-8 h-8 text-blue-500/50" /></div>}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {voiceHistory.map((v, i) => (
                    <div key={i} className="p-2 rounded bg-slate-900/40 border border-white/5 flex flex-col gap-1">
                      <div className="flex justify-between items-start">
                        <span className="text-[9px] font-black text-emerald-500 uppercase truncate">CMD: {v.command}</span>
                        <span className="text-[7px] text-slate-600">{new Date(v.timestamp).toLocaleTimeString()}</span>
                      </div>
                      {v.triggeredAction && <span className="text-[7px] font-bold text-slate-400 uppercase tracking-widest">Action: {v.triggeredAction}</span>}
                    </div>
                  ))}
                  {voiceHistory.length === 0 && <p className="text-[8px] text-slate-700 text-center py-8 font-black uppercase tracking-widest">No voice history</p>}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-white/5 flex justify-end">
              <button onClick={archiveHistory} className="flex items-center gap-2 text-[9px] font-black tracking-widest text-blue-400 uppercase hover:text-blue-300">
                <Package className="w-3 h-3" /> Archive Repository
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: Output */}
        <div className="flex-1 flex flex-col bg-[#080C18] relative min-h-[100vh] md:min-h-0 border-t md:border-t-0 border-white/5">
          {activeTab === 'live' ? (
            <div className="flex-1 flex flex-col p-8 overflow-hidden relative">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <Camera className="w-5 h-5 text-red-500 animate-pulse" />
                  <h2 className="text-sm font-black tracking-[0.2em] uppercase">Live Neural Field</h2>
                </div>
                <div className="flex gap-2">
                  {!isLiveActive ? (
                    <button onClick={startLiveFeed} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-[10px] font-black tracking-widest uppercase"><Play className="w-3.5 h-3.5" /> Start Transmission</button>
                  ) : (
                    <button onClick={stopLiveFeed} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 text-white text-[10px] font-black tracking-widest uppercase"><Square className="w-3.5 h-3.5" /> Terminate Feed</button>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                  <span>AR Match Opacity</span>
                  <span>{viewfinderOpacity}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={viewfinderOpacity} 
                  onChange={(e) => setViewfinderOpacity(Number(e.target.value))}
                  className="w-full accent-blue-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
              <div className="flex-1 flex gap-6 overflow-hidden">
                <div className="flex-1 bg-black rounded-2xl border border-white/10 flex items-center justify-center relative overflow-hidden group">
                  <video ref={liveVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
                  {selectedFile && (
                    <img 
                      src={selectedFile} 
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-75"
                      style={{ opacity: viewfinderOpacity / 100 }}
                    />
                  )}
                  <canvas ref={liveCanvasRef} className="hidden" width="320" height="240" />
                  {!isLiveActive && <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center space-y-4">
                    <Monitor className="w-12 h-12 text-slate-800" />
                    <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">No Active Signal</p>
                  </div>}
                </div>
                
                <div className="w-80 flex flex-col bg-slate-950/50 rounded-2xl border border-white/10 overflow-hidden">
                  <div className="p-4 border-b border-white/5 flex items-center gap-2">
                    <MessageSquare className="w-3 h-3 text-blue-500" />
                    <span className="text-[9px] font-black uppercase tracking-widest">Real-time Transcription</span>
                  </div>
                  <div className="flex-1 p-4 overflow-y-auto custom-scrollbar flex flex-col-reverse gap-3">
                    {liveTranscript.slice().reverse().map((line, i) => (
                      <div key={i} className={`p-2 rounded text-[10px] leading-relaxed border ${line.startsWith('User:') ? 'bg-blue-600/10 border-blue-500/20 text-blue-300 ml-4' : 'bg-slate-900 border-white/5 text-slate-400 mr-4'}`}>
                        {line}
                      </div>
                    ))}
                    {liveTranscript.length === 0 && <p className="text-[8px] text-slate-700 text-center italic">Waiting for voice data...</p>}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1 flex flex-col p-8 overflow-hidden relative">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-3">
                      <Sparkles className="w-5 h-5 text-blue-500" />
                      <h2 className="text-sm font-black tracking-[0.2em] uppercase">Neural Extraction Result</h2>
                    </div>

                    {result && blueprint && (
                      <div className="flex bg-slate-900 p-0.5 rounded-lg border border-white/5">
                        <button 
                          onClick={() => setResultTab('text')}
                          className={`px-3 py-1 rounded text-[8px] font-black tracking-widest uppercase transition-all ${resultTab === 'text' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                          Narrative Analysis
                        </button>
                        <button 
                          onClick={() => setResultTab('production')}
                          className={`px-3 py-1 rounded text-[8px] font-black tracking-widest uppercase transition-all ${resultTab === 'production' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                          Cinematic Blueprint
                        </button>
                      </div>
                    )}
                  </div>

                  {result && (
                    <div className="flex items-center gap-4">
                      {selectedInsightIdxs.size > 0 && (
                        <button onClick={() => exportData('md', true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-[10px] font-black tracking-widest uppercase shadow-lg"><CheckCircle2 className="w-3.5 h-3.5" /> Export Selected ({selectedInsightIdxs.size})</button>
                      )}
                      <button onClick={handleTTS} disabled={isSpeaking} className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-[10px] font-black tracking-widest uppercase border-white/5 ${isSpeaking ? 'bg-blue-600 text-white' : 'text-slate-500'}`}><Volume2 className="w-3.5 h-3.5" /> Speak</button>
                      <button onClick={() => setShowExportMenu(!showExportMenu)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-[10px] font-black tracking-widest uppercase shadow-lg">Export Report</button>
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                  {state === AnalysisState.ANALYZING ? (
                    <div className="h-full flex flex-col items-center justify-center space-y-4 py-20">
                      <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
                      <p className="text-xs font-black tracking-widest uppercase opacity-40">Calculating Probabilities...</p>
                    </div>
                  ) : result ? (
                    resultTab === 'production' && blueprint ? (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* Interactive Studio Diagram */}
                        <div className="bg-slate-950/40 border border-white/5 rounded-2xl p-6 flex flex-col items-center space-y-4">
                          <h3 className="text-[10px] font-black tracking-[0.2em] text-blue-400 uppercase self-start">Interactive Set Schematic</h3>
                          
                          <div className="w-full max-w-[320px] aspect-square bg-slate-950/80 rounded-xl border border-white/5 relative overflow-hidden flex items-center justify-center shadow-inner">
                            <svg className="w-full h-full" viewBox="0 0 300 300">
                              {/* Grid lines */}
                              <defs>
                                <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                                </pattern>
                              </defs>
                              <rect width="300" height="300" fill="url(#grid)" />

                              {/* Outer ring */}
                              <circle cx="150" cy="130" r="100" fill="none" stroke="rgba(255,255,255,0.05)" strokeDasharray="4,4" />

                              {/* Subject (Actor/Hero) */}
                              <g transform="translate(150, 130)">
                                <circle cx="0" cy="0" r="16" fill="rgba(37, 99, 235, 0.2)" stroke="#2563eb" strokeWidth="2" />
                                <text x="0" y="4" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">ACTOR</text>
                              </g>

                              {/* Camera Setup */}
                              <g transform="translate(150, 245)">
                                {/* FOV Cone */}
                                <polygon points="-40,-115 40,-115 0,0" fill="rgba(59, 130, 246, 0.08)" />
                                {/* Camera body */}
                                <rect x="-10" y="-5" width="20" height="15" rx="2" fill="#1e293b" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                                <rect x="-6" y="-9" width="12" height="4" fill="#334155" />
                                <circle cx="0" cy="2" r="3" fill="#2563eb" />
                                <text x="0" y="22" textAnchor="middle" fill="#94a3b8" fontSize="7" fontWeight="black" letterSpacing="1">
                                  {blueprint.camera.focalLength} ({blueprint.camera.lensType})
                                </text>
                              </g>

                              {/* Light Sources */}
                              {blueprint.lights.map((light, i) => {
                                // Polar coordinates around subject (150, 130)
                                const angleRad = ((light.angle - 90) * Math.PI) / 180;
                                const radius = 85; // fixed radius on circle
                                const x = 150 + Math.cos(angleRad) * radius;
                                const y = 130 + Math.sin(angleRad) * radius;

                                // Light color temp mapping
                                let lightColor = '#f59e0b'; // warm 3200K
                                if (light.colorTemp >= 5000) lightColor = '#38bdf8'; // daylight 5600K
                                if (light.colorTemp === 4000) lightColor = '#e2e8f0'; // neutral white

                                return (
                                  <g key={i}>
                                    {/* Light beam vector to actor */}
                                    <line x1={x} y1={y} x2="150" y2="130" stroke={lightColor} strokeWidth="1.5" strokeDasharray="3,3" opacity="0.4" />
                                    
                                    {/* Light source icon */}
                                    <circle cx={x} cy={y} r="12" fill="rgba(15, 23, 42, 0.9)" stroke={lightColor} strokeWidth="2" />
                                    <circle cx={x} cy={y} r="4" fill={lightColor} className="animate-pulse" />
                                    
                                    {/* Light tag */}
                                    <text x={x} y={y > 130 ? y + 20 : y - 16} textAnchor="middle" fill="#f8fafc" fontSize="6" fontWeight="bold" className="uppercase">
                                      {light.type} ({light.intensity}%)
                                    </text>
                                    {light.equipment && (
                                      <text x={x} y={y > 130 ? y + 28 : y - 8} textAnchor="middle" fill="#94a3b8" fontSize="4.5" fontWeight="normal">
                                        {light.equipment}
                                      </text>
                                    )}
                                  </g>
                                );
                              })}
                            </svg>
                          </div>

                          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="p-3 bg-slate-950 rounded-xl border border-white/5">
                              <span className="text-[7px] text-slate-500 uppercase font-black block tracking-wider">Camera Angle</span>
                              <span className="text-[10px] text-slate-300 font-bold uppercase">{blueprint.camera.angle}</span>
                            </div>
                            <div className="p-3 bg-slate-950 rounded-xl border border-white/5">
                              <span className="text-[7px] text-slate-500 uppercase font-black block tracking-wider">Shot Size</span>
                              <span className="text-[10px] text-slate-300 font-bold uppercase">{blueprint.camera.shotSize}</span>
                            </div>
                          </div>
                        </div>

                        {/* AI Production Prompt Card */}
                        <div className="space-y-6">
                          <div className="bg-slate-950/40 border border-white/5 rounded-2xl p-6 space-y-4">
                            <h3 className="text-[10px] font-black tracking-[0.2em] text-blue-400 uppercase">AI Prompt Studio</h3>
                            
                            <div className="space-y-2">
                              <label className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Midjourney Style Match</label>
                              <div className="flex gap-2">
                                <textarea 
                                  readOnly
                                  value={`${blueprint.aiParameters.midjourneyPrompt} --sref ${blueprint.aiParameters.styleReferenceUrl || 'reference_image_url'} --sw 100`}
                                  className="flex-1 bg-slate-950 border border-white/5 rounded-lg p-2.5 text-[9px] font-mono text-slate-300 h-16 resize-none outline-none"
                                />
                                <button 
                                  onClick={() => navigator.clipboard.writeText(`${blueprint.aiParameters.midjourneyPrompt} --sref ${blueprint.aiParameters.styleReferenceUrl || 'reference_image_url'} --sw 100`)}
                                  className="px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[9px] font-black tracking-widest uppercase transition-all shrink-0"
                                >
                                  Copy
                                </button>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <label className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Luma/Runway Camera Motion Profile</label>
                              <div className="grid grid-cols-4 gap-2">
                                {Object.entries(blueprint.aiParameters.runwayMotion).map(([dir, val]) => (
                                  <div key={dir} className="p-2 bg-slate-950 rounded-lg border border-white/5 flex flex-col items-center">
                                    <span className="text-[7px] text-slate-500 uppercase font-black">{dir}</span>
                                    <span className="text-[10px] font-mono text-blue-400 font-bold">{val > 0 ? `+${val}` : val}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-blue-500/10 bg-blue-500/5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Monitor className="w-5 h-5 text-blue-400" />
                              <div>
                                <h4 className="text-[10px] font-black text-white uppercase tracking-wider">Ready for Production</h4>
                                <p className="text-[7px] text-slate-400 uppercase leading-none mt-0.5">Exporter setup coordinates for your cinematography crew</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => window.print()}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-[8px] font-black tracking-widest uppercase transition-all"
                            >
                              Print Grip Plot
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="prose prose-invert prose-blue max-w-none animate-in fade-in duration-300">
                        {hoveredRegion && (
                          <div className="mb-4 p-3 bg-blue-600/10 border border-blue-500/30 rounded-xl animate-in zoom-in-95">
                            <div className="flex items-center gap-2">
                              <Info className="w-3.5 h-3.5 text-blue-400" />
                              <span className="text-[10px] font-black text-blue-300 uppercase">Region Analysis: {regions.find(r => r.id === hoveredRegion)?.label}</span>
                            </div>
                            <p className="text-[9px] text-slate-400 mt-1">{regions.find(r => r.id === hoveredRegion)?.description}</p>
                          </div>
                        )}
                        <ReactMarkdown>{result}</ReactMarkdown>
                      </div>
                    )
                  ) : state === AnalysisState.ERROR && error ? (
                    <div className="h-full flex flex-col items-center justify-center space-y-4 py-20 text-center animate-in fade-in">
                      <AlertCircle className="w-12 h-12 text-rose-500" />
                      <h3 className="text-sm font-black text-rose-400 uppercase tracking-widest">{error.message}</h3>
                      <div className="text-[10px] text-slate-500 max-w-md space-y-1">
                        {error.tips.map((tip, idx) => (
                          <p key={idx}>• {tip}</p>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center opacity-10 space-y-4"><Eye className="w-16 h-16" /><p className="text-[10px] font-black tracking-[0.4em] uppercase">Observation Ready</p></div>
                  )}
                </div>

                {showExportMenu && (
                  <div className="absolute top-24 right-8 w-48 bg-[#151a2b] border border-white/10 rounded-xl shadow-2xl z-50 py-2 animate-in zoom-in-95" ref={exportMenuRef}>
                    <button onClick={() => exportData('md')} className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-blue-600/20 text-xs font-bold transition-colors"><FileCode className="w-4 h-4 text-blue-400" /> Full Report .MD</button>
                    <button onClick={() => exportData('txt')} className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-blue-600/20 text-xs font-bold transition-colors"><FileText className="w-4 h-4 text-blue-400" /> Full Report .TXT</button>
                    <button onClick={() => exportData('pdf')} className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-blue-600/20 text-xs font-bold transition-colors"><Printer className="w-4 h-4 text-blue-400" /> Print PDF</button>
                  </div>
                )}
              </div>

              {activeTab === 'video' && selectedFile && (
                <div className="h-44 border-t border-white/5 bg-black/40 p-6 flex flex-col space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3"><Clock className="w-3.5 h-3.5 text-blue-500" /><h3 className="text-[10px] font-black tracking-[0.2em] text-slate-400 uppercase">Temporal Bridge (Select Insights to Export)</h3></div>
                    <span className="text-[10px] font-mono text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                      {Math.floor(currentTime / 60)}:{(currentTime % 60).toFixed(0).padStart(2, '0')} / {Math.floor(videoDuration / 60)}:{(videoDuration % 60).toFixed(0).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="relative h-10 bg-slate-900/50 rounded-lg border border-white/5 flex items-center">
                    <div className="absolute inset-y-0 left-0 bg-blue-500/10 border-r-2 border-blue-500 z-10 transition-all" style={{ width: `${(currentTime / videoDuration) * 100}%` }} />
                    {insights.map((insight, idx) => (
                      <button 
                        key={idx} 
                        onClick={() => seekTo(insight.timestamp)} 
                        className={`absolute h-full w-1 flex flex-col items-center z-20 group/marker`} 
                        style={{ left: `${(insight.timestamp / videoDuration) * 100}%` }}
                      >
                        <div className={`h-full w-[1px] transition-colors ${selectedInsightIdxs.has(idx) ? 'bg-emerald-500' : 'bg-blue-500/20 group-hover/marker:bg-blue-400'}`} />
                        <div className={`absolute -top-1 w-2 h-2 rounded-full ${selectedInsightIdxs.has(idx) ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-blue-500'}`} />
                      </button>
                    ))}
                    <div className="absolute inset-0 cursor-pointer z-30" onClick={(e) => { const rect = e.currentTarget.getBoundingClientRect(); seekTo(((e.clientX - rect.left) / rect.width) * videoDuration); }} />
                  </div>
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                    {insights.map((insight, idx) => (
                      <div key={idx} className="relative group/card">
                        <button onClick={() => seekTo(insight.timestamp)} className={`shrink-0 px-4 py-2 rounded border transition-all text-left flex flex-col gap-0.5 max-w-[150px] ${selectedInsightIdxs.has(idx) ? 'border-emerald-500 bg-emerald-950/20' : Math.abs(currentTime - insight.timestamp) < 2 ? 'bg-blue-600 border-blue-400' : 'bg-slate-900 border-white/5 opacity-50'}`}>
                          <span className="text-[8px] font-black text-white/50">{Math.floor(insight.timestamp / 60)}:{(insight.timestamp % 60).toFixed(0).padStart(2, '0')}</span>
                          <span className="text-[9px] font-black truncate text-white uppercase tracking-tight">{insight.label}</span>
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); toggleInsightSelection(idx); }} className={`absolute -top-2 -right-2 p-1 rounded-full border transition-all z-40 ${selectedInsightIdxs.has(idx) ? 'bg-emerald-500 border-emerald-400 text-white' : 'bg-slate-800 border-white/10 text-slate-500 opacity-0 group-hover/card:opacity-100'}`}>
                          {selectedInsightIdxs.has(idx) ? <CheckCircle2 className="w-3 h-3" /> : <PlusCircle className="w-3 h-3" />}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {showSettings && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6">
          <div className="bg-[#151a2b] border border-white/10 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <h3 className="text-sm font-black tracking-widest uppercase">System Configurations</h3>
              <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-white/5 rounded-lg"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-8 space-y-8 overflow-y-auto max-h-[70vh] custom-scrollbar">
              <section className="space-y-6">
                <div className="flex items-center gap-3"><Stamp className="w-4 h-4 text-blue-500" /><h4 className="text-[10px] font-black tracking-widest uppercase text-slate-400">Watermark Engine</h4></div>
                
                <div className="p-4 bg-black rounded-xl border border-white/5 relative overflow-hidden h-32 flex items-center justify-center group">
                  <span className="text-[8px] font-black text-slate-800 uppercase tracking-[1em]">Preview Area</span>
                  {watermark.enabled && (
                    <div className={`absolute ${getWatermarkPositionStyles()} pointer-events-none select-none flex flex-col items-end gap-1`} style={{ opacity: watermark.opacity }}>
                      {watermark.logoUrl && <img src={watermark.logoUrl} className="h-4 w-auto object-contain mix-blend-difference" />}
                      {watermark.text && <span className="font-black text-white mix-blend-difference tracking-widest uppercase text-[6px]">{watermark.text}</span>}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[8px] font-bold text-slate-500 uppercase">Mode</label>
                    <button onClick={() => setWatermark({...watermark, enabled: !watermark.enabled})} className={`w-full py-2 rounded-lg border text-[10px] font-black transition-all ${watermark.enabled ? 'bg-blue-600 text-white border-blue-400' : 'bg-slate-900 border-white/5 text-slate-500'}`}>{watermark.enabled ? 'ENABLED' : 'DISABLED'}</button>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-bold text-slate-500 uppercase">Custom Logo</label>
                    <button onClick={() => logoInputRef.current?.click()} className="w-full py-2 rounded-lg bg-slate-900 border border-white/5 text-[9px] font-black flex items-center justify-center gap-2 hover:bg-slate-800"><FileImage className="w-3.5 h-3.5" /> {watermark.logoUrl ? 'Update Logo' : 'Upload Logo'}</button>
                    <input type="file" ref={logoInputRef} onChange={handleLogoChange} className="hidden" accept="image/*" />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <label className="text-[8px] font-bold text-slate-500 uppercase">Watermark Text</label>
                    <input type="text" value={watermark.text} onChange={(e) => setWatermark({...watermark, text: e.target.value})} className="w-full bg-slate-900 border border-white/5 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500/50" placeholder="NEURAL_STATION" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-bold text-slate-500 uppercase">Position</label>
                    <select value={watermark.position} onChange={(e) => setWatermark({...watermark, position: e.target.value as any})} className="w-full bg-slate-900 border border-white/5 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500/50">
                      <option value="top-left">Top Left</option>
                      <option value="top-right">Top Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-right">Bottom Right</option>
                      <option value="center">Center</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-bold text-slate-500 uppercase">Opacity</label>
                    <input type="range" min="0" max="1" step="0.1" value={watermark.opacity} onChange={(e) => setWatermark({...watermark, opacity: parseFloat(e.target.value)})} className="w-full h-1 mt-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-600" />
                  </div>
                </div>
              </section>

              <section className="space-y-6 pt-6 border-t border-white/5">
                <div className="flex items-center gap-3"><Mic className="w-4 h-4 text-emerald-500" /><h4 className="text-[10px] font-black tracking-widest uppercase text-slate-400">Voice Commander Settings</h4></div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[8px] font-bold text-slate-500 uppercase">Neural Wake Words (Comma Separated)</label>
                    <input type="text" value={commanderConfig.wakeWords.join(', ')} onChange={(e) => setCommanderConfig({...commanderConfig, wakeWords: e.target.value.split(',').map(s => s.trim()).filter(s => s !== '')})} className="w-full bg-slate-900 border border-white/5 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500/50" placeholder="station, neural" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[8px] font-bold text-slate-500 uppercase">Command Sensitivity</label>
                      <span className="text-[10px] font-black text-emerald-500">{commanderConfig.sensitivity}/10</span>
                    </div>
                    <input type="range" min="1" max="10" value={commanderConfig.sensitivity} onChange={(e) => setCommanderConfig({...commanderConfig, sensitivity: parseInt(e.target.value)})} className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                  </div>
                </div>
              </section>
            </div>
            <div className="p-6 bg-black/40 border-t border-white/5 flex justify-end"><button onClick={() => setShowSettings(false)} className="px-6 py-2 bg-blue-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest">Apply Shifts</button></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
