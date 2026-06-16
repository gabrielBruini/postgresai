import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatOllama } from '@langchain/ollama';
import type { BaseLanguageModelInput } from '@langchain/core/language_models/base';
import type { AIMessageChunk } from '@langchain/core/messages';

interface LlmInvoker {
  invoke(input: BaseLanguageModelInput): Promise<AIMessageChunk>;
}

@Injectable()
export class AiService {
  // Every invocation carries a timeout so a hung Ollama call fails fast
  // instead of leaving the request pending forever.
  readonly llm: LlmInvoker;

  constructor(config: ConfigService) {
    const timeout = Number(config.get('OLLAMA_TIMEOUT_MS', 120000));

    const model = new ChatOllama({
      baseUrl: config.get('OLLAMA_URL', 'http://localhost:11434'),
      model: config.get('OLLAMA_MODEL', 'llama3.2'),
      format: 'json',
    });

    this.llm = {
      invoke: (input) => model.invoke(input, { timeout }),
    };
  }
}
