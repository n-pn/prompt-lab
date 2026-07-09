import { useState, useEffect } from "react";
import { 
  Database, 
  Settings2, 
  Layers, 
  Columns, 
  AlertCircle,
  HelpCircle,
  Loader2,
  Sparkles,
  Terminal,
  Cpu,
  X,
  Menu
} from "lucide-react";
import { 
  Task, 
  SystemPrompt, 
  InputPrompt, 
  ModelConfig, 
  LLMResult, 
  AppSettings 
} from "./types";
import { db } from "./db";
import TaskSidebar from "./components/TaskSidebar";
import ConfigManager from "./components/ConfigManager";
import MatrixRunner from "./components/MatrixRunner";
import SystemPromptComparator from "./components/SystemPromptComparator";
import ModelConfigComparator from "./components/ModelConfigComparator";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  // Active task's specific items
  const [systemPrompts, setSystemPrompts] = useState<SystemPrompt[]>([]);
  const [inputPrompts, setInputPrompts] = useState<InputPrompt[]>([]);
  const [modelConfigs, setModelConfigs] = useState<ModelConfig[]>([]);
  const [results, setResults] = useState<LLMResult[]>([]);

  const [settings, setSettings] = useState<AppSettings>({
    openRouterApiKey: "",
    defaultModel: "google/gemini-2.5-flash"
  });

  const [activeTab, setActiveTab] = useState<"sandbox" | "compare-system" | "compare-model">("sandbox");
  const [isVariablesDrawerOpen, setIsVariablesDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("prompt-lab-theme");
    return (saved === "light" ? "light" : "dark");
  });

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      document.body.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.body.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("prompt-lab-theme", next);
      return next;
    });
  };

  // Load initial settings and tasks
  useEffect(() => {
    async function loadInitial() {
      try {
        const loadedSettings = await db.getSettings();
        setSettings(loadedSettings);

        let loadedTasks = await db.getAllTasks();
        
        // Auto-seed default task on very first launch to provide instant value
        if (loadedTasks.length === 0) {
          await seedDefaultData();
          loadedTasks = await db.getAllTasks();
        }

        setTasks(loadedTasks);

        if (loadedTasks.length > 0) {
          setActiveTaskId(loadedTasks[0].id);
        }
      } catch (err) {
        console.error("Failed to load initial db data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadInitial();
  }, []);

  // Sync details when active task changes
  useEffect(() => {
    if (!activeTaskId) {
      setSystemPrompts([]);
      setInputPrompts([]);
      setModelConfigs([]);
      setResults([]);
      return;
    }

    async function loadTaskSpecifics() {
      try {
        const sys = await db.getSystemPromptsForTask(activeTaskId!);
        const inp = await db.getInputPromptsForTask(activeTaskId!);
        const cfgs = await db.getModelConfigsForTask(activeTaskId!);
        
        // Fetch all results for task (we'll filter in component, or let them view all)
        const allCachedResults: LLMResult[] = [];
        // We'll gather results by traversing permutations or standard database query
        // Let's implement querying the results store index for taskId
        const dbInstance = await (db as any).init();
        const transaction = dbInstance.transaction("resultsCache", "readonly");
        const store = transaction.objectStore("resultsCache");
        const index = store.index("taskId");
        
        const req = index.getAll(IDBKeyRange.only(activeTaskId!));
        req.onsuccess = () => {
          setResults(req.result || []);
        };

        setSystemPrompts(sys);
        setInputPrompts(inp);
        setModelConfigs(cfgs);
      } catch (err) {
        console.error("Error loading task specific elements:", err);
      }
    }
    loadTaskSpecifics();
  }, [activeTaskId]);

  // Seeding helper to make the playground engaging right out of the box
  const seedDefaultData = async () => {
    const taskId = "default_task_" + Math.random().toString(36).substr(2, 9);
    
    const defaultTask: Task = {
      id: taskId,
      name: "Japanese Technical Localizer",
      jobDescription: "translation",
      createdAt: Date.now()
    };

    const sys1: SystemPrompt = {
      id: "sys_seed_1",
      taskId,
      name: "Literal Translator",
      content: "You are a precise technical translator. Translate the markdown document to Japanese literally. Maintain all code blocks and formatting.",
      createdAt: Date.now()
    };

    const sys2: SystemPrompt = {
      id: "sys_seed_2",
      taskId,
      name: "Polished Localizer (Keigo)",
      content: "You are a senior tech writer and localizer. Translate the markdown document to natural, fluent business Japanese (Keigo), adjusting styling to fit native tech communities while preserving formatting.",
      createdAt: Date.now() + 1
    };

    const input1: InputPrompt = {
      id: "inp_seed_1",
      taskId,
      name: "Introduction Doc",
      content: "# Introduction\nWe are building amazing AI applications that are local-first, highly secure, and extremely responsive. The software uses IndexedDB to maintain data privacy and prevent local cache clearance issues.",
      createdAt: Date.now()
    };

    const config1: ModelConfig = {
      id: "cfg_seed_1",
      taskId,
      name: "Gemini Fast",
      modelName: "google/gemini-2.5-flash",
      temperature: 0.3,
      maxTokens: 2048,
      topP: 1.0,
      createdAt: Date.now()
    };

    const config2: ModelConfig = {
      id: "cfg_seed_2",
      taskId,
      name: "Llama Balanced",
      modelName: "meta-llama/llama-3.3-70b-instruct",
      temperature: 0.7,
      maxTokens: 2048,
      topP: 0.9,
      createdAt: Date.now() + 1
    };

    await db.saveTask(defaultTask);
    await db.saveSystemPrompt(sys1);
    await db.saveSystemPrompt(sys2);
    await db.saveInputPrompt(input1);
    await db.saveModelConfig(config1);
    await db.saveModelConfig(config2);
  };

  const handleCreateTask = async (name: string, jobDescription: string) => {
    const newTaskId = "task_" + Math.random().toString(36).substr(2, 9);
    const newTask: Task = {
      id: newTaskId,
      name,
      jobDescription,
      createdAt: Date.now()
    };

    await db.saveTask(newTask);

    // Provide baseline templates so they don't start totally blank
    const baselineSys: SystemPrompt = {
      id: "sys_" + Math.random().toString(36).substr(2, 9),
      taskId: newTaskId,
      name: "Default System V1",
      content: "You are a helpful assistant.",
      createdAt: Date.now()
    };

    const baselineInp: InputPrompt = {
      id: "inp_" + Math.random().toString(36).substr(2, 9),
      taskId: newTaskId,
      name: "Default User Input",
      content: "Hello, model!",
      createdAt: Date.now()
    };

    const baselineCfg: ModelConfig = {
      id: "cfg_" + Math.random().toString(36).substr(2, 9),
      taskId: newTaskId,
      name: "Fast Flash Preset",
      modelName: "google/gemini-2.5-flash",
      temperature: 0.7,
      maxTokens: 1024,
      topP: 1.0,
      createdAt: Date.now()
    };

    await db.saveSystemPrompt(baselineSys);
    await db.saveInputPrompt(baselineInp);
    await db.saveModelConfig(baselineCfg);

    const updatedTasks = await db.getAllTasks();
    setTasks(updatedTasks);
    setActiveTaskId(newTaskId);
    setActiveTab("sandbox"); // Take them to evaluation sandbox
    setIsVariablesDrawerOpen(true); // Open variables drawer automatically so they can tune them immediately
  };

  const handleDeleteTask = async (id: string) => {
    await db.deleteTask(id);
    const updatedTasks = await db.getAllTasks();
    setTasks(updatedTasks);
    
    if (updatedTasks.length > 0) {
      setActiveTaskId(updatedTasks[0].id);
    } else {
      setActiveTaskId(null);
    }
  };

  const handleSaveSettings = async (newSettings: AppSettings) => {
    await db.saveSettings(newSettings);
    setSettings(newSettings);
  };

  // --- COMPONENT INTEGRATIONS ---
  const handleSaveSystem = async (prompt: SystemPrompt) => {
    await db.saveSystemPrompt(prompt);
    const sys = await db.getSystemPromptsForTask(activeTaskId!);
    setSystemPrompts(sys);
  };

  const handleDeleteSystem = async (id: string) => {
    await db.deleteSystemPrompt(id);
    const sys = await db.getSystemPromptsForTask(activeTaskId!);
    setSystemPrompts(sys);
  };

  const handleSaveInput = async (prompt: InputPrompt) => {
    await db.saveInputPrompt(prompt);
    const inp = await db.getInputPromptsForTask(activeTaskId!);
    setInputPrompts(inp);
  };

  const handleDeleteInput = async (id: string) => {
    await db.deleteInputPrompt(id);
    const inp = await db.getInputPromptsForTask(activeTaskId!);
    setInputPrompts(inp);
  };

  const handleSaveModel = async (config: ModelConfig) => {
    await db.saveModelConfig(config);
    const cfgs = await db.getModelConfigsForTask(activeTaskId!);
    setModelConfigs(cfgs);
  };

  const handleDeleteModel = async (id: string) => {
    await db.deleteModelConfig(id);
    const cfgs = await db.getModelConfigsForTask(activeTaskId!);
    setModelConfigs(cfgs);
  };

  const handleSaveResult = async (result: LLMResult) => {
    await db.saveResult(result);
    // Reload active results
    const dbInstance = await (db as any).init();
    const transaction = dbInstance.transaction("resultsCache", "readonly");
    const req = transaction.objectStore("resultsCache").index("taskId").getAll(IDBKeyRange.only(activeTaskId!));
    req.onsuccess = () => {
      setResults(req.result || []);
    };
  };

  // --- IMPORT / EXPORT DATA PIPELINES ---
  const handleExportData = async () => {
    try {
      const dataString = await db.exportAll();
      const blob = new Blob([dataString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `prompt_lab_dump_${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert("Failed to export db storage backup.");
    }
  };

  const handleImportData = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const jsonContent = e.target?.result as string;
        await db.importAll(jsonContent);
        
        // Reload page states
        const loadedSettings = await db.getSettings();
        setSettings(loadedSettings);
        const loadedTasks = await db.getAllTasks();
        setTasks(loadedTasks);
        if (loadedTasks.length > 0) {
          setActiveTaskId(loadedTasks[0].id);
        }
        alert("Database restored successfully!");
      } catch (err: any) {
        alert("Error importing database: " + err.message);
      }
    };
    reader.readAsText(file);
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 space-y-3">
        <Loader2 className="w-8 h-8 text-indigo-600 dark:text-indigo-400 animate-spin" />
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 font-display">Initializing Local Laboratory Storage...</span>
      </div>
    );
  }

  const activeTask = tasks.find(t => t.id === activeTaskId);

  return (
    <div id="prompt-playground-app" className="h-screen w-screen flex overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      
      {/* Sidebar Navigation */}
      <div 
        className={`transition-all duration-300 ease-in-out shrink-0 overflow-hidden ${
          isSidebarOpen ? "w-72 border-r border-slate-200 dark:border-slate-800" : "w-0 border-r-0"
        }`}
      >
        <TaskSidebar
          tasks={tasks}
          activeTaskId={activeTaskId}
          onSelectTask={(id) => { setActiveTaskId(id); }}
          onCreateTask={handleCreateTask}
          onDeleteTask={handleDeleteTask}
          settings={settings}
          onSaveSettings={handleSaveSettings}
          onExportData={handleExportData}
          onImportData={handleImportData}
          theme={theme}
          onToggleTheme={toggleTheme}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen(false)}
        />
      </div>

      {/* Main Panel Area */}
      <div className="flex-1 flex flex-col min-w-0 relative overflow-hidden bg-slate-50 dark:bg-slate-950">
        {activeTask ? (
          <>
            {/* Task Info & Navigation Tabs bar */}
            <div className="px-4 pt-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 transition-colors">
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center gap-3">
                  {!isSidebarOpen && (
                    <button
                      id="sidebar-expand-btn"
                      onClick={() => setIsSidebarOpen(true)}
                      className="p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                      title="Expand Sidebar"
                    >
                      <Menu className="w-4 h-4" />
                    </button>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="font-display font-bold text-slate-900 dark:text-slate-100 text-base tracking-tight">
                        {activeTask.name}
                      </h1>
                      <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono font-bold px-1.5 py-0.5 rounded uppercase transition-colors">
                        Job: {activeTask.jobDescription}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right side Toggle Button for Variables drawer */}
                <button
                  onClick={() => setIsVariablesDrawerOpen(prev => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer shadow-xs ${
                    isVariablesDrawerOpen
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400"
                      : "bg-white dark:bg-slate-900 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-200 dark:hover:border-emerald-800"
                  }`}
                  title="Manage System prompts, User inputs, and Model presets"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Variables</span>
                  {isVariablesDrawerOpen && (
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-400"></span>
                    </span>
                  )}
                </button>
              </div>

              {/* View Controller Navigation Tabs */}
              <div className="flex gap-1">
                <button
                  id="tab-btn-sandbox"
                  onClick={() => setActiveTab("sandbox")}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                    activeTab === "sandbox"
                      ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Evaluation Sandbox
                </button>
                <button
                  id="tab-btn-compare-system"
                  onClick={() => setActiveTab("compare-system")}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                    activeTab === "compare-system"
                      ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  <Terminal className="w-4 h-4" />
                  System Prompt Comparator
                </button>
                <button
                  id="tab-btn-compare-model"
                  onClick={() => setActiveTab("compare-model")}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                    activeTab === "compare-model"
                      ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  <Cpu className="w-4 h-4" />
                  Model Profile Comparator
                </button>
              </div>
            </div>

            {/* Submodule Canvas */}
            <div className="flex-1 overflow-hidden min-h-0 relative bg-slate-50 dark:bg-slate-950">
              {activeTab === "sandbox" && (
                <MatrixRunner
                  taskId={activeTaskId!}
                  systemPrompts={systemPrompts}
                  inputPrompts={inputPrompts}
                  modelConfigs={modelConfigs}
                  apiKey={settings.openRouterApiKey}
                  results={results}
                  onSaveResult={handleSaveResult}
                  onSaveSystemPrompt={handleSaveSystem}
                  onSaveInputPrompt={handleSaveInput}
                  onSaveModelConfig={handleSaveModel}
                />
              )}

              {activeTab === "compare-system" && (
                <SystemPromptComparator
                  taskId={activeTaskId!}
                  systemPrompts={systemPrompts}
                  inputPrompts={inputPrompts}
                  modelConfigs={modelConfigs}
                  apiKey={settings.openRouterApiKey}
                  results={results}
                  onSaveResult={handleSaveResult}
                  onSaveSystemPrompt={handleSaveSystem}
                  onSaveInputPrompt={handleSaveInput}
                  onSaveModelConfig={handleSaveModel}
                />
              )}

              {activeTab === "compare-model" && (
                <ModelConfigComparator
                  taskId={activeTaskId!}
                  systemPrompts={systemPrompts}
                  inputPrompts={inputPrompts}
                  modelConfigs={modelConfigs}
                  apiKey={settings.openRouterApiKey}
                  results={results}
                  onSaveResult={handleSaveResult}
                  onSaveSystemPrompt={handleSaveSystem}
                  onSaveInputPrompt={handleSaveInput}
                  onSaveModelConfig={handleSaveModel}
                />
              )}
            </div>

            {/* Right Side Slide-out Drawer with Backdrop */}
            <AnimatePresence>
              {isVariablesDrawerOpen && (
                <>
                  {/* Backdrop */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.3 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.1 }}
                    onClick={() => setIsVariablesDrawerOpen(false)}
                    className="absolute inset-0 bg-slate-900 dark:bg-slate-950 z-40 cursor-pointer"
                  />

                  {/* Drawer Content Card */}
                  <motion.div
                    initial={{ x: "100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "100%" }}
                    transition={{ type: "tween", duration: 0.12, ease: "easeOut" }}
                    className="absolute inset-y-0 right-0 w-[420px] max-w-full bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col border-l border-slate-200 dark:border-slate-800 transition-colors"
                  >
                    {/* Drawer Header */}
                    <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shrink-0 transition-colors">
                      <div className="flex items-center gap-2">
                        <div className="p-1 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-lg">
                          <Settings2 className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-display font-bold text-slate-800 dark:text-slate-200 text-xs block">Manage Variables</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setIsVariablesDrawerOpen(false)}
                        className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Drawer Body - ConfigManager */}
                    <div className="flex-1 overflow-y-auto min-h-0 bg-white dark:bg-slate-900 transition-colors">
                      <ConfigManager
                        taskId={activeTaskId!}
                        systemPrompts={systemPrompts}
                        inputPrompts={inputPrompts}
                        modelConfigs={modelConfigs}
                        onSaveSystemPrompt={handleSaveSystem}
                        onDeleteSystemPrompt={handleDeleteSystem}
                        onSaveInputPrompt={handleSaveInput}
                        onDeleteInputPrompt={handleDeleteInput}
                        onSaveModelConfig={handleSaveModel}
                        onDeleteModelConfig={handleDeleteModel}
                      />
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </>
        ) : (
          /* Empty Lab State */
          <div className="h-full w-full flex flex-col relative items-center justify-center text-center max-w-sm mx-auto space-y-4 px-4 bg-slate-50 dark:bg-slate-950 transition-colors">
            {!isSidebarOpen && (
              <button
                id="sidebar-expand-empty-btn"
                onClick={() => setIsSidebarOpen(true)}
                className="absolute top-4 left-4 p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                title="Expand Sidebar"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm text-slate-400 dark:text-slate-500 transition-colors">
              <Layers className="w-10 h-10 text-indigo-500 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 text-base">Prompt Laboratory is Ready</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Create your first Evaluation Task in the left panel or click "Import" to restore a previous experiment session state.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
