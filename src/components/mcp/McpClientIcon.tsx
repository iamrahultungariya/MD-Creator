import React from 'react';
import { Bot } from 'lucide-react';

interface McpClientIconProps {
  name?: string | null;
  className?: string;
}

/**
 * Crisp inline brand SVGs for supported MCP AI clients.
 * Zero external network fetches; adapts cleanly to light and dark themes.
 */
export const McpClientIcon: React.FC<McpClientIconProps> = ({
  name,
  className = 'w-4 h-4',
}) => {
  const key = (name || '').toLowerCase();

  // ChatGPT / OpenAI
  if (key.includes('chatgpt') || key.includes('openai')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M12.01 3.1a4.75 4.75 0 0 0-4.4 2.95 4.75 4.75 0 0 0-3.17 2.3 4.75 4.75 0 0 0 .58 5.56 4.75 4.75 0 0 0 .41 5.2 4.75 4.75 0 0 0 5.12 1.79A4.75 4.75 0 0 0 14.95 21a4.75 4.75 0 0 0 4.4-2.95 4.75 4.75 0 0 0 3.17-2.3 4.75 4.75 0 0 0-.58-5.56 4.75 4.75 0 0 0-.41-5.2 4.75 4.75 0 0 0-5.12-1.79A4.75 4.75 0 0 0 12.01 3.1Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M9.2 9.4 12 7.8l2.8 1.6v3.2L12 14.2l-2.8-1.6V9.4Zm0 3.2-2.9 1.7m8.5-1.7 2.9 1.7M12 14.2v3.3m0-9.7V4.5m2.8 4.9 2.9-1.7M9.2 9.4 6.3 7.7"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // Gemini (4-point sparkle gradient)
  if (key.includes('gemini') || key.includes('google')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wmcp-gemini-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4E86F5" />
            <stop offset="50%" stopColor="#9B72CB" />
            <stop offset="100%" stopColor="#D96570" />
          </linearGradient>
        </defs>
        <path
          d="M12 2.2c.4 4.8 4.9 9.3 9.8 9.8-4.9.5-9.4 5-9.8 9.8-.4-4.8-4.9-9.3-9.8-9.8 4.9-.5 9.4-5 9.8-9.8Z"
          fill="url(#wmcp-gemini-grad)"
        />
      </svg>
    );
  }

  // Claude (Anthropic sunburst mark)
  if (key.includes('claude') || key.includes('anthropic')) {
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

  // Grok (xAI orbital slash mark)
  if (key.includes('grok') || key.includes('x.ai') || key === 'xai') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="8.2" stroke="currentColor" strokeWidth="1.8" />
        <path
          d="M7.2 18.2 18.2 5.8"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Muse (stylized wave / M mark)
  if (key.includes('muse')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wmcp-muse-grad" x1="3" y1="4" x2="21" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="url(#wmcp-muse-grad)" strokeWidth="1.7" />
        <path
          d="M6.8 16V8.6l3.4 4.2 1.8-2.2 1.8 2.2 3.4-4.2V16"
          stroke="url(#wmcp-muse-grad)"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return <Bot className={className} aria-hidden="true" />;
};
