import React, { useState } from "react";
import { 
  Plus, 
  Trash2, 
  Settings, 
  Download, 
  Upload, 
  Database, 
  KeyRound, 
  Eye, 
  EyeOff, 
  FileJson,
  CheckCircle,
  Briefcase,
  Menu,
  Moon,
  Sun
} from "lucide-react";
import { Task, AppSettings } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface TaskSidebarProps {
  tasks: Task[];
  activeTaskId: string | null;
  onSelectTask: (id: string) => void;
  onCreateTask: (name: string, jobDescription: string) => void;
  onDeleteTask: (id: string) => void;
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => void;
  onExportData: () => void;
  onImportData: (file: File) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export default function TaskSidebar({
  tasks,
  activeTaskId,
  onSelectTask,
  onCreateTask,
  onDeleteTask,
  settings,
  onSaveSettings,
  onExportData,
  onImportData,
  theme,
  onToggleTheme,
  isSidebarOpen,
  onToggleSidebar,
}: TaskSidebarProps) {
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showNewTask, setShowNewTask] = useState(false);
  
  const [newTasksName, setNewTaskName] = useState("");
  const [newTaskJob, setNewTaskJob] = useState("translation");
  
  const [apiKey, setApiKey] = useState(settings.openRouterApiKey);
  const [showApiKey, setShowApiKey] = useState(false);
  const [saveStatus, setSaveStatus] = useState(false);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setApiKey(settings.openRouterApiKey);
  }, [settings.openRouterApiKey]);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTasksName.trim()) return;
    onCreateTask(newTasksName.trim(), newTaskJob);
    setNewTaskName("");
    setNewTaskJob("translation");
    setShowNewTask(false);
  };

  const handleSaveSettings = () => {
    onSaveSettings({
      ...settings,
      openRouterApiKey: apiKey
    });
    setSaveStatus(true);
    setTimeout(() => setSaveStatus(false), 2000);
  };

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportData(file);
    }
  };

  const jobPresets = [
    { value: "translation", label: "Translation" },
    { value: "alignment", label: "Fix Alignment / Formatting" },
    { value: "clean_up", label: "Clean Trash Words" },
    { value: "summarization", label: "Summarization" },
    { value: "classification", label: "Classification" },
    { value: "custom", label: "Custom Task" }
  ];

  return (
    <div id="task-sidebar-container" className="w-72 h-full border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between transition-all">
      {/* Header */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600 text-white rounded-lg">
              <Database className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <h1 className="font-display font-semibold text-base text-slate-800 dark:text-slate-200 leading-none">Prompt Lab</h1>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">v1.1.0</span>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            {/* Theme Toggle Button */}
            <button
              id="theme-toggle-btn"
              onClick={onToggleTheme}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            {/* Sidebar Collapse/Hamburger Button */}
            <button
              id="sidebar-toggle-btn"
              onClick={onToggleSidebar}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Collapse Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Create Task / Portability Button Group */}
        <div className="grid grid-cols-3 gap-1.5 shrink-0">
          <button
            id="sidebar-create-task-btn"
            onClick={() => setShowNewTask(true)}
            className="flex flex-col items-center justify-center p-2 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:text-indigo-600 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 rounded-xl transition-all cursor-pointer text-center group"
            title="Add Evaluation Task"
          >
            <Plus className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 mb-1" />
            <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 group-hover:text-indigo-600">Add Task</span>
          </button>
          
          <button
            id="sidebar-export-btn"
            onClick={onExportData}
            className="flex flex-col items-center justify-center p-2 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:text-indigo-600 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 rounded-xl transition-all cursor-pointer text-center group"
            title="Export Database JSON"
          >
            <Download className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 mb-1" />
            <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 group-hover:text-indigo-600">Export</span>
          </button>
          
          <button
            id="sidebar-import-btn"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center p-2 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:text-indigo-600 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 rounded-xl transition-all cursor-pointer text-center group"
            title="Import Database JSON"
          >
            <Upload className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 mb-1" />
            <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 group-hover:text-indigo-600">Import</span>
          </button>
          
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportChange}
            accept=".json"
            className="hidden"
          />
        </div>

        <div className="space-y-2">

          {/* New Task Overlay Modal */}
          <AnimatePresence>
            {showNewTask && (
              <div 
                onClick={() => setShowNewTask(false)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 cursor-pointer"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ duration: 0.12 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden cursor-default"
                >
                  <form onSubmit={handleCreateTask}>
                    <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Add Evaluation Task</h3>
                      <button
                        type="button"
                        onClick={() => setShowNewTask(false)}
                        className="text-slate-400 hover:text-slate-600 text-xs font-semibold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="p-5 space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Task Name</label>
                        <input
                          type="text"
                          required
                          value={newTasksName}
                          onChange={(e) => setNewTaskName(e.target.value)}
                          placeholder="e.g. Translate to Japanese"
                          className="w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Job Type</label>
                        <select
                          value={newTaskJob}
                          onChange={(e) => setNewTaskJob(e.target.value)}
                          className="w-full p-2 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                        >
                          {jobPresets.map((preset) => (
                            <option key={preset.value} value={preset.value}>
                              {preset.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setShowNewTask(false)}
                        className="px-3 py-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-xs font-medium rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-xs font-semibold shadow-sm shadow-indigo-100/20 cursor-pointer"
                      >
                        Create Task
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Tasks List */}
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 dark:text-slate-500">Tasks ({tasks.length})</div>
          {tasks.length === 0 ? (
            <div className="text-xs text-slate-400 dark:text-slate-500 text-center py-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/30 dark:bg-slate-800/10">
              No evaluation tasks created.
            </div>
          ) : (
            <div className="space-y-1">
              {tasks.map((task) => {
                const isActive = task.id === activeTaskId;
                return (
                  <div
                    key={task.id}
                    id={`task-item-${task.id}`}
                    onClick={() => onSelectTask(task.id)}
                    className={`group relative flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                      isActive
                        ? "bg-indigo-600 dark:bg-indigo-700 text-white shadow-sm shadow-indigo-100/10"
                        : "bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/50 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center gap-1.5">
                        <Briefcase className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-indigo-200' : 'text-indigo-500 dark:text-indigo-400'}`} />
                        <h4 className="font-semibold text-xs truncate leading-tight">{task.name}</h4>
                      </div>
                      <span className={`text-[10px] font-mono shrink-0 block mt-0.5 ${isActive ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-300'}`}>
                        Job: {task.jobDescription.toUpperCase()}
                      </span>
                    </div>

                    <button
                      id={`delete-task-btn-${task.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Are you sure you want to delete this task? All nested prompts, config settings, and evaluation runs will be permanently lost.`)) {
                          onDeleteTask(task.id);
                        }
                      }}
                      className={`p-1 rounded-lg shrink-0 transition-all opacity-0 group-hover:opacity-100 ${
                        isActive
                          ? "hover:bg-indigo-700 dark:hover:bg-indigo-800 text-indigo-200 dark:text-indigo-300 hover:text-white"
                          : "hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-400 dark:text-slate-500 hover:text-rose-600"
                      }`}
                      title="Delete task and all descendants"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500 font-mono">
            <span>API Status:</span>
            {settings.openRouterApiKey ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">● OK</span>
            ) : (
              <span className="text-rose-500 dark:text-rose-400 font-semibold">● NO KEY</span>
            )}
          </div>
          <button
            id="btn-open-api-key-modal"
            onClick={() => setShowApiKeyModal(true)}
            className={`px-2 py-1 text-[10px] border font-semibold rounded-md transition-all flex items-center gap-1 cursor-pointer ${
              settings.openRouterApiKey
                ? "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                : "bg-red-600 hover:bg-red-700 text-white border-red-600 dark:bg-red-600 dark:hover:bg-red-700 dark:border-red-600 shadow-sm"
            }`}
          >
            <KeyRound className="w-3 h-3" />
            {settings.openRouterApiKey ? "Change Key" : "Add Key"}
          </button>
        </div>
      </div>

      {/* API Key Modal */}
      <AnimatePresence>
        {showApiKeyModal && (
          <div 
            onClick={() => setShowApiKeyModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 cursor-pointer"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden cursor-default"
            >
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-indigo-500" />
                  Configure OpenRouter API Key
                </h3>
                <button
                  type="button"
                  onClick={() => setShowApiKeyModal(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Enter your OpenRouter API key to run model evaluations. Your key is only stored locally in your browser's IndexedDB.
                </p>
                
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">API Key</label>
                  <div className="relative">
                    <input
                      id="modal-api-key-input"
                      type={showApiKey ? "text" : "password"}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-or-..."
                      className="w-full pl-3 pr-10 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowApiKeyModal(false)}
                  className="px-3 py-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 text-xs font-medium rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    handleSaveSettings();
                    setShowApiKeyModal(false);
                  }}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  Save Key
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
