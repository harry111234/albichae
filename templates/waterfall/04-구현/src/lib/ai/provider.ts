/** AI 메시지 */
export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** AI 요청 옵션 */
export interface AIRequestOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'json' | 'text';
}

/** AI 프로바이더 인터페이스 (Strategy Pattern) */
export interface AIProvider {
  chat(messages: AIMessage[], options?: AIRequestOptions): Promise<string>;
  getModelName(): string;
}

/** AI 프로바이더 팩토리 */
export function createAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER ?? 'openai';

  switch (provider) {
    case 'openai':
      // Dynamic import to avoid loading unused providers
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { OpenAIProvider } = require('./openai.provider');
      return new OpenAIProvider();
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
