import { InternalServerErrorException } from '@nestjs/common';
import type { MessageContent } from '@langchain/core/messages';

/**
 * Safely turns an LLM message's content into parsed JSON.
 *
 * LangChain's `content` can be a plain string or an array of content parts,
 * so we normalize it before parsing. A malformed payload throws a controlled
 * 500 instead of leaking a raw SyntaxError.
 */
export function parseLlmJson(content: MessageContent): unknown {
  const text = extractText(content);
  try {
    return JSON.parse(text);
  } catch {
    throw new InternalServerErrorException('LLM returned invalid JSON output');
  }
}

function extractText(content: MessageContent): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        const text = (part as { text?: unknown }).text;
        return typeof text === 'string' ? text : '';
      })
      .join('');
  }
  return '';
}
