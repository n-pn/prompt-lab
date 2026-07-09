import { useState } from "react";
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  Settings2, 
  Terminal, 
  MessageSquare, 
  Cpu,
  Info,
  ThumbsUp,
  ThumbsDown,
  Star
} from "lucide-react";
import { SystemPrompt, InputPrompt, ModelConfig, PRESET_MODELS } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface ConfigManagerProps {
  taskId: string;
  systemPrompts: SystemPrompt[];
  inputPrompts: InputPrompt[];
  modelConfigs: ModelConfig[];
  onSaveSystemPrompt: (prompt: SystemPrompt) => void;
  onDeleteSystemPrompt: (id: string) => void;
  onSaveInputPrompt: (prompt: InputPrompt) => void;
  onDeleteInputPrompt: (id: string) => void;
  onSaveModelConfig: (config: ModelConfig) => void;
  onDeleteModelConfig: (id: string) => void;
}

type SubTab = "system" | "inputs" | "models";
type FilterType = "all" | "upvoted" | "downvoted" | "starred";

export default function ConfigManager({
  taskId,
  systemPrompts,
  inputPrompts,
  modelConfigs,
  onSaveSystemPrompt,
  onDeleteSystemPrompt,
  onSaveInputPrompt,
  onDeleteInputPrompt,
  onSaveModelConfig,
  onDeleteModelConfig
}: ConfigManagerProps) {
  const [activeTab, setActiveTab] = useState<SubTab>("system");
  const [filter, setFilter] = useState<FilterType>("all");

  // Editing state (triggers modal when not null)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editContent, setEditContent] = useState("");

  // Model-specific editing state
  const [editModelName, setEditModelName] = useState("google/gemini-2.5-flash");
  const [editTemperature, setEditTemperature] = useState(0.7);
  const [editMaxTokens, setEditMaxTokens] = useState(1000);
  const [editTopP, setEditTopP] = useState(1.0);
  const [editReasoningEffort, setEditReasoningEffort] = useState<string>("none");
  const [editJsonSchema, setEditJsonSchema] = useState<string>("");
  const [editProvider, setEditProvider] = useState<string>("");
  const [isCustomModel, setIsCustomModel] = useState(false);

  // Voting & Starring Handlers
  const handleToggleUpvoteSystem = (p: SystemPrompt) => {
    const isUpvoted = !p.isUpvoted;
    onSaveSystemPrompt({
      ...p,
      isUpvoted,
      isDownvoted: isUpvoted ? false : p.isDownvoted
    });
  };

  const handleToggleDownvoteSystem = (p: SystemPrompt) => {
    const isDownvoted = !p.isDownvoted;
    onSaveSystemPrompt({
      ...p,
      isDownvoted,
      isUpvoted: isDownvoted ? false : p.isUpvoted
    });
  };

  const handleToggleStarSystem = (p: SystemPrompt) => {
    const willBeStarred = !p.isStarred;
    if (willBeStarred) {
      // Unstar all others of this type for this task
      for (const other of systemPrompts) {
        if (other.isStarred && other.id !== p.id) {
          onSaveSystemPrompt({ ...other, isStarred: false });
        }
      }
      onSaveSystemPrompt({ ...p, isStarred: true, isUpvoted: true, isDownvoted: false });
    } else {
      onSaveSystemPrompt({ ...p, isStarred: false });
    }
  };

  const handleToggleUpvoteInput = (p: InputPrompt) => {
    const isUpvoted = !p.isUpvoted;
    onSaveInputPrompt({
      ...p,
      isUpvoted,
      isDownvoted: isUpvoted ? false : p.isDownvoted
    });
  };

  const handleToggleDownvoteInput = (p: InputPrompt) => {
    const isDownvoted = !p.isDownvoted;
    onSaveInputPrompt({
      ...p,
      isDownvoted,
      isUpvoted: isDownvoted ? false : p.isUpvoted
    });
  };

  const handleToggleStarInput = (p: InputPrompt) => {
    const willBeStarred = !p.isStarred;
    if (willBeStarred) {
      // Unstar all others of this type for this task
      for (const other of inputPrompts) {
        if (other.isStarred && other.id !== p.id) {
          onSaveInputPrompt({ ...other, isStarred: false });
        }
      }
      onSaveInputPrompt({ ...p, isStarred: true, isUpvoted: true, isDownvoted: false });
    } else {
      onSaveInputPrompt({ ...p, isStarred: false });
    }
  };

  const handleToggleUpvoteModel = (c: ModelConfig) => {
    const isUpvoted = !c.isUpvoted;
    onSaveModelConfig({
      ...c,
      isUpvoted,
      isDownvoted: isUpvoted ? false : c.isDownvoted
    });
  };

  const handleToggleDownvoteModel = (c: ModelConfig) => {
    const isDownvoted = !c.isDownvoted;
    onSaveModelConfig({
      ...c,
      isDownvoted,
      isUpvoted: isDownvoted ? false : c.isUpvoted
    });
  };

  const handleToggleStarModel = (c: ModelConfig) => {
    const willBeStarred = !c.isStarred;
    if (willBeStarred) {
      // Unstar all others of this type for this task
      for (const other of modelConfigs) {
        if (other.isStarred && other.id !== c.id) {
          onSaveModelConfig({ ...other, isStarred: false });
        }
      }
      onSaveModelConfig({ ...c, isStarred: true, isUpvoted: true, isDownvoted: false });
    } else {
      onSaveModelConfig({ ...c, isStarred: false });
    }
  };

  // Filter lists based on selected filter
  const filteredSystemPrompts = systemPrompts.filter((p) => {
    if (filter === "starred") return p.isStarred;
    if (filter === "upvoted") return p.isUpvoted;
    if (filter === "downvoted") return p.isDownvoted;
    return true;
  });

  const filteredInputPrompts = inputPrompts.filter((p) => {
    if (filter === "starred") return p.isStarred;
    if (filter === "upvoted") return p.isUpvoted;
    if (filter === "downvoted") return p.isDownvoted;
    return true;
  });

  const filteredModelConfigs = modelConfigs.filter((c) => {
    if (filter === "starred") return c.isStarred;
    if (filter === "upvoted") return c.isUpvoted;
    if (filter === "downvoted") return c.isDownvoted;
    return true;
  });

  const totalCount = 
    activeTab === "system" ? systemPrompts.length :
    activeTab === "inputs" ? inputPrompts.length :
    modelConfigs.length;

  const currentFilteredListLength = 
    activeTab === "system" ? filteredSystemPrompts.length :
    activeTab === "inputs" ? filteredInputPrompts.length :
    filteredModelConfigs.length;

  const startNewSystemPrompt = () => {
    const id = "sys_" + Math.random().toString(36).substr(2, 9);
    setEditingId(id);
    setEditName(`System Prompt V${systemPrompts.length + 1}`);
    setEditContent("You are a helpful assistant.");
  };

  const startNewInputPrompt = () => {
    const id = "input_" + Math.random().toString(36).substr(2, 9);
    setEditingId(id);
    setEditName(`User Input #${inputPrompts.length + 1}`);
    setEditContent("");
  };

  const startNewModelConfig = () => {
    const id = "cfg_" + Math.random().toString(36).substr(2, 9);
    setEditingId(id);
    setEditName(`Model Profile #${modelConfigs.length + 1}`);
    setEditModelName("google/gemini-2.5-flash");
    setEditTemperature(0.7);
    setEditMaxTokens(1024);
    setEditTopP(1.0);
    setEditReasoningEffort("none");
    setEditJsonSchema("");
    setEditProvider("");
    setIsCustomModel(false);
  };

  const saveSystem = () => {
    if (!editName.trim() || !editingId) return;
    onSaveSystemPrompt({
      id: editingId,
      taskId,
      name: editName.trim(),
      content: editContent,
      createdAt: Date.now()
    });
    setEditingId(null);
  };

  const saveInput = () => {
    if (!editName.trim() || !editingId) return;
    onSaveInputPrompt({
      id: editingId,
      taskId,
      name: editName.trim(),
      content: editContent,
      createdAt: Date.now()
    });
    setEditingId(null);
  };

  const saveModel = () => {
    if (!editName.trim() || !editingId) return;
    onSaveModelConfig({
      id: editingId,
      taskId,
      name: editName.trim(),
      modelName: editModelName,
      temperature: editTemperature,
      maxTokens: editMaxTokens,
      topP: editTopP,
      reasoningEffort: editReasoningEffort !== "none" ? editReasoningEffort : undefined,
      jsonSchema: editJsonSchema.trim() !== "" ? editJsonSchema : undefined,
      provider: editProvider.trim() !== "" ? editProvider : undefined,
      createdAt: Date.now()
    });
    setEditingId(null);
  };

  const handleEditSystem = (p: SystemPrompt) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditContent(p.content);
  };

  const handleEditInput = (p: InputPrompt) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditContent(p.content);
  };

  const handleEditModel = (c: ModelConfig) => {
    setEditingId(c.id);
    setEditName(c.name);
    setEditModelName(c.modelName);
    setEditTemperature(c.temperature);
    setEditMaxTokens(c.maxTokens);
    setEditTopP(c.topP);
    setEditReasoningEffort(c.reasoningEffort || "none");
    setEditJsonSchema(c.jsonSchema || "");
    setEditProvider(c.provider || "");
    setIsCustomModel(!PRESET_MODELS.some(m => m.id === c.modelName));
  };

  return (
    <div id="config-manager-dashboard" className="h-full flex flex-col bg-slate-50">
      {/* Sub tabs and Action controls */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-100 bg-white px-4 shrink-0">
        <div className="flex pt-2">
          <button
            onClick={() => { setActiveTab("system"); setEditingId(null); }}
            className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "system"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Terminal className="w-3.5 h-3.5" /> System ({systemPrompts.length})
          </button>
          <button
            onClick={() => { setActiveTab("inputs"); setEditingId(null); }}
            className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "inputs"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Input ({inputPrompts.length})
          </button>
          <button
            onClick={() => { setActiveTab("models"); setEditingId(null); }}
            className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === "models"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            <Cpu className="w-3.5 h-3.5" /> Profile ({modelConfigs.length})
          </button>
        </div>
      </div>

      {/* Navigation Filter Bar */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-200 bg-white px-4 py-2 shrink-0 gap-2">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              filter === "all"
                ? "bg-white text-slate-800 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            All ({
              activeTab === "system" ? systemPrompts.length :
              activeTab === "inputs" ? inputPrompts.length :
              modelConfigs.length
            })
          </button>
          <button
            onClick={() => setFilter("starred")}
            className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              filter === "starred"
                ? "bg-amber-500 text-white shadow-sm"
                : "text-slate-500 hover:text-amber-600"
            }`}
            title="Starred"
          >
            <Star className={`w-3.5 h-3.5 ${filter === "starred" ? "fill-current" : ""}`} />
            ({
              activeTab === "system" ? systemPrompts.filter(p => p.isStarred).length :
              activeTab === "inputs" ? inputPrompts.filter(p => p.isStarred).length :
              modelConfigs.filter(c => c.isStarred).length
            })
          </button>
          <button
            onClick={() => setFilter("upvoted")}
            className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              filter === "upvoted"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-500 hover:text-emerald-600"
            }`}
            title="Upvoted"
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${filter === "upvoted" ? "fill-current" : ""}`} />
            ({
              activeTab === "system" ? systemPrompts.filter(p => p.isUpvoted).length :
              activeTab === "inputs" ? inputPrompts.filter(p => p.isUpvoted).length :
              modelConfigs.filter(c => c.isUpvoted).length
            })
          </button>
          <button
            onClick={() => setFilter("downvoted")}
            className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
              filter === "downvoted"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-slate-500 hover:text-rose-600"
            }`}
            title="Downvoted"
          >
            <ThumbsDown className={`w-3.5 h-3.5 ${filter === "downvoted" ? "fill-current" : ""}`} />
            ({
              activeTab === "system" ? systemPrompts.filter(p => p.isDownvoted).length :
              activeTab === "inputs" ? inputPrompts.filter(p => p.isDownvoted).length :
              modelConfigs.filter(c => c.isDownvoted).length
            })
          </button>
        </div>

        <button
          onClick={
            activeTab === "system" 
              ? startNewSystemPrompt 
              : activeTab === "inputs" 
              ? startNewInputPrompt 
              : startNewModelConfig
          }
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1 shadow-sm cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </div>

      {/* Main Full-Width Grid Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {totalCount === 0 ? (
          <div className="h-full max-w-sm mx-auto flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-white space-y-3">
            <div className="p-3 bg-slate-50 rounded-full text-slate-400">
              <Settings2 className="w-6 h-6 text-slate-300" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">No configurations set</h4>
              <p className="text-xs text-slate-500 mt-1">
                Click the "Add" button in the filter bar above to save your first variable variant.
              </p>
            </div>
          </div>
        ) : currentFilteredListLength === 0 ? (
          <div className="h-full max-w-sm mx-auto flex flex-col items-center justify-center text-center p-6 border border-slate-200 rounded-2xl bg-white space-y-2">
            <div className="p-3 bg-amber-50 text-amber-500 rounded-full">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">No matching variables</h4>
              <p className="text-xs text-slate-500 mt-1">
                There are no {activeTab === "system" ? "system prompts" : activeTab === "inputs" ? "user inputs" : "model configurations"} marked as "{filter}". Toggle the status buttons on each card to filter them.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            
            {/* System Prompts Cards */}
            {activeTab === "system" && filteredSystemPrompts.map((p) => (
              <div
                key={p.id}
                className={`group relative flex flex-col justify-between bg-white border p-3.5 rounded-xl shadow-xs transition-all hover:shadow-sm ${
                  p.isStarred 
                    ? "border-amber-400 bg-amber-50/5 ring-1 ring-amber-400" 
                    : "border-slate-200 hover:border-indigo-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div 
                      onClick={() => handleEditSystem(p)} 
                      className="flex items-center gap-1.5 truncate cursor-pointer hover:text-indigo-600 transition-colors flex-1"
                    >
                      {p.isStarred && (
                        <span className="shrink-0 flex items-center justify-center p-0.5 bg-amber-100 text-amber-600 rounded-md" title="Active System Prompt">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        </span>
                      )}
                      <h4 className="text-xs font-bold text-slate-800 truncate" title={p.name}>{p.name}</h4>
                    </div>
                    
                    {/* Buttons at header right */}
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleStarSystem(p)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          p.isStarred 
                            ? "text-amber-500 bg-amber-50 hover:bg-amber-100" 
                            : "text-slate-400 hover:text-amber-500 hover:bg-slate-50"
                        }`}
                        title={p.isStarred ? "Starred" : "Star"}
                      >
                        <Star className={`w-3.5 h-3.5 ${p.isStarred ? "fill-amber-500 text-amber-500" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleToggleUpvoteSystem(p)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          p.isUpvoted 
                            ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100" 
                            : "text-slate-400 hover:text-emerald-600 hover:bg-slate-50"
                        }`}
                        title="Upvote"
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${p.isUpvoted ? "fill-emerald-600 text-emerald-600" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleToggleDownvoteSystem(p)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          p.isDownvoted 
                            ? "text-rose-600 bg-rose-50 hover:bg-rose-100" 
                            : "text-slate-400 hover:text-rose-600 hover:bg-slate-50"
                        }`}
                        title="Downvote"
                      >
                        <ThumbsDown className={`w-3.5 h-3.5 ${p.isDownvoted ? "fill-rose-600 text-rose-600" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleEditSystem(p)}
                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-all cursor-pointer"
                        title="Edit System Prompt"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm("Delete this system prompt version?")) {
                            onDeleteSystemPrompt(p.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-all cursor-pointer"
                        title="Delete System Prompt"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p 
                    onClick={() => handleEditSystem(p)}
                    className="text-xs text-slate-500 line-clamp-3 font-mono whitespace-pre-wrap bg-slate-50/70 p-2 rounded-lg border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/10 cursor-pointer transition-all mb-2 min-h-[4rem]"
                  >
                    {p.content || "Empty prompt content"}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 pt-1.5 shrink-0 mt-1">
                  <span>Modified: {new Date(p.createdAt).toLocaleDateString()}</span>
                  <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">V{systemPrompts.indexOf(p) + 1}</span>
                </div>
              </div>
            ))}

            {/* Input Prompts Cards */}
            {activeTab === "inputs" && filteredInputPrompts.map((p) => (
              <div
                key={p.id}
                className={`group relative flex flex-col justify-between bg-white border p-3.5 rounded-xl shadow-xs transition-all hover:shadow-sm ${
                  p.isStarred 
                    ? "border-amber-400 bg-amber-50/5 ring-1 ring-amber-400" 
                    : "border-slate-200 hover:border-indigo-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div 
                      onClick={() => handleEditInput(p)} 
                      className="flex items-center gap-1.5 truncate cursor-pointer hover:text-indigo-600 transition-colors flex-1"
                    >
                      {p.isStarred && (
                        <span className="shrink-0 flex items-center justify-center p-0.5 bg-amber-100 text-amber-600 rounded-md" title="Active Input Prompt">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        </span>
                      )}
                      <h4 className="text-xs font-bold text-slate-800 truncate" title={p.name}>{p.name}</h4>
                    </div>
                    
                    {/* Buttons at header right */}
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleStarInput(p)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          p.isStarred 
                            ? "text-amber-500 bg-amber-50 hover:bg-amber-100" 
                            : "text-slate-400 hover:text-amber-500 hover:bg-slate-50"
                        }`}
                        title={p.isStarred ? "Starred" : "Star"}
                      >
                        <Star className={`w-3.5 h-3.5 ${p.isStarred ? "fill-amber-500 text-amber-500" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleToggleUpvoteInput(p)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          p.isUpvoted 
                            ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100" 
                            : "text-slate-400 hover:text-emerald-600 hover:bg-slate-50"
                        }`}
                        title="Upvote"
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${p.isUpvoted ? "fill-emerald-600 text-emerald-600" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleToggleDownvoteInput(p)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          p.isDownvoted 
                            ? "text-rose-600 bg-rose-50 hover:bg-rose-100" 
                            : "text-slate-400 hover:text-rose-600 hover:bg-slate-50"
                        }`}
                        title="Downvote"
                      >
                        <ThumbsDown className={`w-3.5 h-3.5 ${p.isDownvoted ? "fill-rose-600 text-rose-600" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleEditInput(p)}
                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-all cursor-pointer"
                        title="Edit Input Prompt"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm("Delete this input prompt version?")) {
                            onDeleteInputPrompt(p.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-all cursor-pointer"
                        title="Delete Input Prompt"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p 
                    onClick={() => handleEditInput(p)}
                    className="text-xs text-slate-500 line-clamp-3 font-mono whitespace-pre-wrap bg-slate-50/70 p-2 rounded-lg border border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/10 cursor-pointer transition-all mb-2 min-h-[4rem]"
                  >
                    {p.content || "Empty user input"}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 pt-1.5 shrink-0 mt-1">
                  <span>Modified: {new Date(p.createdAt).toLocaleDateString()}</span>
                  <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">#{inputPrompts.indexOf(p) + 1}</span>
                </div>
              </div>
            ))}

            {/* Model Profile Cards */}
            {activeTab === "models" && filteredModelConfigs.map((c) => (
              <div
                key={c.id}
                className={`group relative flex flex-col justify-between bg-white border p-3.5 rounded-xl shadow-xs transition-all hover:shadow-sm ${
                  c.isStarred 
                    ? "border-amber-400 bg-amber-50/5 ring-1 ring-amber-400" 
                    : "border-slate-200 hover:border-indigo-200"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div 
                      onClick={() => handleEditModel(c)} 
                      className="flex items-center gap-1.5 truncate cursor-pointer hover:text-indigo-600 transition-colors flex-1"
                    >
                      {c.isStarred && (
                        <span className="shrink-0 flex items-center justify-center p-0.5 bg-amber-100 text-amber-600 rounded-md" title="Active Model Profile">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        </span>
                      )}
                      <h4 className="text-xs font-bold text-slate-800 truncate" title={c.name}>{c.name}</h4>
                    </div>
                    
                    {/* Buttons at header right */}
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleToggleStarModel(c)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          c.isStarred 
                            ? "text-amber-500 bg-amber-50 hover:bg-amber-100" 
                            : "text-slate-400 hover:text-amber-500 hover:bg-slate-50"
                        }`}
                        title={c.isStarred ? "Starred" : "Star"}
                      >
                        <Star className={`w-3.5 h-3.5 ${c.isStarred ? "fill-amber-500 text-amber-500" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleToggleUpvoteModel(c)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          c.isUpvoted 
                            ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100" 
                            : "text-slate-400 hover:text-emerald-600 hover:bg-slate-50"
                        }`}
                        title="Upvote"
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${c.isUpvoted ? "fill-emerald-600 text-emerald-600" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleToggleDownvoteModel(c)}
                        className={`p-1 rounded-md transition-all cursor-pointer ${
                          c.isDownvoted 
                            ? "text-rose-600 bg-rose-50 hover:bg-rose-100" 
                            : "text-slate-400 hover:text-rose-600 hover:bg-slate-50"
                        }`}
                        title="Downvote"
                      >
                        <ThumbsDown className={`w-3.5 h-3.5 ${c.isDownvoted ? "fill-rose-600 text-rose-600" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleEditModel(c)}
                        className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-all cursor-pointer"
                        title="Edit Model Profile"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm("Delete this model profile?")) {
                            onDeleteModelConfig(c.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-all cursor-pointer"
                        title="Delete Model Profile"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div 
                    onClick={() => handleEditModel(c)}
                    className="space-y-2 mb-2 cursor-pointer hover:bg-slate-50/50 p-1.5 rounded-lg transition-all"
                  >
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-[11px] space-y-1 hover:border-indigo-100">
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-medium">Model:</span>
                        <span className="text-slate-700 font-mono font-bold truncate max-w-[140px]" title={c.modelName}>{c.modelName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-medium">Temp:</span>
                        <span className="text-slate-700 font-mono font-bold">{c.temperature}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-medium">Max Tokens:</span>
                        <span className="text-slate-700 font-mono font-bold">{c.maxTokens}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-medium">Top P:</span>
                        <span className="text-slate-700 font-mono font-bold">{c.topP}</span>
                      </div>
                      {c.reasoningEffort && c.reasoningEffort !== "none" ? (
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-medium">Reasoning:</span>
                          <span className="text-indigo-600 font-mono font-bold uppercase">{c.reasoningEffort}</span>
                        </div>
                      ) : null}
                      {c.jsonSchema ? (
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-medium">JSON Schema:</span>
                          <span className="text-emerald-600 font-semibold font-sans">Enabled</span>
                        </div>
                      ) : null}
                      {c.provider ? (
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-medium">Providers:</span>
                          <span className="text-slate-600 font-mono font-bold truncate max-w-[100px]" title={c.provider}>{c.provider}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 pt-1.5 shrink-0 mt-1">
                  <span>Modified: {new Date(c.createdAt).toLocaleDateString()}</span>
                  <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">P{modelConfigs.indexOf(c) + 1}</span>
                </div>
              </div>
            ))}

          </div>
        )}
      </div>

      {/* RENDER FORMS AS MODAL DIALOGS */}
      <AnimatePresence>
        {editingId && (
          <div 
            onClick={() => setEditingId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto cursor-pointer"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden my-8 cursor-default"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
                <div className="flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {activeTab === "system" ? "Configure System Prompt" : activeTab === "inputs" ? "Configure User Input" : "Configure Model Profile"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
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
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="e.g. Translation English-to-Spanish"
                    className="w-full p-2.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800"
                  />
                </div>

                {/* System Prompt Specific Field */}
                {activeTab === "system" && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">System Instructions / Prompt</label>
                    <textarea
                      rows={10}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      placeholder="Enter instructions that establish the AI behavior..."
                      className="w-full p-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono leading-relaxed bg-slate-50/30"
                    />
                  </div>
                )}

                {/* Input Prompt Specific Field */}
                {activeTab === "inputs" && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">User Input / Query Template</label>
                    <textarea
                      rows={10}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      placeholder="Enter the user text or content block to pass to the model..."
                      className="w-full p-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono leading-relaxed bg-slate-50/30"
                    />
                  </div>
                )}

                {/* Model Config Specific Fields */}
                {activeTab === "models" && (
                  <div className="space-y-4">
                    {/* Preset Selector */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 block">Preset Models</label>
                      <select
                        value={isCustomModel ? "custom" : editModelName}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "custom") {
                            setIsCustomModel(true);
                            if (PRESET_MODELS.some(m => m.id === editModelName)) {
                              setEditModelName("");
                            }
                          } else {
                            setIsCustomModel(false);
                            setEditModelName(val);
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
                          value={editModelName}
                          onChange={(e) => setEditModelName(e.target.value)}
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
                            onClick={() => setEditTemperature(prev => Math.max(0, parseFloat((prev - 0.05).toFixed(2))))}
                            className="px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-50 hover:text-indigo-600 transition font-bold border-r border-slate-100"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="0"
                            max="2"
                            step="0.05"
                            value={editTemperature}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0 : parseFloat(e.target.value);
                              setEditTemperature(Math.max(0, Math.min(2, val)));
                            }}
                            className="w-12 text-center text-xs bg-transparent font-mono font-bold text-indigo-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setEditTemperature(prev => Math.min(2, parseFloat((prev + 0.05).toFixed(2))))}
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
                            onClick={() => setEditTopP(prev => Math.max(0.1, parseFloat((prev - 0.05).toFixed(2))))}
                            className="px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-50 hover:text-indigo-600 transition font-bold border-r border-slate-100"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="0.1"
                            max="1"
                            step="0.05"
                            value={editTopP}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0.1 : parseFloat(e.target.value);
                              setEditTopP(Math.max(0.1, Math.min(1, val)));
                            }}
                            className="w-12 text-center text-xs bg-transparent font-mono font-bold text-indigo-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setEditTopP(prev => Math.min(1, parseFloat((prev + 0.05).toFixed(2))))}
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
                          value={editMaxTokens}
                          onChange={(e) => setEditMaxTokens(parseInt(e.target.value) || 2048)}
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
                          value={editReasoningEffort}
                          onChange={(e) => setEditReasoningEffort(e.target.value)}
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
                          value={editJsonSchema}
                          onChange={(e) => setEditJsonSchema(e.target.value)}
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
                          value={editProvider}
                          onChange={(e) => setEditProvider(e.target.value)}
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
                  onClick={() => setEditingId(null)}
                  className="px-4 py-2 border border-slate-200 bg-white rounded-lg text-slate-600 hover:bg-slate-50 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  id="editor-save-btn"
                  type="button"
                  onClick={activeTab === "system" ? saveSystem : activeTab === "inputs" ? saveInput : saveModel}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-sm shadow-indigo-100 flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
