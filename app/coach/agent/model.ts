import { ChatOpenAI } from '@langchain/openai';
import { AIMessage, SystemMessage, ToolMessage, createMiddleware, modelFallbackMiddleware } from 'langchain';

/* The coach thinks with Sarvam 105B. Both models are called through Sarvam's Token Factory. It takes the same requests as
   OpenAI's API, so LangChain's OpenAI class can call it.
   https://docs.sarvam.ai/api/token-factory */
const TOKEN_FACTORY_URL = 'https://api.sarvam.ai/v2';
const SARVAM_105B = 'sarvam-105b';
/** Answers only when Sarvam 105B fails, takes too long or does not finish its reply. */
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
    // The model's thinking counts towards this too. Sarvam's Starter tier allows up to 4096.
    maxTokens: 2048,
    // Short enough that the backup still has time to answer.
    timeout: 20_000,
    maxRetries: 1,
    modelKwargs: { reasoning_effort: 'low' },
  });
}
export const chatModel = () => tokenFactory(SARVAM_105B);
export const backupModel = () => modelFallbackMiddleware(tokenFactory(BACKUP_MODEL));

/** A model can use up its tokens while it is still thinking, which leaves no answer or half of one. The error makes the backup answer. */
export const wholeReplies = createMiddleware({
  name: 'WholeReplies',
  wrapModelCall: async (request, handler) => {
    const reply = await handler(request);
    if (!AIMessage.isInstance(reply)) return reply;
    const { model_name: model, finish_reason: end } = reply.response_metadata as { model_name?: string; finish_reason?: string };
    const problem = end === 'length' ? 'ran out of tokens' : !reply.text.trim() && !reply.tool_calls?.length ? 'gave an empty reply' : null;
    if (problem) {
      console.warn(`Coach: ${model} ${problem}`);
      throw new Error(`${model} ${problem}`);
    }
    return reply;
  },
});

/** Deep Agents sends the system prompt as a list of blocks and puts names on messages. Sarvam documents plain text and no names. */
export const sarvamMessages = createMiddleware({
  name: 'SarvamMessages',
  wrapModelCall: (request, handler) => handler({
    ...request,
    systemMessage: new SystemMessage(request.systemMessage.text),
    messages: request.messages.map((m) => {
      if (AIMessage.isInstance(m)) return new AIMessage({ id: m.id, content: m.text, tool_calls: m.tool_calls });
      if (ToolMessage.isInstance(m)) return new ToolMessage({ id: m.id, content: m.text, tool_call_id: m.tool_call_id, status: m.status });
      return m;
    }),
  }),
});
