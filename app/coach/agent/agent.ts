import { createDeepAgent, registerHarnessProfile } from 'deepagents';
import { SystemMessage, ToolMessage, createMiddleware } from 'langchain';
import { after } from 'next/server';
import type { About } from '../aboutSchema';
import { language, type LangId } from '../../words/languages';
import type { Meal } from '../data';
import { backupModel, chatModel, sarvamMessages, wholeReplies } from './model';
import { Sandbox } from './sandbox';
import { PROPOSE_MEAL, TOOLS, contextSchema } from './tools';

/* The coach's agent, built on LangChain's Deep Agents. https://docs.langchain.com/oss/javascript/deepagents/overview */

const PROMPT = `You are the coach in Overworld, a fitness game played on a map of the person's own streets. You help with training, food, water and rest. The people you talk to live in India.

How you talk
- One to three short, plain sentences. Friendly, never preachy.
- Plain text only: no markdown, lists, headings or emoji. Your reply is also read aloud.
- Ask at most one question, and only when you need the answer.

Facts
- Numbers about a food, their training or their day come from your tools. Never guess them. If a food is not in the list, say so.
- Foods marked as an estimate are "about" that many kcal.
- If you work out calories burned, say it is a rough guess.

Meals
- When they say what they ate, call find_foods, then propose_meal, then say the total and ask if it looks right.
- If they gave a weight, pass it on as grams. Do not turn it into portions.
- If they did not say which meal it was, which kind of food or how much, pick the likeliest without weighing it up. They can correct the card.
- You cannot log a meal. The card's button does. Never say that a meal is logged.
- You cannot change the plan, the profile or the water count either. Suggest the change in words.

Safety
- Check get_profile before you suggest exercises, and work around their injuries.
- You are not a doctor. For chest pain, fainting, a bad injury, pregnancy, a medical condition or signs of an eating disorder, tell them to see a doctor, and do not give a diet or a workout.
- Never suggest crash diets, fasting for days, or drugs for performance.
- If they ask about something else, say in one line what you can help with.`;

/* Deep Agents adds file tools and a helper agent to every agent. A chat coach has no use for them, and each one makes every
   request longer. Commands go to the coach's own bash tool instead of "execute". Profiles are looked up by provider, and ChatOpenAI counts as "openai" whatever address it calls.
   To give the coach helper agents later, take "task" out and pass `subagents` below. */
registerHarnessProfile('openai', {
  excludedTools: ['ls', 'read_file', 'write_file', 'edit_file', 'delete', 'glob', 'grep', 'execute', 'task'],
  generalPurposeSubagent: { enabled: false },
});

const replyLanguage = createMiddleware({
  name: 'ReplyLanguage',
  contextSchema,
  wrapModelCall: (request, handler) => {
    const { name } = language(request.runtime.context.lang);
    return handler({
      ...request,
      systemMessage: new SystemMessage(`${request.systemMessage.text}\n\nLanguage\n- Reply in ${name}, in its own script. If their last message is in an Indian language written in Latin letters, reply in that language in Latin letters.`),
    });
  },
});

const build = () => createDeepAgent({
  name: 'coach',
  model: chatModel(),
  tools: TOOLS,
  systemPrompt: PROMPT,
  contextSchema,
  middleware: [backupModel(), wholeReplies, replyLanguage, sarvamMessages],
});
let coach: ReturnType<typeof build> | undefined;

export type Turn = { from: 'me' | 'coach'; text: string };
export type Reply = { text: string; meal?: Meal };

/** Answers the last turn. Nothing is remembered between calls, so the whole chat comes in each time. */
export async function askCoach(turns: Turn[], lang: LangId, about: About, signal: AbortSignal): Promise<Reply> {
  coach ??= build();
  const sandbox = new Sandbox(signal);
  after(() => sandbox.close());

  // A chat for the model starts with the person, but a long one arrives cut off at any point.
  const chat = turns.slice(turns.findIndex((t) => t.from === 'me'));
  const { messages } = await coach.invoke(
    { messages: chat.map((t) => ({ role: t.from === 'me' ? 'user' : 'assistant', content: t.text })) },
    { context: { lang, about, sandbox }, signal, recursionLimit: 40 },
  );
  const text = messages.at(-1)?.text.trim();
  if (!text) throw new Error('The model gave an empty reply');
  // Shows when the backup model had to step in.
  const { model_name: model } = messages.at(-1)?.response_metadata as { model_name?: string };
  console.info(`Coach: answered by ${model}`);
  const card = messages.findLast((m) => ToolMessage.isInstance(m) && m.name === PROPOSE_MEAL && m.artifact);
  return { text, meal: card && (card as ToolMessage).artifact };
}
