import OpenAI from 'openai';
import type { AIProvider, AIMessage, AIRequestOptions } from './provider';

const DEFAULT_MODEL = 'gpt-4o';
const DEFAULT_TEMPERATURE = 0.7;
const DEFAULT_MAX_TOKENS = 4096;
const REQUEST_TIMEOUT = 60_000; // 60초

export class OpenAIProvider implements AIProvider {
  private client: OpenAI;
  private model: string;

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: REQUEST_TIMEOUT,
    });
    this.model = process.env.AI_MODEL ?? DEFAULT_MODEL;
  }

  async chat(messages: AIMessage[], options?: AIRequestOptions): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: options?.model ?? this.model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      temperature: options?.temperature ?? DEFAULT_TEMPERATURE,
      max_tokens: options?.maxTokens ?? DEFAULT_MAX_TOKENS,
      response_format:
        options?.responseFormat === 'json' ? { type: 'json_object' } : undefined,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('AI 응답이 비어있습니다.');
    }

    return content;
  }

  getModelName(): string {
    return this.model;
  }
}
