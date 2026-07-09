import { useState, useEffect } from "react";
import { 
  Play, 
  RefreshCw, 
  Copy, 
  Check, 
  AlertTriangle, 
  Sparkles, 
  Gauge, 
  Coins, 
  Clock, 
  CheckCircle,
  Hash,
  Database,
  Plus,
  Trash,
  Edit3,
  Eye,
  Info,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Calendar
} from "lucide-react";
import { 
  SystemPrompt, 
  InputPrompt, 
  ModelConfig, 
  LLMResult, 
  SandboxSession,
  PRESET_MODELS
} from "../types";
import { fetchLLMResponse } from "../openrouter";
import { db } from "../db";
import { motion, AnimatePresence } from "motion/react";

interface MatrixRunnerProps {
  taskId: string;
  systemPrompts: SystemPrompt[];
  inputPrompts: InputPrompt[];
  modelConfigs: ModelConfig[];
  apiKey: string;
  results: LLMResult[];
  onSaveResult: (result: LLMResult) => void;
  onSaveSystemPrompt?: (prompt: SystemPrompt) => void;
  onSaveInputPrompt?: (prompt: InputPrompt) => void;
  onSaveModelConfig?: (config: ModelConfig) => void;
}

export default function MatrixRunner({
  taskId,
  systemPrompts,
  inputPrompts,
  modelConfigs,
  apiKey,
  results,
  onSaveResult,
  onSaveSystemPrompt,
  onSaveInputPrompt,
  onSaveModelConfig
}: MatrixRunnerProps) {
  // Selected IDs for individual sandbox testing
  const [selectedSystemId, setSelectedSystemId] = useState<string>("");
  const [selectedInputId, setSelectedInputId] = useState<string>("");
  const [selectedConfigId, setSelectedConfigId] = useState<string>("");

  // Saved evaluation sessions
  const [savedSessions, setSavedSessions] = useState<SandboxSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);

  // Load saved evaluation sessions for this task
  useEffect(() => {
    async function loadSessions() {
      try {
        const list = await db.getSandboxSessionsForTask(taskId);
        setSavedSessions(list);
      } catch (e) {
        console.error("Failed to load sandbox sessions:", e);
      }
    }
    loadSessions();
    setActiveSessionId("");
  }, [taskId]);

  // Save session combination as a preset
  const handleSaveSession = async () => {
    if (!selectedSystemId || !selectedInputId || !selectedConfigId) {
      alert("Please ensure system, input, and model profile are all selected first.");
      return;
    }
    try {
      const existingNames = savedSessions.map(s => s.name);
      let index = 1;
      let name = `Evaluation Preset #${index}`;
      while (existingNames.includes(name)) {
        index++;
        name = `Evaluation Preset #${index}`;
      }

      const id = "session_" + Math.random().toString(36).substr(2, 9);
      const newSession: SandboxSession = {
        id,
        taskId,
        name,
        systemPromptId: selectedSystemId,
        inputPromptId: selectedInputId,
        modelConfigId: selectedConfigId,
        createdAt: Date.now()
      };

      await db.saveSandboxSession(newSession);
      const updated = await db.getSandboxSessionsForTask(taskId);
      setSavedSessions(updated);
      setActiveSessionId(id);
    } catch (e) {
      alert("Failed to save evaluation session preset.");
    }
  };

  const handleLoadSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    if (!sessionId) return;
    const found = savedSessions.find(s => s.id === sessionId);
    if (found) {
      if (found.systemPromptId) setSelectedSystemId(found.systemPromptId);
      if (found.inputPromptId) setSelectedInputId(found.inputPromptId);
      if (found.modelConfigId) setSelectedConfigId(found.modelConfigId);
    }
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await db.deleteSandboxSession(id);
      const updated = await db.getSandboxSessionsForTask(taskId);
      setSavedSessions(updated);
      if (activeSessionId === id) {
        setActiveSessionId("");
      }
    } catch (e) {
      alert("Failed to delete evaluation session preset.");
    }
  };

  const handlePrevSession = () => {
    if (savedSessions.length === 0) return;
    const currentIndex = savedSessions.findIndex(s => s.id === activeSessionId);
    let nextIndex = savedSessions.length - 1;
    if (currentIndex > 0) {
      nextIndex = currentIndex - 1;
    }
    const targetSession = savedSessions[nextIndex];
    handleLoadSession(targetSession.id);
  };

  const handleNextSession = () => {
    if (savedSessions.length === 0) return;
    const currentIndex = savedSessions.findIndex(s => s.id === activeSessionId);
    let nextIndex = 0;
    if (currentIndex !== -1 && currentIndex < savedSessions.length - 1) {
      nextIndex = currentIndex + 1;
    }
    const targetSession = savedSessions[nextIndex];
    handleLoadSession(targetSession.id);
  };

  // Running state
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastTried, setLastTried] = useState<string>("");

  // Modal States for inline editing & adding
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"system" | "input" | "model" | null>(null);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);
  
  const [modalName, setModalName] = useState("");
  const [modalContent, setModalContent] = useState("");
  
  const [modalModelName, setModalModelName] = useState("google/gemini-2.5-flash");
  const [modalTemperature, setModalTemperature] = useState(0.7);
  const [modalMaxTokens, setModalMaxTokens] = useState(2048);
  const [modalTopP, setModalTopP] = useState(1.0);
  const [modalReasoningEffort, setModalReasoningEffort] = useState<string>("none");
  const [modalJsonSchema, setModalJsonSchema] = useState<string>("");
  const [modalProvider, setModalProvider] = useState<string>("");
  const [isCustomModel, setIsCustomModel] = useState(false);

  const openAddSystem = () => {
    setModalType("system");
    setModalMode("add");
    setEditingPromptId(null);
    setModalName(`System Prompt V${systemPrompts.length + 1}`);
    setModalContent("You are a helpful assistant.");
    setIsModalOpen(true);
  };

  const openEditSystem = (prompt: SystemPrompt) => {
    setModalType("system");
    setModalMode("edit");
    setEditingPromptId(prompt.id);
    setModalName(prompt.name);
    setModalContent(prompt.content);
    setIsModalOpen(true);
  };

  const openAddInput = () => {
    setModalType("input");
    setModalMode("add");
    setEditingPromptId(null);
    setModalName(`Input Prompt V${inputPrompts.length + 1}`);
    setModalContent("");
    setIsModalOpen(true);
  };

  const openEditInput = (prompt: InputPrompt) => {
    setModalType("input");
    setModalMode("edit");
    setEditingPromptId(prompt.id);
    setModalName(prompt.name);
    setModalContent(prompt.content);
    setIsModalOpen(true);
  };

  const openAddModel = () => {
    setModalType("model");
    setModalMode("add");
    setEditingPromptId(null);
    setModalName(`Model Profile P${modelConfigs.length + 1}`);
    setModalModelName("google/gemini-2.5-flash");
    setModalTemperature(0.7);
    setModalMaxTokens(2048);
    setModalTopP(1.0);
    setModalReasoningEffort("none");
    setModalJsonSchema("");
    setModalProvider("");
    setIsCustomModel(false);
    setIsModalOpen(true);
  };

  const openEditModel = (config: ModelConfig) => {
    setModalType("model");
    setModalMode("edit");
    setEditingPromptId(config.id);
    setModalName(config.name);
    setModalModelName(config.modelName);
    setModalTemperature(config.temperature);
    setModalMaxTokens(config.maxTokens);
    setModalTopP(config.topP);
    setModalReasoningEffort(config.reasoningEffort || "none");
    setModalJsonSchema(config.jsonSchema || "");
    setModalProvider(config.provider || "");
    setIsCustomModel(!PRESET_MODELS.some(m => m.id === config.modelName));
    setIsModalOpen(true);
  };

  const handleSaveModal = () => {
    if (modalType === "system") {
      const id = modalMode === "add" ? "sys_" + Math.random().toString(36).substr(2, 9) : (editingPromptId || "");
      const newPrompt: SystemPrompt = {
        id,
        taskId,
        name: modalName.trim() || "Untitled System Prompt",
        content: modalContent,
        createdAt: Date.now(),
        isStarred: modalMode === "add" ? false : (activeSystem?.isStarred)
      };
      if (onSaveSystemPrompt) {
        onSaveSystemPrompt(newPrompt);
        if (modalMode === "add") {
          setSelectedSystemId(id);
        }
      }
    } else if (modalType === "input") {
      const id = modalMode === "add" ? "inp_" + Math.random().toString(36).substr(2, 9) : (editingPromptId || "");
      const newInput: InputPrompt = {
        id,
        taskId,
        name: modalName.trim() || "Untitled Input Prompt",
        content: modalContent,
        createdAt: Date.now(),
        isStarred: modalMode === "add" ? false : (activeInput?.isStarred)
      };
      if (onSaveInputPrompt) {
        onSaveInputPrompt(newInput);
        if (modalMode === "add") {
          setSelectedInputId(id);
        }
      }
    } else if (modalType === "model") {
      const id = modalMode === "add" ? "cfg_" + Math.random().toString(36).substr(2, 9) : (editingPromptId || "");
      const newConfig: ModelConfig = {
        id,
        taskId,
        name: modalName.trim() || "Untitled Model Profile",
        modelName: modalModelName,
        temperature: modalTemperature,
        maxTokens: modalMaxTokens,
        topP: modalTopP,
        reasoningEffort: modalReasoningEffort !== "none" ? modalReasoningEffort : undefined,
        jsonSchema: modalJsonSchema.trim() !== "" ? modalJsonSchema : undefined,
        provider: modalProvider.trim() !== "" ? modalProvider : undefined,
        createdAt: Date.now(),
        isStarred: modalMode === "add" ? false : (activeConfig?.isStarred)
      };
      if (onSaveModelConfig) {
        onSaveModelConfig(newConfig);
        if (modalMode === "add") {
          setSelectedConfigId(id);
        }
      }
    }
    setIsModalOpen(false);
  };

  // Set default selections when task options load
  useEffect(() => {
    const isCurrentSysValid = systemPrompts.some(p => p.id === selectedSystemId);
    if (systemPrompts.length > 0 && (!selectedSystemId || !isCurrentSysValid)) {
      const starred = systemPrompts.find(p => p.isStarred);
      setSelectedSystemId(starred ? starred.id : systemPrompts[0].id);
    }
    
    const isCurrentInputValid = inputPrompts.some(p => p.id === selectedInputId);
    if (inputPrompts.length > 0 && (!selectedInputId || !isCurrentInputValid)) {
      const starred = inputPrompts.find(p => p.isStarred);
      setSelectedInputId(starred ? starred.id : inputPrompts[0].id);
    }
    
    const isCurrentConfigValid = modelConfigs.some(c => c.id === selectedConfigId);
    if (modelConfigs.length > 0 && (!selectedConfigId || !isCurrentConfigValid)) {
      const starred = modelConfigs.find(c => c.isStarred);
      setSelectedConfigId(starred ? starred.id : modelConfigs[0].id);
    }
  }, [systemPrompts, inputPrompts, modelConfigs, selectedSystemId, selectedInputId, selectedConfigId]);

  // Current selected entities
  const activeSystem = systemPrompts.find(p => p.id === selectedSystemId);
  const activeInput = inputPrompts.find(p => p.id === selectedInputId);
  const activeConfig = modelConfigs.find(c => c.id === selectedConfigId);

  // Composite key for Cache lookup
  const currentCacheId = `${selectedSystemId}_${selectedInputId}_${selectedConfigId}`;
  const cachedResult = results.find(r => r.id === currentCacheId);

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Run a single API call (Interactive Runner)
  const handleRunEvaluation = async (forceFresh = false) => {
    if (!activeSystem || !activeInput || !activeConfig) {
      setRunError("Please verify that a System Prompt, User Input, and Model Profile are selected.");
      return;
    }

    if (!apiKey) {
      setRunError("Please input your OpenRouter API Key in the left settings panel first.");
      return;
    }

    // Use cache if available and not forced fresh
    if (cachedResult && !forceFresh) {
      return;
    }

    setIsRunning(true);
    setRunError(null);

    try {
      const response = await fetchLLMResponse(
        apiKey,
        activeConfig.modelName,
        activeSystem.content,
        activeInput.content,
        activeConfig.temperature,
        activeConfig.maxTokens,
        activeConfig.topP,
        activeConfig.reasoningEffort,
        activeConfig.jsonSchema,
        activeConfig.provider
      );

      const resultPayload: LLMResult = {
        id: currentCacheId,
        taskId,
        systemPromptId: selectedSystemId,
        inputPromptId: selectedInputId,
        modelConfigId: selectedConfigId,
        systemPromptContent: activeSystem.content,
        inputPromptContent: activeInput.content,
        modelConfigJson: JSON.stringify(activeConfig),
        output: response.output,
        metrics: response.metrics,
        createdAt: Date.now()
      };

      onSaveResult(resultPayload);
    } catch (err: any) {
      setRunError(err.message || "Unknown error occurred during API dispatch.");
    } finally {
      setIsRunning(false);
    }
  };

  // Auto-run evaluation on option changes
  useEffect(() => {
    if (!selectedSystemId || !selectedInputId || !selectedConfigId) return;
    if (apiKey && !cachedResult && !isRunning && currentCacheId !== lastTried) {
      setLastTried(currentCacheId);
      handleRunEvaluation(false);
    }
  }, [selectedSystemId, selectedInputId, selectedConfigId, apiKey, cachedResult, isRunning, currentCacheId, lastTried]);

  return (
    <div id="matrix-runner-dashboard" className="h-full flex flex-col min-h-0 bg-slate-50">

      {/* Head controls strip */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        
        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-4 flex-1 min-w-0">
          {/* System Prompt Select */}
          <div className="flex items-center gap-1.5 min-w-[220px] max-w-sm flex-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">System Prompt:</span>
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <select
                id="select-sandbox-system"
                value={selectedSystemId}
                onChange={(e) => {
                  if (e.target.value === "_add_new_") {
                    openAddSystem();
                  } else {
                    setSelectedSystemId(e.target.value);
                    setActiveSessionId("");
                  }
                }}
                className="flex-1 min-w-0 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
              >
                {systemPrompts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
                <option value="_add_new_" className="text-indigo-600 font-bold bg-indigo-50/50">
                  ➕ Add New System Prompt...
                </option>
              </select>
              <button
                onClick={() => {
                  if (activeSystem) openEditSystem(activeSystem);
                }}
                disabled={!activeSystem}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Preview / Edit selected System Prompt"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={openAddSystem}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Add new System Prompt"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Model Profile Select */}
          <div className="flex items-center gap-1.5 min-w-[220px] max-w-sm flex-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">Model Profile:</span>
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <select
                id="select-sandbox-config"
                value={selectedConfigId}
                onChange={(e) => {
                  if (e.target.value === "_add_new_") {
                    openAddModel();
                  } else {
                    setSelectedConfigId(e.target.value);
                    setActiveSessionId("");
                  }
                }}
                className="flex-1 min-w-0 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
              >
                {modelConfigs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value="_add_new_" className="text-indigo-600 font-bold bg-indigo-50/50">
                  ➕ Add New Model Profile...
                </option>
              </select>
              <button
                onClick={() => {
                  if (activeConfig) openEditModel(activeConfig);
                }}
                disabled={!activeConfig}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Preview / Edit selected Model Profile"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={openAddModel}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Add new Model Profile"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Live Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
            {isRunning && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold text-xs rounded-lg animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                <span>Evaluating...</span>
              </div>
            )}

            {!isRunning && cachedResult && (
              <>
                <span className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 border border-emerald-100 text-emerald-700 font-semibold text-xs rounded-lg">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Ready (Cache)
                </span>
                <button
                  onClick={() => handleRunEvaluation(true)}
                  disabled={isRunning}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-lg border border-slate-200 transition-all flex items-center gap-1 cursor-pointer"
                  title="Bypass cache and run a fresh request"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-500" /> Re-run Fresh
                </button>
              </>
            )}

            {!isRunning && !cachedResult && apiKey && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-700 font-semibold text-xs rounded-lg animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Pending Auto-Run...</span>
              </div>
            )}
          </div>
        </div>

      {/* Main split work space - two output panels */}
      <div className="flex-1 flex overflow-hidden min-h-0 p-3 gap-3 bg-slate-50">
        
        {/* LEFT PANEL: Output Text */}
        <div className={`flex-1 flex flex-col bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden min-h-0 transition-all duration-200 ${(!apiKey && !cachedResult) ? 'bg-slate-50/50 opacity-80' : ''}`}>
          <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap shrink-0">User Input:</span>
              <select
                id="select-sandbox-input"
                value={selectedInputId}
                onChange={(e) => {
                  if (e.target.value === "_add_new_") {
                    openAddInput();
                  } else {
                    setSelectedInputId(e.target.value);
                    setActiveSessionId("");
                  }
                }}
                className="max-w-[180px] sm:max-w-[260px] flex-1 min-w-0 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
              >
                {inputPrompts.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
                <option value="_add_new_" className="text-indigo-600 font-bold bg-indigo-50/50">
                  ➕ Add New Input Prompt...
                </option>
              </select>
              <button
                onClick={() => {
                  if (activeInput) openEditInput(activeInput);
                }}
                disabled={!activeInput}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Preview / Edit selected User Input"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={openAddInput}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Add new User Input"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleRunEvaluation(true)}
                disabled={isRunning || !apiKey}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Force recall OpenRouter API again (Bypass cache)"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? "animate-spin" : ""}`} />
              </button>
              {cachedResult && (
                <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 px-1.5 py-0.5 rounded-md text-[9px] font-bold shrink-0 animate-fade-in">
                  CACHED
                </span>
              )}
            </div>

            {cachedResult && (
              <button
                onClick={() => handleCopyText(cachedResult.output)}
                className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors bg-white cursor-pointer shrink-0 shadow-xs"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500 animate-scale-up" /> <span className="hidden sm:inline text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" /> <span className="hidden sm:inline">Copy Output</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 min-h-0">
            {isRunning ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">Invoking OpenRouter engine to synthesize prompt combination...</p>
              </div>
            ) : runError ? (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-800 space-y-2">
                <div className="flex items-center gap-2 font-bold text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  An Error Occurred
                </div>
                <p className="text-xs font-mono break-all">{runError}</p>
              </div>
            ) : cachedResult ? (
              <div className="h-full flex flex-col">
                <div className="flex-1 whitespace-pre-wrap font-mono text-xs text-slate-700 leading-relaxed bg-slate-50/50 p-4 border border-slate-100 rounded-xl overflow-y-auto">
                  {cachedResult.output}
                </div>
              </div>
            ) : !apiKey ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-4">
                <div className="p-4 bg-rose-50 rounded-full text-rose-600 border border-rose-100 shadow-xs">
                  <AlertTriangle className="w-8 h-8 animate-bounce" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">OpenRouter API Key Required</h4>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                    To auto-run prompt evaluations and synthesize model completions, please input your **OpenRouter API Key** in the left settings panel.
                  </p>
                  <p className="text-[11px] text-slate-400 mt-3 font-medium">
                    (Alternatively, select system, user, and profile options that already have cached evaluations)
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-3">
                <div className="p-3 bg-indigo-50/50 rounded-full text-indigo-500 animate-pulse">
                  <RefreshCw className="w-6 h-6 animate-spin" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Auto-Run Awaiting Evaluation</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-normal">
                    Select your system prompt, user input, and model profile above. An evaluation run will automatically trigger and load.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Metadata */}
        <div className={`w-[380px] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden shrink-0 min-h-0 transition-all duration-200 ${(!apiKey && !cachedResult) ? 'bg-slate-50/50 opacity-80' : ''}`}>
          <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1.5">
              <Database className="w-4 h-4 text-indigo-500" />
              <span className="font-display font-bold text-xs text-slate-800">Engine API Metadata & Metrics</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
            {cachedResult ? (
              <>
                {/* Key performance metrics */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Execution Performance</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
                      <span className="text-[10px] text-slate-400 font-medium">Est. Cost</span>
                      <span className="text-sm font-bold text-emerald-600 font-mono mt-0.5">
                        ${cachedResult.metrics?.cost !== undefined ? cachedResult.metrics.cost.toFixed(6) : "0.000000"}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
                      <span className="text-[10px] text-slate-400 font-medium">Latency</span>
                      <span className="text-sm font-bold text-slate-700 font-mono mt-0.5">
                        {cachedResult.metrics?.latency !== undefined ? `${(cachedResult.metrics.latency / 1000).toFixed(2)}s` : "-"}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
                      <span className="text-[10px] text-slate-400 font-medium">Token Speed</span>
                      <span className="text-sm font-bold text-slate-700 font-mono mt-0.5">
                        {cachedResult.metrics?.tokenSpeed !== undefined ? `${cachedResult.metrics.tokenSpeed} t/s` : "-"}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex flex-col justify-center">
                      <span className="text-[10px] text-slate-400 font-medium">Total Tokens</span>
                      <span className="text-sm font-bold text-indigo-600 font-mono mt-0.5">
                        {cachedResult.metrics?.totalTokens || 0}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Token Usage Breakdown */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Token Usage Breakdown</h4>
                  <div className="border border-slate-100 rounded-xl overflow-hidden text-xs">
                    <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-slate-50 hover:bg-slate-50/30">
                      <span className="text-slate-500 font-medium">Prompt Tokens</span>
                      <span className="font-mono font-bold text-slate-700">{cachedResult.metrics?.promptTokens || 0}</span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-slate-50 hover:bg-slate-50/30">
                      <span className="text-slate-500 font-medium">Completion Tokens</span>
                      <span className="font-mono font-bold text-slate-700">{cachedResult.metrics?.completionTokens || 0}</span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2.5 bg-slate-50/30">
                      <span className="text-slate-600 font-semibold">Total Usage</span>
                      <span className="font-mono font-bold text-indigo-600">{cachedResult.metrics?.totalTokens || 0}</span>
                    </div>
                  </div>
                </div>

                {/* Run parameters configuration */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Model Parameters</h4>
                  <div className="border border-slate-100 rounded-xl overflow-hidden text-xs">
                    <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-slate-50 hover:bg-slate-50/30">
                      <span className="text-slate-500 font-medium">Model ID</span>
                      <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 truncate max-w-[200px]" title={activeConfig?.modelName}>
                        {activeConfig?.modelName || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-slate-50 hover:bg-slate-50/30">
                      <span className="text-slate-500 font-medium">Temperature</span>
                      <span className="font-mono text-slate-700 font-semibold">{activeConfig?.temperature ?? "-"}</span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-slate-50 hover:bg-slate-50/30">
                      <span className="text-slate-500 font-medium">Max Tokens</span>
                      <span className="font-mono text-slate-700 font-semibold">{activeConfig?.maxTokens ?? "-"}</span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-slate-50 hover:bg-slate-50/30">
                      <span className="text-slate-500 font-medium">Top P</span>
                      <span className="font-mono text-slate-700 font-semibold">{activeConfig?.topP ?? "-"}</span>
                    </div>
                    {activeConfig?.reasoningEffort && activeConfig.reasoningEffort !== "none" ? (
                      <div className="flex justify-between items-center px-3.5 py-2.5 hover:bg-slate-50/30">
                        <span className="text-slate-500 font-medium">Reasoning Effort</span>
                        <span className="font-mono text-slate-700 font-semibold capitalize">{activeConfig.reasoningEffort}</span>
                      </div>
                    ) : null}
                    {activeConfig?.jsonSchema ? (
                      <div className="flex justify-between items-center px-3.5 py-2.5 hover:bg-slate-50/30">
                        <span className="text-slate-500 font-medium">JSON Schema</span>
                        <span className="font-mono text-indigo-600 font-semibold truncate max-w-[150px]" title={activeConfig.jsonSchema}>Enabled</span>
                      </div>
                    ) : null}
                    {activeConfig?.provider ? (
                      <div className="flex justify-between items-center px-3.5 py-2.5 hover:bg-slate-50/30">
                        <span className="text-slate-500 font-medium">Restricted Providers</span>
                        <span className="font-mono text-slate-700 font-semibold truncate max-w-[150px]" title={activeConfig.provider}>{activeConfig.provider}</span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Variable References */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Component References</h4>
                  <div className="border border-slate-100 rounded-xl overflow-hidden text-xs">
                    <div className="flex justify-between items-center px-3.5 py-2.5 border-b border-slate-50 hover:bg-slate-50/30">
                      <span className="text-slate-500 font-medium">System Prompt</span>
                      <span className="text-slate-700 font-semibold truncate max-w-[180px]" title={activeSystem?.name}>
                        {activeSystem?.name || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center px-3.5 py-2.5 hover:bg-slate-50/30">
                      <span className="text-slate-500 font-medium">User Input</span>
                      <span className="text-slate-700 font-semibold truncate max-w-[180px]" title={activeInput?.name}>
                        {activeInput?.name || "-"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Raw JSON Details Viewer */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Raw API Metadata Object</h4>
                    <button
                      onClick={() => {
                        const jsonStr = JSON.stringify(
                          {
                            id: cachedResult.id,
                            taskId: cachedResult.taskId,
                            metrics: cachedResult.metrics,
                            activeModel: {
                              id: activeConfig?.id,
                              name: activeConfig?.name,
                              modelName: activeConfig?.modelName,
                              temperature: activeConfig?.temperature,
                              maxTokens: activeConfig?.maxTokens,
                              topP: activeConfig?.topP,
                              reasoningEffort: activeConfig?.reasoningEffort,
                              jsonSchema: activeConfig?.jsonSchema,
                              provider: activeConfig?.provider
                            },
                            systemPrompt: {
                              id: activeSystem?.id,
                              name: activeSystem?.name
                            },
                            userInput: {
                              id: activeInput?.id,
                              name: activeInput?.name
                            },
                            evaluatedAt: new Date(cachedResult.createdAt).toISOString()
                          },
                          null,
                          2
                        );
                        navigator.clipboard.writeText(jsonStr);
                        alert("Raw JSON payload copied to clipboard!");
                      }}
                      className="text-[10px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      Copy JSON
                    </button>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 font-mono text-[10px] text-slate-500 overflow-x-auto whitespace-pre max-h-48 leading-relaxed">
                    {JSON.stringify(
                      {
                        id: cachedResult.id,
                        metrics: cachedResult.metrics,
                        modelProfile: {
                          model: activeConfig?.modelName,
                          temperature: activeConfig?.temperature,
                          max_tokens: activeConfig?.maxTokens,
                          top_p: activeConfig?.topP,
                          reasoning_effort: activeConfig?.reasoningEffort,
                          json_schema: activeConfig?.jsonSchema,
                          provider: activeConfig?.provider
                        },
                        system_prompt_id: activeSystem?.id,
                        user_input_id: activeInput?.id,
                        evaluated_at: new Date(cachedResult.createdAt).toLocaleString()
                      },
                      null,
                      2
                    )}
                  </div>
                </div>
              </>
            ) : !apiKey ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-[240px] mx-auto space-y-2 py-12">
                <AlertTriangle className="w-5 h-5 text-rose-400 animate-pulse" />
                <h5 className="text-xs font-bold text-rose-500 uppercase tracking-wider">API Key Missing</h5>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Please configure your OpenRouter API key in the settings panel to enable live metrics generation.
                </p>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-[240px] mx-auto space-y-2 py-12">
                <Database className="w-5 h-5 text-slate-300 animate-pulse" />
                <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">No Active Run</h5>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Metrics, parameters, and tokens will be visualised here once the API returns a response.
                </p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Presets Footer bar */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 font-display font-bold text-[10px] uppercase tracking-wider">
            <Database className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
            <span>Presets:</span>
          </div>
          <div className="text-xs bg-slate-100/80 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-200/60 dark:border-slate-700/60 font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase">Loaded:</span>
            {activeSessionId ? (
              <span className="font-bold text-indigo-700 dark:text-indigo-400">
                {savedSessions.find(s => s.id === activeSessionId)?.name || "Unknown Preset"}
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-500 italic">No preset active (Custom config)</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Previous / Next buttons */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
            <button
              onClick={handlePrevSession}
              disabled={savedSessions.length === 0}
              className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-40 hover:bg-white dark:hover:bg-slate-700 rounded transition-all cursor-pointer border-none"
              title="Previous Preset"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-300 px-1.5 min-w-[36px] text-center font-mono">
              {savedSessions.length > 0 ? (
                `${savedSessions.findIndex(s => s.id === activeSessionId) !== -1 ? savedSessions.findIndex(s => s.id === activeSessionId) + 1 : "-"} / ${savedSessions.length}`
              ) : (
                "0/0"
              )}
            </span>
            <button
              onClick={handleNextSession}
              disabled={savedSessions.length === 0}
              className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-40 hover:bg-white dark:hover:bg-slate-700 rounded transition-all cursor-pointer border-none"
              title="Next Preset"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setIsLoadModalOpen(true)}
            className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-lg shadow-xs flex items-center gap-1 cursor-pointer transition-all"
            title="Load Preset..."
          >
            <FolderOpen className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Load</span>
          </button>

          <button
            onClick={handleSaveSession}
            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-sm flex items-center gap-1 cursor-pointer transition-all"
            title="Save Current Setup"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Inline Variable configuration forms (Modal Dialogs) */}
      <AnimatePresence>
        {isModalOpen && modalType && (
          <div 
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto cursor-pointer"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8 z-50 cursor-default"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {modalMode === "add" ? "Create New" : "Edit"} {
                      modalType === "system" ? "System Prompt" : modalType === "input" ? "User Input" : "Model Profile"
                    }
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-semibold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {/* Title / Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">Label / Name</label>
                  <input
                    type="text"
                    value={modalName}
                    onChange={(e) => setModalName(e.target.value)}
                    placeholder={
                      modalType === "system" ? "e.g. Creative Assistant" : modalType === "input" ? "e.g. Essay Prompt" : "e.g. Llama Balanced"
                    }
                    className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800"
                  />
                </div>

                {/* System Prompt specific content */}
                {modalType === "system" && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">System Instructions / Prompt</label>
                    <textarea
                      rows={10}
                      value={modalContent}
                      onChange={(e) => setModalContent(e.target.value)}
                      placeholder="Enter instructions that establish the AI behavior..."
                      className="w-full p-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono leading-relaxed bg-slate-50/30 text-slate-800"
                    />
                  </div>
                )}

                {/* Input Prompt specific content */}
                {modalType === "input" && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">User Input / Query Template</label>
                    <textarea
                      rows={10}
                      value={modalContent}
                      onChange={(e) => setModalContent(e.target.value)}
                      placeholder="Enter the user text or content block to pass to the model..."
                      className="w-full p-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono leading-relaxed bg-slate-50/30 text-slate-800"
                    />
                  </div>
                )}

                {/* Model Profile specific fields */}
                {modalType === "model" && (
                  <div className="space-y-4">
                    {/* Preset Selector */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 block">Preset Models</label>
                      <select
                        value={isCustomModel ? "custom" : modalModelName}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "custom") {
                            setIsCustomModel(true);
                            if (PRESET_MODELS.some(m => m.id === modalModelName)) {
                              setModalModelName("");
                            }
                          } else {
                            setIsCustomModel(false);
                            setModalModelName(val);
                          }
                        }}
                        className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-slate-800 font-semibold"
                      >
                        {PRESET_MODELS.map((m) => (
                          <option key={m.id} value={m.id}>
                            [{m.provider}] {m.name} ({m.id})
                          </option>
                        ))}
                        <option value="custom">Custom OpenRouter Model Identifier...</option>
                      </select>
                    </div>

                    {isCustomModel && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 block">Custom Model Identifier</label>
                        <input
                          type="text"
                          placeholder="e.g. meta-llama/llama-3-8b-instruct"
                          value={modalModelName}
                          onChange={(e) => setModalModelName(e.target.value)}
                          className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-slate-800"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      {/* Temperature */}
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                        <label className="text-xs font-bold text-slate-600 shrink-0">Temperature</label>
                        <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden focus-within:ring-1 focus-within:ring-indigo-500">
                          <button
                            type="button"
                            onClick={() => setModalTemperature(prev => Math.max(0, parseFloat((prev - 0.05).toFixed(2))))}
                            className="px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-50 hover:text-indigo-600 transition font-bold border-r border-slate-100"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="0"
                            max="2"
                            step="0.05"
                            value={modalTemperature}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0 : parseFloat(e.target.value);
                              setModalTemperature(Math.max(0, Math.min(2, val)));
                            }}
                            className="w-12 text-center text-xs bg-transparent font-mono font-bold text-indigo-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setModalTemperature(prev => Math.min(2, parseFloat((prev + 0.05).toFixed(2))))}
                            className="px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-50 hover:text-indigo-600 transition font-bold border-l border-slate-100"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Top P */}
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                        <label className="text-xs font-bold text-slate-600 shrink-0">Top P</label>
                        <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden focus-within:ring-1 focus-within:ring-indigo-500">
                          <button
                            type="button"
                            onClick={() => setModalTopP(prev => Math.max(0.1, parseFloat((prev - 0.05).toFixed(2))))}
                            className="px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-50 hover:text-indigo-600 transition font-bold border-r border-slate-100"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="0.1"
                            max="1"
                            step="0.05"
                            value={modalTopP}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0.1 : parseFloat(e.target.value);
                              setModalTopP(Math.max(0.1, Math.min(1, val)));
                            }}
                            className="w-12 text-center text-xs bg-transparent font-mono font-bold text-indigo-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setModalTopP(prev => Math.min(1, parseFloat((prev + 0.05).toFixed(2))))}
                            className="px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-50 hover:text-indigo-600 transition font-bold border-l border-slate-100"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Max Tokens */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 block">Max Tokens</label>
                        <input
                          type="number"
                          min="1"
                          max="100000"
                          value={modalMaxTokens}
                          onChange={(e) => setModalMaxTokens(parseInt(e.target.value) || 2048)}
                          className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-slate-800"
                        />
                      </div>

                      {/* Reasoning Effort */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                          Reasoning Effort
                          <span className="text-[10px] text-slate-400 font-normal hover:text-indigo-600 cursor-help" title="Configures reasoning level for newer intelligent models like Gemini 3.5, Gemini 3.1, or OpenAI o1/o3.">
                            <Info className="w-3.5 h-3.5" />
                          </span>
                        </label>
                        <select
                          value={modalReasoningEffort}
                          onChange={(e) => setModalReasoningEffort(e.target.value)}
                          className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-slate-800 font-semibold"
                        >
                          <option value="none">None (Disabled)</option>
                          <option value="minimal">Minimal</option>
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                    </div>

                    {/* JSON Schema & Restricted Providers */}
                    <div className="space-y-4 pt-2 border-t border-slate-100">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                          JSON Schema (Optional for response_format)
                          <span className="text-[10px] text-slate-400 font-normal hover:text-indigo-600 cursor-help" title="Define JSON Schema to enforce structured output. Ignored if empty.">
                            <Info className="w-3.5 h-3.5" />
                          </span>
                        </label>
                        <textarea
                          placeholder='e.g. { "type": "object", "properties": { "summary": { "type": "string" } } }'
                          value={modalJsonSchema}
                          onChange={(e) => setModalJsonSchema(e.target.value)}
                          rows={2}
                          className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-slate-800"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 flex items-center gap-1">
                          Restricted Providers (Optional)
                          <span className="text-[10px] text-slate-400 font-normal hover:text-indigo-600 cursor-help" title="Constrain model routing to these specified providers (comma-separated). Maps to provider.only field.">
                            <Info className="w-3.5 h-3.5" />
                          </span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. DeepInfra, Together"
                          value={modalProvider}
                          onChange={(e) => setModalProvider(e.target.value)}
                          className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 font-medium"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 bg-white rounded-lg text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveModal}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-sm shadow-indigo-100 flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> {modalMode === "add" ? "Create & Select" : "Save Changes"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Load Preset Modal */}
      <AnimatePresence>
        {isLoadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 z-50"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Load Sandbox Preset
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLoadModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 font-semibold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto bg-slate-50/50">
                {savedSessions.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-xs font-semibold bg-white rounded-xl border border-dashed border-slate-200">
                    No presets saved yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {savedSessions.map((session) => {
                      const sysName = systemPrompts.find(p => p.id === session.systemPromptId)?.name || "(Deleted)";
                      const inpName = inputPrompts.find(p => p.id === session.inputPromptId)?.name || "(Deleted)";
                      const cfgName = modelConfigs.find(c => c.id === session.modelConfigId)?.name || "(Deleted)";

                      return (
                        <div
                          key={session.id}
                          className="flex items-start justify-between p-4 bg-white hover:bg-indigo-50/10 border border-slate-200 hover:border-indigo-100 rounded-xl shadow-xs transition-all duration-200 text-left"
                        >
                          <div
                            onClick={() => {
                              handleLoadSession(session.id);
                              setIsLoadModalOpen(false);
                            }}
                            className="flex-1 cursor-pointer pr-4"
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold text-sm text-slate-800">{session.name}</span>
                              <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-slate-400" />
                                {new Date(session.createdAt).toLocaleString()}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2.5 text-[11px] text-slate-600 font-semibold bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[10px] text-indigo-600 uppercase font-bold shrink-0">Sys:</span>
                                <span className="truncate text-slate-700 font-medium">{sysName}</span>
                              </div>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[10px] text-emerald-600 uppercase font-bold shrink-0">Inp:</span>
                                <span className="truncate text-slate-700 font-medium">{inpName}</span>
                              </div>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[10px] text-orange-600 uppercase font-bold shrink-0">Cfg:</span>
                                <span className="truncate text-slate-700 font-medium">{cfgName}</span>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteSession(session.id)}
                            className="p-2 border border-slate-100 bg-slate-50 hover:bg-rose-50 hover:border-rose-100 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer shrink-0 mt-0.5"
                            title="Delete Preset"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setIsLoadModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 bg-white rounded-lg text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
