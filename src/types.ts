export interface Task {
  id: string;
  name: string;
  jobDescription: string;
  createdAt: number;
}

export interface SystemPrompt {
  id: string;
  taskId: string;
  name: string;
  content: string;
  createdAt: number;
  isUpvoted?: boolean;
  isDownvoted?: boolean;
  isStarred?: boolean;
}

export interface InputPrompt {
  id: string;
  taskId: string;
  name: string;
  content: string;
  createdAt: number;
  isUpvoted?: boolean;
  isDownvoted?: boolean;
  isStarred?: boolean;
}

export interface ModelConfig {
  id: string;
  taskId: string;
  name: string;
  modelName: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  reasoningEffort?: string; // Optional reasoning effort ("none", "minimal", "low", "medium", "high")
  jsonSchema?: string; // Optional JSON schema for response_format
  provider?: string; // Optional provider restriction (comma separated list of names, maps to provider.only)
  createdAt: number;
  isUpvoted?: boolean;
  isDownvoted?: boolean;
  isStarred?: boolean;
}

export interface LLMMetrics {
  tokenSpeed?: number; // tokens/second
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  cost?: number;
  latency?: number; // milliseconds
}

export interface LLMResult {
  id: string; // Composite key: `${systemPromptId}_${inputPromptId}_${modelConfigId}`
  taskId: string;
  systemPromptId: string;
  inputPromptId: string;
  modelConfigId: string;
  systemPromptContent: string;
  inputPromptContent: string;
  modelConfigJson: string; // JSON string of ModelConfig
  output: string;
  metrics?: LLMMetrics;
  createdAt: number;
}

export interface AppSettings {
  openRouterApiKey: string;
  defaultModel: string;
}

export interface SandboxSession {
  id: string;
  taskId: string;
  name: string; // e.g. "Evaluation #1"
  systemPromptId: string;
  inputPromptId: string;
  modelConfigId: string;
  createdAt: number;
}

export interface ComparisonSession {
  id: string;
  taskId: string;
  name: string; // e.g. "Comparison #1"
  systemPromptAId: string;
  systemPromptBId: string;
  modelConfigAId: string;
  modelConfigBId: string;
  inputPromptId: string; // Shared input prompt
  compareMode?: "system" | "model";
  createdAt: number;
}

export interface ExportData {
  version: number;
  tasks: Task[];
  systemPrompts: SystemPrompt[];
  inputPrompts: InputPrompt[];
  modelConfigs: ModelConfig[];
  resultsCache: LLMResult[];
  settings: AppSettings;
  sandboxSessions?: SandboxSession[];
  comparisonSessions?: ComparisonSession[];
}

// Popular models to choose from by default in OpenRouter
export const PRESET_MODELS = [
  { id: "google/gemini-2.5-flash-lite-preview-09-2025", name: "Gemini 2.5 Flash Lite Preview", provider: "Google" },
  { id: "google/gemini-3.1-flash-lite", name: "Gemini 3.1 Flash Lite", provider: "Google" },
  { id: "google/gemini-2.5-flash", name: "Gemini 2.5 Flash", provider: "Google" },
  { id: "google/gemini-3-flash-preview", name: "Gemini 3 Flash Preview", provider: "Google" },
  { id: "google/gemini-3.5-flash", name: "Gemini 3.5 Flash", provider: "Google" },
  { id: "google/gemini-2.5-pro", name: "Gemini 2.5 Pro", provider: "Google" },
  { id: "google/gemini-3.1-pro-preview", name: "Gemini 3.1 Pro Preview", provider: "Google" },
  { id: "mimo-v2.5", name: "Mimo v2.5", provider: "Mimo" },
  { id: "mimo-v2.5-pro", name: "Mimo v2.5 Pro", provider: "Mimo" },
  { id: "deepseek/deepseek-v4-flash", name: "DeepSeek v4 Flash", provider: "DeepSeek" },
  { id: "deepseek/deepseek-v4-pro", name: "DeepSeek v4 Pro", provider: "DeepSeek" },
  { id: "qwen/qwen3.5-flash-02-23", name: "Qwen 3.5 Flash", provider: "Alibaba" },
  { id: "qwen/qwen3.6-flash", name: "Qwen 3.6 Flash", provider: "Alibaba" },
  { id: "qwen/qwen3.6-plus", name: "Qwen 3.6 Plus", provider: "Alibaba" },
  { id: "qwen/qwen3.7-plus", name: "Qwen 3.7 Plus", provider: "Alibaba" },
  { id: "qwen/qwen3.7-max", name: "Qwen 3.7 Max", provider: "Alibaba" },
  { id: "openai/gpt-oss-120b", name: "GPT OSS 120B", provider: "OpenAI" },
  { id: "openai/gpt-5-nano", name: "GPT-5 Nano", provider: "OpenAI" },
  { id: "openai/gpt-5-mini", name: "GPT-5 Mini", provider: "OpenAI" },
  { id: "openai/gpt-5.4-nano", name: "GPT-5.4 Nano", provider: "OpenAI" },
  { id: "openai/gpt-5.4-mini", name: "GPT-5.4 Mini", provider: "OpenAI" }
];
