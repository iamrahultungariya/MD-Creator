interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Where are my documents saved?',
    answer:
      'All documents, folders, and preferences are stored locally in your browser by default. Local editing keeps document content on your device. Optional cloud sync, web publishing and AI requests may transmit content when you choose to use them.',
  },
  {
    question: 'Do I need an account to use WriterMD?',
    answer:
      'No. You can open WriterMD and start writing immediately without signing up, entering an email, or creating a password. After the app has loaded and cached successfully, local editing works offline.',
  },
  {
    question: 'How does Mimo work with my own Gemini API key?',
    answer:
      'WriterMD connects directly to the Google Gemini API using your own Google AI Studio API key. Your key stays in your private browser sandbox, and requests go directly to Google with no platform markup.',
  },
  {
    question: 'Can I keep documents excluded from AI assistance?',
    answer:
      'Yes. You can mark any individual document or section as excluded from AI assistance, or disable AI features entirely at any time.',
  },
  {
    question: 'What export formats are supported?',
    answer:
      'Export Markdown (.md), styled HTML and TXT with the free editor. PDF Export Studio and Microsoft Word (.docx) are included with Lifetime access.',
  },
  {
    question: 'How do I open a Markdown (.md) file online?',
    answer: 'Open Documents, select Import and choose your .md or .markdown file. Use simple text import, then open the note in split or Reader Mode to preview the formatted content locally.',
  },
  {
    question: 'Can I connect ChatGPT or other AI assistants to WriterMD?',
    answer: 'Yes. WriterMD MCP connects ChatGPT, Gemini, Claude, Grok and Muse with approval-controlled access to eligible documents. Sign in, enable MCP, configure your client and keep a connected WriterMD tab open. Local-only documents are excluded.',
  },
  {
    question: 'Can I take my data with me anytime?',
    answer:
      'Yes. You own your data and can export individual documents or perform a full JSON/Markdown vault backup from Preferences (Ctrl+,) at any time.',
  },
];
