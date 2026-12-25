import { ChatOpenAI } from '@langchain/openai';
import { AIMessage, SystemMessage, ToolMessage, createMiddleware, modelFallbackMiddleware } from 'langchain';

/* The coach thinks with Sarvam 105B. Both models are called through Sarvam's Token Factory. It takes the same requests as
   OpenAI's API, so LangChain's OpenAI class can call it.
   https://docs.sarvam.ai/api/token-factory */
const TOKEN_FACTORY_URL = 'https://api.sarvam.ai/v2';
const SARVAM_105B = 'sarvam-105b';
/** Answers only when Sarvam 105B fails, takes too long or runs out of tokens. */
const BACKUP_MODEL = 'glm5.3-flash';

/** One key for everything from Sarvam. Only the server has it. */
export function sarvamKey(): string {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error('SARVAM_API_KEY is not set. Add it to .env.local and restart the server.');
  return key;
}

function tokenFactory(model: string) {
  return new ChatOpenAI({
    model,
    apiKey: sarvamKey(),
    configuration: { baseURL: TOKEN_FACTORY_URL },
    useResponsesApi: false,
    // The model's thinking counts towards this too. Sarvam's Starter tier allows no more, and long sums need it.
    maxTokens: 4096,
    // Short enough that the backup still has time to answer.
    timeout: 20_000,
    maxRetries: 1,
    modelKwargs: { reasoning_effort: 'low' },
  });
}
export const chatModel = () => tokenFactory(SARVAM_105B);
export const backupModel = () => modelFallbackMiddleware(tokenFactory(BACKUP_MODEL));

/** Deep Agents sends the system prompt as a list of blocks and puts names on messages. Sarvam documents plain text and no names.
    A reply that spent all its tokens on thinking comes back empty or cut off. That counts as a failure, so that the backup answers. */
export const sarvamMessages = createMiddleware({
  name: 'SarvamMessages',
  wrapModelCall: async (request, handler) => {
    const reply = await handler({
      ...request,
      systemMessage: new SystemMessage(request.systemMessage.text),
      messages: request.messages.map((m) => {
        if (AIMessage.isInstance(m)) return new AIMessage({ id: m.id, content: m.text, tool_calls: m.tool_calls });
        if (ToolMessage.isInstance(m)) return new ToolMessage({ id: m.id, content: m.text, tool_call_id: m.tool_call_id, status: m.status });
        return m;
      }),
    });
    if (AIMessage.isInstance(reply) && !reply.tool_calls?.length && (!reply.text.trim() || reply.response_metadata.finish_reason === 'length')) {
      throw new Error('The model ran out of tokens before it finished its reply');
    }
    return reply;
  },
});
