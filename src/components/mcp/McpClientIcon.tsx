import React from 'react';
import { Bot } from 'lucide-react';

interface McpClientIconProps {
  name?: string | null;
  clientId?: string | null;
  className?: string;
}

export type McpClientBrand = 'chatgpt' | 'gemini' | 'claude' | 'grok' | 'muse' | 'unknown';

export function detectMcpClientBrand(name?: string | null, clientId?: string | null): McpClientBrand {
  const key = `${name || ''} ${clientId || ''}`.toLowerCase();
  if (key.includes('chatgpt') || key.includes('openai') || key.includes('gpt')) return 'chatgpt';
  if (key.includes('gemini') || key.includes('google') || key.includes('antigravity') || key.includes('agy')) {
    return 'gemini';
  }
  if (key.includes('claude') || key.includes('anthropic')) return 'claude';
  if (key.includes('grok') || key.includes('x.ai') || key.includes('xai')) return 'grok';
  if (key.includes('muse')) return 'muse';
  return 'unknown';
}

/**
 * Real transparent app icons for supported MCP AI clients.
 * Light/dark variants switch cleanly via Tailwind `dark:` utilities.
 */
export const McpClientIcon: React.FC<McpClientIconProps> = ({
  name,
  clientId,
  className = 'w-4 h-4',
}) => {
  const brand = detectMcpClientBrand(name, clientId);

  if (brand === 'chatgpt') {
    return (
      <>
        <img
          src="/ai-logos/chatgpt.png"
          alt="ChatGPT"
          className={`${className} object-contain dark:hidden`}
          draggable={false}
        />
        <img
          src="/ai-logos/chatgpt-white.png"
          alt="ChatGPT"
          className={`${className} object-contain hidden dark:block`}
          draggable={false}
        />
      </>
    );
  }

  if (brand === 'gemini') {
    return (
      <img
        src="/ai-logos/gemini.png"
        alt="Gemini"
        className={`${className} object-contain`}
        draggable={false}
      />
    );
  }

  if (brand === 'grok') {
    return (
      <>
        <img
          src="/ai-logos/grok.png"
          alt="Grok"
          className={`${className} object-contain dark:hidden`}
          draggable={false}
        />
        <img
          src="/ai-logos/grok-white.png"
          alt="Grok"
          className={`${className} object-contain hidden dark:block`}
          draggable={false}
        />
      </>
    );
  }

  if (brand === 'muse') {
    return (
      <>
        <img
          src="/ai-logos/muse.png"
          alt="Muse"
          className={`${className} object-contain dark:hidden`}
          draggable={false}
        />
        <img
          src="/ai-logos/muse-white.png"
          alt="Muse"
          className={`${className} object-contain hidden dark:block`}
          draggable={false}
        />
      </>
    );
  }

  if (brand === 'claude') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M12 2.5v19M2.5 12h19M5.28 5.28l13.44 13.44M18.72 5.28 5.28 18.72M8.2 3.4l7.6 17.2M15.8 3.4 8.2 20.6M3.4 8.2l17.2 7.6M20.6 8.2 3.4 15.8"
          stroke="#D97757"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return <Bot className={className} aria-hidden="true" />;
};
