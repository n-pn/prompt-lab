import { Task, SystemPrompt, InputPrompt, ModelConfig, LLMResult, AppSettings, SandboxSession, ComparisonSession } from "./types";

const DB_NAME = "PromptPlaygroundDB";
const DB_VERSION = 2;

export class PromptDB {
  private db: IDBDatabase | null = null;

  private init(): Promise<IDBDatabase> {
    if (this.db) return Promise.resolve(this.db);

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error("IndexedDB open error:", request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        const db = request.result;
        
        // Tasks Store
        if (!db.objectStoreNames.contains("tasks")) {
          db.createObjectStore("tasks", { keyPath: "id" });
        }

        // System Prompts Store
        if (!db.objectStoreNames.contains("systemPrompts")) {
          const systemStore = db.createObjectStore("systemPrompts", { keyPath: "id" });
          systemStore.createIndex("taskId", "taskId", { unique: false });
        }

        // Input Prompts Store
        if (!db.objectStoreNames.contains("inputPrompts")) {
          const inputStore = db.createObjectStore("inputPrompts", { keyPath: "id" });
          inputStore.createIndex("taskId", "taskId", { unique: false });
        }

        // Model Configs Store
        if (!db.objectStoreNames.contains("modelConfigs")) {
          const configStore = db.createObjectStore("modelConfigs", { keyPath: "id" });
          configStore.createIndex("taskId", "taskId", { unique: false });
        }

        // LLM Results Cache Store
        if (!db.objectStoreNames.contains("resultsCache")) {
          const resultsStore = db.createObjectStore("resultsCache", { keyPath: "id" });
          resultsStore.createIndex("taskId", "taskId", { unique: false });
          resultsStore.createIndex("systemPromptId", "systemPromptId", { unique: false });
          resultsStore.createIndex("inputPromptId", "inputPromptId", { unique: false });
          resultsStore.createIndex("modelConfigId", "modelConfigId", { unique: false });
        }

        // Settings Store
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "key" });
        }

        // Sandbox Sessions Store
        if (!db.objectStoreNames.contains("sandboxSessions")) {
          const sandboxStore = db.createObjectStore("sandboxSessions", { keyPath: "id" });
          sandboxStore.createIndex("taskId", "taskId", { unique: false });
        }

        // Comparison Sessions Store
        if (!db.objectStoreNames.contains("comparisonSessions")) {
          const comparisonStore = db.createObjectStore("comparisonSessions", { keyPath: "id" });
          comparisonStore.createIndex("taskId", "taskId", { unique: false });
        }
      };
    });
  }

  // --- GENERIC WORKERS ---
  private async getStore(storeName: string, mode: IDBTransactionMode = "readonly"): Promise<IDBObjectStore> {
    const db = await this.init();
    const transaction = db.transaction(storeName, mode);
    return transaction.objectStore(storeName);
  }

  // --- SETTINGS ---
  async getSettings(): Promise<AppSettings> {
    try {
      const store = await this.getStore("settings");
      return new Promise((resolve) => {
        const req = store.get("appSettings");
        req.onsuccess = () => {
          if (req.result) {
            resolve(req.result.value);
          } else {
            resolve({ openRouterApiKey: "", defaultModel: "google/gemini-2.5-flash" });
          }
        };
        req.onerror = () => {
          resolve({ openRouterApiKey: "", defaultModel: "google/gemini-2.5-flash" });
        };
      });
    } catch (e) {
      return { openRouterApiKey: "", defaultModel: "google/gemini-2.5-flash" };
    }
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    const store = await this.getStore("settings", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put({ key: "appSettings", value: settings });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- TASKS ---
  async getAllTasks(): Promise<Task[]> {
    const store = await this.getStore("tasks");
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => {
        const list = req.result as Task[];
        resolve(list.sort((a, b) => b.createdAt - a.createdAt));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async saveTask(task: Task): Promise<void> {
    const store = await this.getStore("tasks", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(task);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async deleteTask(taskId: string): Promise<void> {
    // Delete task and cascades in a single transaction if possible
    const db = await this.init();
    const transaction = db.transaction(
      ["tasks", "systemPrompts", "inputPrompts", "modelConfigs", "resultsCache", "sandboxSessions", "comparisonSessions"],
      "readwrite"
    );

    return new Promise((resolve, reject) => {
      transaction.objectStore("tasks").delete(taskId);

      // We'll clean up cascades in separate async steps or by iterating
      // Let's implement individual cleanups for robust cascade
      const cleanStore = (storeName: string, indexName: string) => {
        const store = transaction.objectStore(storeName);
        const index = store.index(indexName);
        const request = index.openCursor(IDBKeyRange.only(taskId));
        request.onsuccess = (event: any) => {
          const cursor = event.target.result;
          if (cursor) {
            cursor.delete();
            cursor.continue();
          }
        };
      };

      cleanStore("systemPrompts", "taskId");
      cleanStore("inputPrompts", "taskId");
      cleanStore("modelConfigs", "taskId");
      cleanStore("resultsCache", "taskId");
      cleanStore("sandboxSessions", "taskId");
      cleanStore("comparisonSessions", "taskId");

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  // --- SYSTEM PROMPTS ---
  async getSystemPromptsForTask(taskId: string): Promise<SystemPrompt[]> {
    const store = await this.getStore("systemPrompts");
    const index = store.index("taskId");
    return new Promise((resolve, reject) => {
      const req = index.getAll(IDBKeyRange.only(taskId));
      req.onsuccess = () => {
        const list = req.result as SystemPrompt[];
        resolve(list.sort((a, b) => a.createdAt - b.createdAt));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async saveSystemPrompt(prompt: SystemPrompt): Promise<void> {
    const store = await this.getStore("systemPrompts", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(prompt);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async deleteSystemPrompt(id: string): Promise<void> {
    const store = await this.getStore("systemPrompts", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- INPUT PROMPTS ---
  async getInputPromptsForTask(taskId: string): Promise<InputPrompt[]> {
    const store = await this.getStore("inputPrompts");
    const index = store.index("taskId");
    return new Promise((resolve, reject) => {
      const req = index.getAll(IDBKeyRange.only(taskId));
      req.onsuccess = () => {
        const list = req.result as InputPrompt[];
        resolve(list.sort((a, b) => a.createdAt - b.createdAt));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async saveInputPrompt(prompt: InputPrompt): Promise<void> {
    const store = await this.getStore("inputPrompts", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(prompt);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async deleteInputPrompt(id: string): Promise<void> {
    const store = await this.getStore("inputPrompts", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- MODEL CONFIGS ---
  async getModelConfigsForTask(taskId: string): Promise<ModelConfig[]> {
    const store = await this.getStore("modelConfigs");
    const index = store.index("taskId");
    return new Promise((resolve, reject) => {
      const req = index.getAll(IDBKeyRange.only(taskId));
      req.onsuccess = () => {
        const list = req.result as ModelConfig[];
        resolve(list.sort((a, b) => a.createdAt - b.createdAt));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async saveModelConfig(config: ModelConfig): Promise<void> {
    const store = await this.getStore("modelConfigs", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(config);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async deleteModelConfig(id: string): Promise<void> {
    const store = await this.getStore("modelConfigs", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- LLM RESULTS CACHE ---
  async getResult(id: string): Promise<LLMResult | null> {
    const store = await this.getStore("resultsCache");
    return new Promise((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async saveResult(result: LLMResult): Promise<void> {
    const store = await this.getStore("resultsCache", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(result);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async clearResultsForTask(taskId: string): Promise<void> {
    const db = await this.init();
    const transaction = db.transaction("resultsCache", "readwrite");
    const store = transaction.objectStore("resultsCache");
    const index = store.index("taskId");

    return new Promise((resolve, reject) => {
      const request = index.openCursor(IDBKeyRange.only(taskId));
      request.onsuccess = (event: any) => {
        const cursor = event.target.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async deleteResult(id: string): Promise<void> {
    const store = await this.getStore("resultsCache", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- SANDBOX SESSIONS ---
  async getSandboxSessionsForTask(taskId: string): Promise<SandboxSession[]> {
    const store = await this.getStore("sandboxSessions");
    const index = store.index("taskId");
    return new Promise((resolve, reject) => {
      const req = index.getAll(IDBKeyRange.only(taskId));
      req.onsuccess = () => {
        const list = req.result as SandboxSession[];
        resolve(list.sort((a, b) => a.createdAt - b.createdAt));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async saveSandboxSession(session: SandboxSession): Promise<void> {
    const store = await this.getStore("sandboxSessions", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(session);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async deleteSandboxSession(id: string): Promise<void> {
    const store = await this.getStore("sandboxSessions", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- COMPARISON SESSIONS ---
  async getComparisonSessionsForTask(taskId: string): Promise<ComparisonSession[]> {
    const store = await this.getStore("comparisonSessions");
    const index = store.index("taskId");
    return new Promise((resolve, reject) => {
      const req = index.getAll(IDBKeyRange.only(taskId));
      req.onsuccess = () => {
        const list = req.result as ComparisonSession[];
        resolve(list.sort((a, b) => a.createdAt - b.createdAt));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async saveComparisonSession(session: ComparisonSession): Promise<void> {
    const store = await this.getStore("comparisonSessions", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(session);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async deleteComparisonSession(id: string): Promise<void> {
    const store = await this.getStore("comparisonSessions", "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // --- EXPORT / IMPORT ALL DATA ---
  async exportAll(): Promise<string> {
    const db = await this.init();
    const storeNames = ["tasks", "systemPrompts", "inputPrompts", "modelConfigs", "resultsCache", "settings", "sandboxSessions", "comparisonSessions"];
    const exportObject: any = { version: DB_VERSION };

    const transaction = db.transaction(storeNames, "readonly");

    const promises = storeNames.map((name) => {
      return new Promise<void>((resolve, reject) => {
        const store = transaction.objectStore(name);
        const req = store.getAll();
        req.onsuccess = () => {
          exportObject[name] = req.result;
          resolve();
        };
        req.onerror = () => reject(req.error);
      });
    });

    await Promise.all(promises);
    return JSON.stringify(exportObject, null, 2);
  }

  async importAll(jsonString: string): Promise<void> {
    const data = JSON.parse(jsonString);
    if (!data || typeof data !== "object") {
      throw new Error("Invalid export file format.");
    }

    const db = await this.init();
    const storeNames = ["tasks", "systemPrompts", "inputPrompts", "modelConfigs", "resultsCache", "settings", "sandboxSessions", "comparisonSessions"];
    const transaction = db.transaction(storeNames, "readwrite");

    // Clear and restore each store
    for (const name of storeNames) {
      if (data[name] && Array.isArray(data[name])) {
        const store = transaction.objectStore(name);
        store.clear();
        for (const item of data[name]) {
          store.put(item);
        }
      } else if (name === "settings" && data[name]) {
        // settings might be array or key-value depending on storage representation
        const store = transaction.objectStore(name);
        store.clear();
        if (Array.isArray(data[name])) {
          for (const item of data[name]) {
            store.put(item);
          }
        }
      }
    }

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }
}

export const db = new PromptDB();
