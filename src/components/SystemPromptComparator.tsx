import { useState, useEffect } from "react";
import { 
  Play, 
  RefreshCw, 
  Check, 
  Copy, 
  AlertTriangle, 
  Columns, 
  Sparkles, 
  Gauge, 
  Coins, 
  Clock, 
  Plus,
  Trash,
  Terminal,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Calendar,
  Database,
  Edit3,
  Info
} from "lucide-react";
import { SystemPrompt, InputPrompt, ModelConfig, LLMResult, ComparisonSession, PRESET_MODELS } from "../types";
import { fetchLLMResponse } from "../openrouter";
import { db } from "../db";
import { motion, AnimatePresence } from "motion/react";

interface SystemPromptComparatorProps {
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

export default function SystemPromptComparator({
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
}: SystemPromptComparatorProps) {
  // Shared parameter states
  const [sharedInpId, setSharedInpId] = useState("");
  const [sharedCfgId, setSharedCfgId] = useState("");

  // Variant system prompts to compare
  const [sysA, setSysA] = useState("");
  const [sysB, setSysB] = useState("");

  // Modal States for inline editing & adding
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"system" | "input" | "model" | null>(null);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);
  const [systemPromptTarget, setSystemPromptTarget] = useState<"A" | "B" | null>(null);
  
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

  const openAddSystem = (target: "A" | "B") => {
    setModalType("system");
    setModalMode("add");
    setSystemPromptTarget(target);
    setEditingPromptId(null);
    setModalName(`System Prompt V${systemPrompts.length + 1}`);
    setModalContent("You are a helpful assistant.");
    setIsModalOpen(true);
  };

  const openEditSystem = (prompt: SystemPrompt, target: "A" | "B") => {
    setModalType("system");
    setModalMode("edit");
    setSystemPromptTarget(target);
    setEditingPromptId(prompt.id);
    setModalName(prompt.name);
    setModalContent(prompt.content);
    setIsModalOpen(true);
  };

  const openAddInput = () => {
    setModalType("input");
    setModalMode("add");
    setSystemPromptTarget(null);
    setEditingPromptId(null);
    setModalName(`Input Prompt V${inputPrompts.length + 1}`);
    setModalContent("");
    setIsModalOpen(true);
  };

  const openEditInput = (prompt: InputPrompt) => {
    setModalType("input");
    setModalMode("edit");
    setSystemPromptTarget(null);
    setEditingPromptId(prompt.id);
    setModalName(prompt.name);
    setModalContent(prompt.content);
    setIsModalOpen(true);
  };

  const openAddModel = () => {
    setModalType("model");
    setModalMode("add");
    setSystemPromptTarget(null);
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
    setSystemPromptTarget(null);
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
      const activeSystem = systemPromptTarget === "A" ? activeSysA : activeSysB;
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
          if (systemPromptTarget === "A") {
            setSysA(id);
          } else {
            setSysB(id);
          }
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
        isStarred: modalMode === "add" ? false : (activeInp?.isStarred)
      };
      if (onSaveInputPrompt) {
        onSaveInputPrompt(newInput);
        if (modalMode === "add") {
          setSharedInpId(id);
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
        isStarred: modalMode === "add" ? false : (activeCfg?.isStarred)
      };
      if (onSaveModelConfig) {
        onSaveModelConfig(newConfig);
        if (modalMode === "add") {
          setSharedCfgId(id);
        }
      }
    }
    setIsModalOpen(false);
  };

  // Presets
  const [savedSessions, setSavedSessions] = useState<ComparisonSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);

  // States
  const [loadingA, setLoadingA] = useState(false);
  const [loadingB, setLoadingB] = useState(false);
  const [lastTriedA, setLastTriedA] = useState("");
  const [lastTriedB, setLastTriedB] = useState("");
  const [errorA, setErrorA] = useState<string | null>(null);
  const [errorB, setErrorB] = useState<string | null>(null);
  const [copiedA, setCopiedA] = useState(false);
  const [copiedB, setCopiedB] = useState(false);

  // Sync defaults on load or lists update
  useEffect(() => {
    const isSysAValid = systemPrompts.some(p => p.id === sysA);
    const isSysBValid = systemPrompts.some(p => p.id === sysB);
    if (systemPrompts.length > 0 && (!sysA || !isSysAValid)) {
      const starred = systemPrompts.find(p => p.isStarred);
      setSysA(starred ? starred.id : systemPrompts[0].id);
    }
    if (systemPrompts.length > 0 && (!sysB || !isSysBValid)) {
      const fallbackIndex = systemPrompts.length > 1 ? 1 : 0;
      setSysB(systemPrompts[fallbackIndex].id);
    }
    
    const isInputValid = inputPrompts.some(p => p.id === sharedInpId);
    if (inputPrompts.length > 0 && (!sharedInpId || !isInputValid)) {
      const starred = inputPrompts.find(p => p.isStarred);
      setSharedInpId(starred ? starred.id : inputPrompts[0].id);
    }
    
    const isCfgValid = modelConfigs.some(c => c.id === sharedCfgId);
    if (modelConfigs.length > 0 && (!sharedCfgId || !isCfgValid)) {
      const starred = modelConfigs.find(c => c.isStarred);
      setSharedCfgId(starred ? starred.id : modelConfigs[0].id);
    }
  }, [systemPrompts, inputPrompts, modelConfigs, sysA, sysB, sharedInpId, sharedCfgId]);

  // Load comparison presets filtered by mode
  useEffect(() => {
    async function loadSessions() {
      try {
        const list = await db.getComparisonSessionsForTask(taskId);
        // Filter sessions that are system comparison or auto-detected as system
        const systemSessions = list.filter(s => s.compareMode === "system" || s.systemPromptAId !== s.systemPromptBId);
        setSavedSessions(systemSessions);
      } catch (e) {
        console.error("Failed to load comparison presets:", e);
      }
    }
    loadSessions();
    setActiveSessionId("");
  }, [taskId]);

  // Preset operations
  const handleSaveSession = async () => {
    if (!sysA || !sysB || !sharedInpId || !sharedCfgId) {
      alert("Please ensure Candidate selections are complete.");
      return;
    }

    try {
      const existingNames = savedSessions.map(s => s.name);
      let index = 1;
      let name = `SysPrompt Comp #${index}`;
      while (existingNames.includes(name)) {
        index++;
        name = `SysPrompt Comp #${index}`;
      }

      const id = "comp_sys_" + Math.random().toString(36).substr(2, 9);
      const newSession: ComparisonSession = {
        id,
        taskId,
        name,
        systemPromptAId: sysA,
        systemPromptBId: sysB,
        modelConfigAId: sharedCfgId,
        modelConfigBId: sharedCfgId,
        inputPromptId: sharedInpId,
        compareMode: "system",
        createdAt: Date.now()
      };

      await db.saveComparisonSession(newSession);
      const list = await db.getComparisonSessionsForTask(taskId);
      setSavedSessions(list.filter(s => s.compareMode === "system" || s.systemPromptAId !== s.systemPromptBId));
      setActiveSessionId(id);
    } catch (e) {
      alert("Failed to save preset.");
    }
  };

  const handleLoadSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    if (!sessionId) return;
    const found = savedSessions.find(s => s.id === sessionId);
    if (found) {
      setSysA(found.systemPromptAId);
      setSysB(found.systemPromptBId);
      setSharedCfgId(found.modelConfigAId);
      setSharedInpId(found.inputPromptId);
    }
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await db.deleteComparisonSession(id);
      const list = await db.getComparisonSessionsForTask(taskId);
      setSavedSessions(list.filter(s => s.compareMode === "system" || s.systemPromptAId !== s.systemPromptBId));
      if (activeSessionId === id) {
        setActiveSessionId("");
      }
    } catch (e) {
      alert("Failed to delete preset.");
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

  // Objects
  const activeSysA = systemPrompts.find(p => p.id === sysA);
  const activeSysB = systemPrompts.find(p => p.id === sysB);
  const activeInp = inputPrompts.find(p => p.id === sharedInpId);
  const activeCfg = modelConfigs.find(c => c.id === sharedCfgId);

  // Cache keys
  const cacheKeyA = `${sysA}_${sharedInpId}_${sharedCfgId}`;
  const cacheKeyB = `${sysB}_${sharedInpId}_${sharedCfgId}`;

  const cachedA = results.find(r => r.id === cacheKeyA);
  const cachedB = results.find(r => r.id === cacheKeyB);

  // Run Panel A
  const handleRunA = async () => {
    if (!activeSysA || !activeInp || !activeCfg) return;
    if (!apiKey) {
      setErrorA("OpenRouter API key is missing. Set it in sidebar.");
      return;
    }

    setLoadingA(true);
    setErrorA(null);

    try {
      const res = await fetchLLMResponse(
        apiKey,
        activeCfg.modelName,
        activeSysA.content,
        activeInp.content,
        activeCfg.temperature,
        activeCfg.maxTokens,
        activeCfg.topP,
        activeCfg.reasoningEffort,
        activeCfg.jsonSchema,
        activeCfg.provider
      );

      const payload: LLMResult = {
        id: cacheKeyA,
        taskId,
        systemPromptId: sysA,
        inputPromptId: sharedInpId,
        modelConfigId: sharedCfgId,
        systemPromptContent: activeSysA.content,
        inputPromptContent: activeInp.content,
        modelConfigJson: JSON.stringify(activeCfg),
        output: res.output,
        metrics: res.metrics,
        createdAt: Date.now()
      };

      onSaveResult(payload);
    } catch (err: any) {
      setErrorA(err.message || "Evaluation failed.");
    } finally {
      setLoadingA(false);
    }
  };

  // Run Panel B
  const handleRunB = async () => {
    if (!activeSysB || !activeInp || !activeCfg) return;
    if (!apiKey) {
      setErrorB("OpenRouter API key is missing. Set it in sidebar.");
      return;
    }

    setLoadingB(true);
    setErrorB(null);

    try {
      const res = await fetchLLMResponse(
        apiKey,
        activeCfg.modelName,
        activeSysB.content,
        activeInp.content,
        activeCfg.temperature,
        activeCfg.maxTokens,
        activeCfg.topP,
        activeCfg.reasoningEffort,
        activeCfg.jsonSchema,
        activeCfg.provider
      );

      const payload: LLMResult = {
        id: cacheKeyB,
        taskId,
        systemPromptId: sysB,
        inputPromptId: sharedInpId,
        modelConfigId: sharedCfgId,
        systemPromptContent: activeSysB.content,
        inputPromptContent: activeInp.content,
        modelConfigJson: JSON.stringify(activeCfg),
        output: res.output,
        metrics: res.metrics,
        createdAt: Date.now()
      };

      onSaveResult(payload);
    } catch (err: any) {
      setErrorB(err.message || "Evaluation failed.");
    } finally {
      setLoadingB(false);
    }
  };

  // Auto-run evaluation on parameter changes
  useEffect(() => {
    if (!sysA || !sharedInpId || !sharedCfgId) return;
    if (apiKey && !cachedA && !loadingA && cacheKeyA !== lastTriedA) {
      setLastTriedA(cacheKeyA);
      handleRunA();
    }
  }, [sysA, sharedInpId, sharedCfgId, apiKey, cachedA, loadingA, cacheKeyA, lastTriedA]);

  useEffect(() => {
    if (!sysB || !sharedInpId || !sharedCfgId) return;
    if (apiKey && !cachedB && !loadingB && cacheKeyB !== lastTriedB) {
      setLastTriedB(cacheKeyB);
      handleRunB();
    }
  }, [sysB, sharedInpId, sharedCfgId, apiKey, cachedB, loadingB, cacheKeyB, lastTriedB]);

  const handleCopyA = () => {
    if (!cachedA) return;
    navigator.clipboard.writeText(cachedA.output);
    setCopiedA(true);
    setTimeout(() => setCopiedA(false), 2000);
  };

  const handleCopyB = () => {
    if (!cachedB) return;
    navigator.clipboard.writeText(cachedB.output);
    setCopiedB(true);
    setTimeout(() => setCopiedB(false), 2000);
  };

  const getWinner = () => {
    if (!cachedA?.metrics || !cachedB?.metrics) return null;
    const costA = cachedA.metrics.cost || 0;
    const costB = cachedB.metrics.cost || 0;
    const speedA = cachedA.metrics.tokenSpeed || 0;
    const speedB = cachedB.metrics.tokenSpeed || 0;

    return {
      cheaper: costA < costB ? "A" : costB < costA ? "B" : "Equal",
      faster: speedA > speedB ? "A" : speedB > speedA ? "B" : "Equal"
    };
  };

  const winner = getWinner();

  return (
    <div id="system-prompt-comparator-dashboard" className="h-full flex flex-col min-h-0 bg-slate-50">

      {/* Shared variables row */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-4 flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-[220px] max-w-sm flex-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">Model Profile:</span>
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <select
                value={sharedCfgId}
                onChange={(e) => {
                  if (e.target.value === "_add_new_") {
                    openAddModel();
                  } else {
                    setSharedCfgId(e.target.value);
                  }
                }}
                className="flex-1 min-w-0 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
              >
                {modelConfigs.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
                <option value="_add_new_" className="text-indigo-600 font-bold bg-indigo-50/50">
                  ➕ Add New Model Profile...
                </option>
              </select>
              <button
                onClick={() => {
                  if (activeCfg) openEditModel(activeCfg);
                }}
                disabled={!activeCfg}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Preview / Edit Model Profile"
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

          <div className="flex items-center gap-1.5 min-w-[220px] max-w-sm flex-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">User Input:</span>
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <select
                value={sharedInpId}
                onChange={(e) => {
                  if (e.target.value === "_add_new_") {
                    openAddInput();
                  } else {
                    setSharedInpId(e.target.value);
                  }
                }}
                className="flex-1 min-w-0 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
              >
                {inputPrompts.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
                <option value="_add_new_" className="text-indigo-600 font-bold bg-indigo-50/50">
                  ➕ Add New Input Prompt...
                </option>
              </select>
              <button
                onClick={() => {
                  if (activeInp) openEditInput(activeInp);
                }}
                disabled={!activeInp}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Preview / Edit User Input"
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
            </div>
          </div>
        </div>
      </div>

      {/* Main split work space */}
      <div className="flex-1 flex overflow-hidden min-h-0 p-3 gap-3">
        
        {/* PANEL A */}
        <div className="flex-1 flex flex-col bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden min-h-0">
          <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="text-[10px] font-bold text-slate-400 font-display uppercase tracking-wider shrink-0">Variant A:</span>
              <select
                value={sysA}
                onChange={(e) => {
                  if (e.target.value === "_add_new_") {
                    openAddSystem("A");
                  } else {
                    setSysA(e.target.value);
                  }
                }}
                className="max-w-[180px] sm:max-w-[260px] flex-1 min-w-0 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none text-slate-800"
              >
                {systemPrompts.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
                <option value="_add_new_" className="text-indigo-600 font-bold bg-indigo-50/50">
                  ➕ Add New System Prompt...
                </option>
              </select>
              <button
                onClick={() => {
                  if (activeSysA) openEditSystem(activeSysA, "A");
                }}
                disabled={!activeSysA}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Preview / Edit System Prompt A"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => openAddSystem("A")}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Add new System Prompt"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleRunA}
                disabled={loadingA || !apiKey}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Force recall OpenRouter API again (Bypass cache)"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingA ? "animate-spin" : ""}`} />
              </button>
              {cachedA && (
                <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full font-bold shrink-0">
                  ● Cached
                </span>
              )}
            </div>
          </div>

          {/* Metrics */}
          {cachedA?.metrics && (
            <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] shrink-0 font-mono text-slate-500">
              <span className="flex items-center gap-1">
                <Coins className="w-3 h-3 text-slate-400" />
                Cost: <b className="text-slate-800">${cachedA.metrics.cost?.toFixed(5)}</b>
                {winner?.cheaper === "A" && (
                  <span className="text-[8px] bg-emerald-50 text-emerald-700 font-bold px-1 py-0.2 rounded font-sans">Cheapest</span>
                )}
              </span>
              <span className="flex items-center gap-1">
                <Gauge className="w-3 h-3 text-slate-400" />
                Speed: <b className="text-slate-800">{cachedA.metrics.tokenSpeed} t/s</b>
                {winner?.faster === "A" && (
                  <span className="text-[8px] bg-indigo-50 text-indigo-700 font-bold px-1 py-0.2 rounded font-sans">Fastest</span>
                )}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" />
                Latency: <b className="text-slate-800">{((cachedA.metrics.latency || 0) / 1000).toFixed(2)}s</b>
              </span>
            </div>
          )}

          {/* Content Pane */}
          <div className="flex-1 p-3 overflow-y-auto min-h-0 relative">
            {loadingA ? (
              <div className="absolute inset-0 bg-white/70 flex flex-col items-center justify-center text-center space-y-2">
                <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin" />
                <span className="text-xs text-slate-500 font-medium">Generating response...</span>
              </div>
            ) : errorA ? (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-800 text-xs font-mono break-words">
                <div className="flex items-center gap-1.5 font-bold mb-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> Error
                </div>
                {errorA}
              </div>
            ) : cachedA ? (
              <div className="space-y-3">
                <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100 shrink-0">
                  <span className="text-[10px] text-slate-500 font-bold truncate">Prompt details used</span>
                  <button
                    onClick={handleCopyA}
                    className="flex items-center gap-1 text-[10px] font-bold border border-slate-200 rounded px-2 py-1 hover:bg-slate-50 text-slate-500 transition-colors bg-white cursor-pointer"
                  >
                    {copiedA ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copiedA ? "Copied" : "Copy Output"}
                  </button>
                </div>
                <div className="text-xs text-slate-800 whitespace-pre-wrap font-mono leading-relaxed bg-slate-50/50 p-3 border border-slate-100 rounded-xl">
                  {cachedA.output}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-1.5 p-4">
                <Sparkles className="w-5 h-5 text-slate-300" />
                <p className="text-[10px] text-slate-400">Response is not evaluated yet.</p>
                <button
                  onClick={handleRunA}
                  className="px-2 py-1 text-[10px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors mt-1 cursor-pointer"
                >
                  Generate response A
                </button>
              </div>
            )}
          </div>
        </div>

        {/* PANEL B */}
        <div className="flex-1 flex flex-col bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden min-h-0">
          <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="text-[10px] font-bold text-slate-400 font-display uppercase tracking-wider shrink-0">Variant B:</span>
              <select
                value={sysB}
                onChange={(e) => {
                  if (e.target.value === "_add_new_") {
                    openAddSystem("B");
                  } else {
                    setSysB(e.target.value);
                  }
                }}
                className="max-w-[180px] sm:max-w-[260px] flex-1 min-w-0 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none text-slate-800"
              >
                {systemPrompts.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
                <option value="_add_new_" className="text-indigo-600 font-bold bg-indigo-50/50">
                  ➕ Add New System Prompt...
                </option>
              </select>
              <button
                onClick={() => {
                  if (activeSysB) openEditSystem(activeSysB, "B");
                }}
                disabled={!activeSysB}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Preview / Edit System Prompt B"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => openAddSystem("B")}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Add new System Prompt"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleRunB}
                disabled={loadingB || !apiKey}
                className="p-1.5 bg-white border border-slate-200 hover:border-indigo-100 hover:bg-indigo-50/10 text-slate-500 hover:text-indigo-600 disabled:opacity-40 rounded-lg transition-all cursor-pointer shadow-xs shrink-0 flex items-center justify-center"
                title="Force recall OpenRouter API again (Bypass cache)"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingB ? "animate-spin" : ""}`} />
              </button>
              {cachedB && (
                <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full font-bold shrink-0">
                  ● Cached
                </span>
              )}
            </div>
          </div>

          {/* Metrics */}
          {cachedB?.metrics && (
            <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] shrink-0 font-mono text-slate-500">
              <span className="flex items-center gap-1">
                <Coins className="w-3 h-3 text-slate-400" />
                Cost: <b className="text-slate-800">${cachedB.metrics.cost?.toFixed(5)}</b>
                {winner?.cheaper === "B" && (
                  <span className="text-[8px] bg-emerald-50 text-emerald-700 font-bold px-1 py-0.2 rounded font-sans">Cheapest</span>
                )}
              </span>
              <span className="flex items-center gap-1">
                <Gauge className="w-3 h-3 text-slate-400" />
                Speed: <b className="text-slate-800">{cachedB.metrics.tokenSpeed} t/s</b>
                {winner?.faster === "B" && (
                  <span className="text-[8px] bg-indigo-50 text-indigo-700 font-bold px-1 py-0.2 rounded font-sans">Fastest</span>
                )}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" />
                Latency: <b className="text-slate-800">{((cachedB.metrics.latency || 0) / 1000).toFixed(2)}s</b>
              </span>
            </div>
          )}

          {/* Content Pane */}
          <div className="flex-1 p-3 overflow-y-auto min-h-0 relative">
            {loadingB ? (
              <div className="absolute inset-0 bg-white/70 flex flex-col items-center justify-center text-center space-y-2">
                <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin" />
                <span className="text-xs text-slate-500 font-medium">Generating response...</span>
              </div>
            ) : errorB ? (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-800 text-xs font-mono break-words">
                <div className="flex items-center gap-1.5 font-bold mb-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> Error
                </div>
                {errorB}
              </div>
            ) : cachedB ? (
              <div className="space-y-3">
                <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100 shrink-0">
                  <span className="text-[10px] text-slate-500 font-bold truncate">Prompt details used</span>
                  <button
                    onClick={handleCopyB}
                    className="flex items-center gap-1 text-[10px] font-bold border border-slate-200 rounded px-2 py-1 hover:bg-slate-50 text-slate-500 transition-colors bg-white cursor-pointer"
                  >
                    {copiedB ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copiedB ? "Copied" : "Copy Output"}
                  </button>
                </div>
                <div className="text-xs text-slate-800 whitespace-pre-wrap font-mono leading-relaxed bg-slate-50/50 p-3 border border-slate-100 rounded-xl">
                  {cachedB.output}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-1.5 p-4">
                <Sparkles className="w-5 h-5 text-slate-300" />
                <p className="text-[10px] text-slate-400">Response is not evaluated yet.</p>
                <button
                  onClick={handleRunB}
                  className="px-2 py-1 text-[10px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors mt-1 cursor-pointer"
                >
                  Generate response B
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Presets Footer bar */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-display font-bold text-xs">
            <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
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

      {/* Inline Editing Modal */}
      <AnimatePresence>
        {isModalOpen && (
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
              className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8 z-50 flex flex-col cursor-default"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950 shrink-0">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 animate-fade-in">
                  {modalMode === "add" ? "➕ Create New" : "📝 Edit"} {
                    modalType === "system" ? "System Prompt" :
                    modalType === "input" ? "User Input" : "Model Config Profile"
                  }
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-semibold text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto min-h-0">
                {/* Common Name field */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">Name Label</label>
                  <input
                    type="text"
                    value={modalName}
                    onChange={(e) => setModalName(e.target.value)}
                    placeholder="e.g. My Custom Prompt Variant"
                    className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800 bg-white"
                  />
                </div>

                {/* Prompt specific content block */}
                {(modalType === "system" || modalType === "input") && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">Content Body</label>
                    <textarea
                      rows={10}
                      value={modalContent}
                      onChange={(e) => setModalContent(e.target.value)}
                      placeholder={modalType === "system" ? "You are an AI assistant..." : "Enter the user query / text..."}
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
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-sm flex items-center gap-1 cursor-pointer"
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
                    Load System Prompt Comparator Preset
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
                      const sysAName = systemPrompts.find(p => p.id === session.systemPromptAId)?.name || "(Deleted)";
                      const sysBName = systemPrompts.find(p => p.id === session.systemPromptBId)?.name || "(Deleted)";
                      const inpName = inputPrompts.find(p => p.id === session.inputPromptId)?.name || "(Deleted)";
                      const cfgName = modelConfigs.find(c => c.id === session.modelConfigAId)?.name || "(Deleted)";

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

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5 text-[11px] text-slate-600 font-semibold bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[10px] text-indigo-600 uppercase font-bold shrink-0">Sys A:</span>
                                <span className="truncate text-slate-700 font-medium">{sysAName}</span>
                              </div>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[10px] text-indigo-700 uppercase font-bold shrink-0">Sys B:</span>
                                <span className="truncate text-slate-700 font-medium">{sysBName}</span>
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
