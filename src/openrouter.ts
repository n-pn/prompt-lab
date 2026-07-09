import { LLMMetrics } from "./types";

interface ModelPricing {
  inputPerMillion: number;  // USD per 1M tokens
  outputPerMillion: number; // USD per 1M tokens
}

// Pricing dictionary for popular OpenRouter models (approximate rates as of 2026/2027)
const MODEL_PRICING: Record<string, ModelPricing> = {
  "google/gemini-2.5-pro": { inputPerMillion: 1.25, outputPerMillion: 5.0 },
  "google/gemini-2.5-flash": { inputPerMillion: 0.075, outputPerMillion: 0.3 },
  "meta-llama/llama-3.3-70b-instruct": { inputPerMillion: 0.23, outputPerMillion: 0.4 },
  "anthropic/claude-3.5-sonnet": { inputPerMillion: 3.0, outputPerMillion: 15.0 },
  "anthropic/claude-3-haiku": { inputPerMillion: 0.25, outputPerMillion: 1.25 },
  "openai/gpt-4o": { inputPerMillion: 2.5, outputPerMillion: 10.0 },
  "openai/gpt-4o-mini": { inputPerMillion: 0.15, outputPerMillion: 0.6 },
  "deepseek/deepseek-r1": { inputPerMillion: 0.55, outputPerMillion: 2.19 },
  "deepseek/deepseek-chat": { inputPerMillion: 0.14, outputPerMillion: 0.28 },
  "qwen/qwen-2.5-72b-instruct": { inputPerMillion: 0.4, outputPerMillion: 0.4 }
};

export function estimateCost(modelId: string, promptTokens: number, completionTokens: number): number {
  const pricing = MODEL_PRICING[modelId] || { inputPerMillion: 0.5, outputPerMillion: 1.5 }; // fallback average
  const inputCost = (promptTokens / 1_000_000) * pricing.inputPerMillion;
  const outputCost = (completionTokens / 1_000_000) * pricing.outputPerMillion;
  return inputCost + outputCost;
}

export async function fetchLLMResponse(
  apiKey: string,
  modelName: string,
  systemPrompt: string,
  inputPrompt: string,
  temperature: number,
  maxTokens: number,
  topP: number,
  reasoningEffort?: string,
  jsonSchema?: string,
  provider?: string
): Promise<{ output: string; metrics: LLMMetrics }> {
  if (!apiKey || apiKey.trim() === "") {
    throw new Error("API Key is required. Please set your OpenRouter API Key in settings.");
  }

  const startTime = performance.now();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${apiKey}`,
    "HTTP-Referer": window.location.origin,
    "X-Title": "Prompt Laboratory"
  };

  const body: any = {
    model: modelName,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: inputPrompt }
    ],
    temperature: temperature,
    max_tokens: maxTokens,
    top_p: topP
  };

  // Support reasoning_effort configuration for compatible models
  if (reasoningEffort && reasoningEffort !== "none") {
    body.reasoning_effort = reasoningEffort;
  }

  // Support json_schema for response_format
  if (jsonSchema && jsonSchema.trim() !== "") {
    try {
      const parsedSchema = JSON.parse(jsonSchema);
      body.response_format = {
        type: "json_object",
        schema: parsedSchema
      };
    } catch (e: any) {
      console.error("Failed to parse json_schema:", e);
      throw new Error(`Invalid JSON in JSON Schema field: ${e.message}`);
    }
  }

  // Support provider restrictions
  if (provider && provider.trim() !== "") {
    body.provider = {
      ...body.provider,
      only: provider.split(",").map(p => p.trim()).filter(p => p !== "")
    };
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers,
      body: JSON.stringify(body)
    });

    const endTime = performance.now();
    const latency = endTime - startTime;

    if (!response.ok) {
      const errText = await response.text();
      let parsedErr: any;
      try {
        parsedErr = JSON.parse(errText);
      } catch (e) {
        parsedErr = null;
      }
      
      const errMsg = parsedErr?.error?.message || parsedErr?.error || errText || `HTTP error ${response.status}`;
      throw new Error(`OpenRouter Error: ${errMsg}`);
    }

    const data = await response.json();
    
    if (!data.choices || data.choices.length === 0) {
      throw new Error("No choices returned from OpenRouter API.");
    }

    const output = data.choices[0].message?.content || "";
    
    const promptTokens = data.usage?.prompt_tokens || 0;
    const completionTokens = data.usage?.completion_tokens || 0;
    const totalTokens = data.usage?.total_tokens || 0;

    const cost = estimateCost(modelName, promptTokens, completionTokens);
    
    // speed = completion tokens per second
    const latencySec = latency / 1000;
    const tokenSpeed = completionTokens > 0 && latencySec > 0 
      ? parseFloat((completionTokens / latencySec).toFixed(1)) 
      : undefined;

    return {
      output,
      metrics: {
        latency: Math.round(latency),
        promptTokens,
        completionTokens,
        totalTokens,
        cost: parseFloat(cost.toFixed(6)),
        tokenSpeed
      }
    };
  } catch (error: any) {
    console.error("OpenRouter Fetch Exception:", error);
    throw error;
  }
}
