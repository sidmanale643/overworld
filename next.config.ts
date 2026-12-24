import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  // The coach's agent. LangChain looks for optional packages that are not installed, which stops the bundler.
  serverExternalPackages: ['deepagents', 'langchain', '@langchain/core', '@langchain/openai'],
};

export default config;
