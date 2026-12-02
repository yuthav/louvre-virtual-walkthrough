/* =========================================================================
   AI PROFIT BOARDROOM — CONTENT DATA
   All quiz questions, challenges, games, tracks and sample players live here.
   ========================================================================= */

const QUIZ_QUESTIONS = [
  // ------------------------- BEGINNER (10) -------------------------
  {
    id: 1, difficulty: 'beginner', category: 'AI Basics',
    question: 'What does AI stand for?',
    options: ['Automated Interface', 'Artificial Intelligence', 'Applied Inference', 'Augmented Input'],
    answer: 1,
    explanation: 'AI stands for Artificial Intelligence — systems that perform tasks typically requiring human intelligence, such as learning, reasoning and problem-solving.'
  },
  {
    id: 2, difficulty: 'beginner', category: 'AI Basics',
    question: 'Which of these is a generative AI tool?',
    options: ['Microsoft Excel', 'ChatGPT', 'Windows Explorer', 'Google Maps'],
    answer: 1,
    explanation: 'ChatGPT is a generative AI tool: it creates new text based on patterns it learned. Excel, Explorer and Maps are traditional software, not generative models.'
  },
  {
    id: 3, difficulty: 'beginner', category: 'Machine Learning',
    question: 'What is "machine learning"?',
    options: ['A robot learning to walk', 'A subset of AI where systems improve from data', 'A database that stores machines', 'Programming computers with assembly language'],
    answer: 1,
    explanation: 'Machine learning is a subset of AI in which algorithms learn patterns from data and improve their performance without being explicitly programmed for every rule.'
  },
  {
    id: 4, difficulty: 'beginner', category: 'Prompting',
    question: 'What is a "prompt" in the context of generative AI?',
    options: ['A reminder email', 'The input instruction you give an AI model', 'A software update', 'A type of computer virus'],
    answer: 1,
    explanation: 'A prompt is the text instruction or input you provide to an AI model to tell it what to generate or do. Better prompts generally produce better outputs.'
  },
  {
    id: 5, difficulty: 'beginner', category: 'AI Basics',
    question: 'What is a Large Language Model (LLM)?',
    options: ['A very long essay', 'A neural network trained on massive text data', 'A database of legal documents', 'A fast internet connection'],
    answer: 1,
    explanation: 'An LLM is a neural network with billions of parameters trained on huge amounts of text, enabling it to understand and generate human-like language.'
  },
  {
    id: 6, difficulty: 'beginner', category: 'AI Tools',
    question: 'Which company created ChatGPT?',
    options: ['Google', 'Meta', 'OpenAI', 'Microsoft'],
    answer: 2,
    explanation: 'OpenAI created ChatGPT, launching it in November 2022. Microsoft is a major investor and partner, but the model is developed by OpenAI.'
  },
  {
    id: 7, difficulty: 'beginner', category: 'AI Basics',
    question: 'Can AI models hallucinate?',
    options: ['No, they only state facts', 'Yes, they can invent confident but false information', 'Only when offline', 'Only in video games'],
    answer: 1,
    explanation: 'Hallucination is when an AI generates plausible-sounding but incorrect or fabricated information. Always verify important outputs from AI systems.'
  },
  {
    id: 8, difficulty: 'beginner', category: 'AI Ethics',
    question: 'Why is data privacy important when using AI tools?',
    options: ['AI tools are always free', 'Sensitive data you input may be stored or used for training', 'Privacy laws do not apply to AI', 'AI cannot read your data'],
    answer: 1,
    explanation: 'Many AI providers may retain inputs for improvement or training. Never share secrets, personal data or confidential business information without checking policies.'
  },
  {
    id: 9, difficulty: 'beginner', category: 'AI Business',
    question: 'What is one common business use of AI?',
    options: ['Automating repetitive content creation', 'Replacing all human employees', 'Making coffee', 'Writing hardware drivers only'],
    answer: 0,
    explanation: 'Businesses widely use AI to automate repetitive tasks like drafting content, summarizing documents, answering support questions and analyzing data.'
  },
  {
    id: 10, difficulty: 'beginner', category: 'AI Basics',
    question: 'What does "training" an AI model involve?',
    options: ['Teaching it physical movements', 'Feeding it data so it learns patterns', 'Installing updates daily', 'Giving it a name'],
    answer: 1,
    explanation: 'Training means exposing a model to large datasets so it can learn statistical patterns and relationships, adjusting its internal parameters over time.'
  },

  // ---------------------- INTERMEDIATE (10) ----------------------
  {
    id: 11, difficulty: 'intermediate', category: 'Prompting',
    question: 'What is "few-shot prompting"?',
    options: ['Using only 5 words', 'Providing a few examples in the prompt to guide the model', 'Running the model five times', 'A prompt with five questions'],
    answer: 1,
    explanation: 'Few-shot prompting includes a small number of input–output examples in the prompt, helping the model understand the desired format and style without retraining.'
  },
  {
    id: 12, difficulty: 'intermediate', category: 'Machine Learning',
    question: 'What is overfitting?',
    options: ['A model that performs well on training data but poorly on new data', 'A model that is too fast', 'A model with too little data', 'A model that refuses to answer'],
    answer: 0,
    explanation: 'Overfitting happens when a model memorizes training data instead of learning general patterns, so it fails to generalize to unseen data.'
  },
  {
    id: 13, difficulty: 'intermediate', category: 'AI Tools',
    question: 'Which AI tool is primarily designed for generating images from text?',
    options: ['Midjourney', 'Notion', 'Slack', 'Zoom'],
    answer: 0,
    explanation: 'Midjourney is a text-to-image generation tool. Notion, Slack and Zoom are productivity/communication tools that may integrate AI but are not image generators.'
  },
  {
    id: 14, difficulty: 'intermediate', category: 'Prompting',
    question: 'What is "chain-of-thought" prompting?',
    options: ['Repeating the prompt in a loop', 'Asking the model to show step-by-step reasoning', 'Chaining multiple AI accounts', 'A prompt written in code'],
    answer: 1,
    explanation: 'Chain-of-thought prompting asks the model to work through a problem step by step, which often improves accuracy on reasoning and math tasks.'
  },
  {
    id: 15, difficulty: 'intermediate', category: 'AI Business',
    question: 'What is a "use case" for AI in customer support?',
    options: ['Automatically summarizing tickets and drafting replies', 'Printing receipts faster', 'Replacing the internet', 'Storing passwords in prompts'],
    answer: 0,
    explanation: 'AI can summarize support tickets, draft responses, and route issues — speeding up agents while keeping humans in the loop for complex cases.'
  },
  {
    id: 16, difficulty: 'intermediate', category: 'Machine Learning',
    question: 'What are "tokens" in an LLM?',
    options: ['Physical coins used to pay for AI', 'Units of text (words or pieces of words) the model processes', 'Software licenses', 'Internet packets'],
    answer: 1,
    explanation: 'Tokens are the small text units models read and generate. A word can be one or several tokens; API costs and context limits are measured in tokens.'
  },
  {
    id: 17, difficulty: 'intermediate', category: 'AI Basics',
    question: 'What is a "transformer" in AI?',
    options: ['An electrical device', 'A neural network architecture used by most modern LLMs', 'A type of robot', 'A data storage format'],
    answer: 1,
    explanation: 'The transformer is a neural network architecture introduced in 2017 that uses attention mechanisms and underpins most modern language models.'
  },
  {
    id: 18, difficulty: 'intermediate', category: 'AI Ethics',
    question: 'What is algorithmic bias?',
    options: ['When an algorithm runs slowly', 'When a model reflects unfair patterns from its training data', 'When code has a syntax error', 'When an AI is offline'],
    answer: 1,
    explanation: 'Models learn from historical data, which can contain societal biases. Without care, AI outputs can reproduce or amplify those unfair patterns.'
  },
  {
    id: 19, difficulty: 'intermediate', category: 'Prompting',
    question: 'Why is specifying a "role" in a prompt useful?',
    options: ['It makes the prompt shorter', 'It sets the perspective, tone and expertise of the response', 'It disables safety filters', 'It is required by all AI tools'],
    answer: 1,
    explanation: 'Assigning a role (e.g., "Act as a senior marketing strategist") frames the model’s perspective, vocabulary and depth for a more relevant answer.'
  },
  {
    id: 20, difficulty: 'intermediate', category: 'AI Business',
    question: 'What is RAG (Retrieval-Augmented Generation)?',
    options: ['A video editing technique', 'Combining retrieval of external data with a generative model', 'A type of robot arm', 'Fast internet for AI'],
    answer: 1,
    explanation: 'RAG retrieves relevant documents from an external knowledge base and supplies them to the model as context, producing grounded, up-to-date answers.'
  },

  // ------------------------- ADVANCED (10) -------------------------
  {
    id: 21, difficulty: 'advanced', category: 'Machine Learning',
    question: 'What does the "attention" mechanism allow a transformer to do?',
    options: ['Ignore all previous words', 'Weigh the importance of different parts of the input when generating output', 'Increase processing speed only', 'Store data permanently'],
    answer: 1,
    explanation: 'Attention lets the model focus on relevant tokens in the input, assigning weights that determine context and relationships between words.'
  },
  {
    id: 22, difficulty: 'advanced', category: 'LLM Concepts',
    question: 'What is the "context window" of an LLM?',
    options: ['The physical screen size', 'The maximum amount of text (tokens) the model can process at once', 'A web browser setting', 'The time limit for a request'],
    answer: 1,
    explanation: 'The context window is the token limit for input plus output in one request. Content outside it is ignored or truncated.'
  },
  {
    id: 23, difficulty: 'advanced', category: 'AI Engineering',
    question: 'What is fine-tuning?',
    options: ['Adjusting a website’s CSS', 'Further training a pretrained model on a smaller, task-specific dataset', 'Deleting a model’s data', 'Changing the model’s name'],
    answer: 1,
    explanation: 'Fine-tuning takes a pretrained model and trains it further on specialized data to adapt behavior, style or domain knowledge for a specific task.'
  },
  {
    id: 24, difficulty: 'advanced', category: 'AI Engineering',
    question: 'What is the main benefit of using an API to access an LLM?',
    options: ['It is always free', 'Programmatic integration, scalability and consistent access to the model', 'It avoids all hallucinations', 'It removes the need for prompts'],
    answer: 1,
    explanation: 'APIs let applications send prompts and receive responses programmatically, enabling automation, scale and controlled integration into products.'
  },
  {
    id: 25, difficulty: 'advanced', category: 'AI Agents',
    question: 'What is an AI agent?',
    options: ['A human employee using AI', 'A system that uses tools, memory and planning to pursue goals autonomously', 'A chatbot with no tools', 'A type of database'],
    answer: 1,
    explanation: 'An AI agent combines a model with tools, memory and loops of reasoning/action so it can plan and execute multi-step tasks toward a goal.'
  },
  {
    id: 26, difficulty: 'advanced', category: 'AI Engineering',
    question: 'What is temperature in LLM sampling?',
    options: ['The server room temperature', 'A parameter controlling randomness of output', 'The time of day', 'A measure of model size'],
    answer: 1,
    explanation: 'Temperature scales the probability distribution over tokens. Low temperature produces deterministic outputs; high temperature increases variety and creativity.'
  },
  {
    id: 27, difficulty: 'advanced', category: 'AI Business',
    question: 'What is a key risk when deploying AI in a production business workflow?',
    options: ['The AI may become too intelligent', 'Hallucinations, data leakage and lack of human oversight', 'Computers overheating', 'Too few users'],
    answer: 1,
    explanation: 'Production AI needs guardrails: verify outputs, protect sensitive data, monitor performance and keep humans in the loop for high-stakes decisions.'
  },
  {
    id: 28, difficulty: 'advanced', category: 'Vector Search',
    question: 'What does an embedding represent?',
    options: ['A compressed image file', 'A numeric vector capturing semantic meaning of text or data', 'A type of AI badge', 'A software license key'],
    answer: 1,
    explanation: 'Embeddings map text (or other data) into high-dimensional vectors so semantically similar items are close together, enabling semantic search and RAG.'
  },
  {
    id: 29, difficulty: 'advanced', category: 'Prompting',
    question: 'What is "prompt injection"?',
    options: ['A prompt written in a foreign language', 'An attack where malicious instructions override the system’s instructions', 'Adding a password to a prompt', 'A very long prompt'],
    answer: 1,
    explanation: 'Prompt injection occurs when untrusted text contains instructions that manipulate the model into ignoring its original guidelines or leaking data.'
  },
  {
    id: 30, difficulty: 'advanced', category: 'AI Ethics',
    question: 'Why is "human-in-the-loop" important for high-stakes AI systems?',
    options: ['Humans enjoy clicking buttons', 'Human review catches errors and adds accountability', 'It makes AI slower for no reason', 'It is required only in gaming'],
    answer: 1,
    explanation: 'High-stakes domains (health, finance, legal) need human review to catch mistakes, apply judgment and keep responsibility with people.'
  }
];

const CODING_CHALLENGES = [
  {
    id: 'c1', title: 'Sum Two Numbers', difficulty: 'Beginner', xp: 30,
    brief: 'Write a function <code>add(a, b)</code> that returns the sum of two numbers.',
    starter: 'function add(a, b) {\n  // your code here\n  \n}',
    tests: [
      { args: [2, 3], expected: 5 },
      { args: [-1, 1], expected: 0 },
      { args: [10, 15], expected: 25 }
    ],
    hint: 'Use the + operator and return the result.',
    explanation: 'return a + b; adds the two parameters and returns the value to the caller.'
  },
  {
    id: 'c2', title: 'Count Vowels', difficulty: 'Beginner', xp: 40,
    brief: 'Write <code>countVowels(str)</code> that returns the number of vowels (a, e, i, o, u) in a string, case-insensitive.',
    starter: 'function countVowels(str) {\n  // your code here\n  \n}',
    tests: [
      { args: ['hello'], expected: 2 },
      { args: ['AI Profit'], expected: 4 },
      { args: ['xyz'], expected: 0 }
    ],
    hint: 'Lowercase the string, then match vowels with a regular expression like /[aeiou]/g.',
    explanation: 'A common solution: return (str.toLowerCase().match(/[aeiou]/g) || []).length; — it lowercases, finds all vowel matches and counts them.'
  },
  {
    id: 'c3', title: 'Reverse a String', difficulty: 'Intermediate', xp: 50,
    brief: 'Write <code>reverseString(str)</code> that returns the string reversed.',
    starter: 'function reverseString(str) {\n  // your code here\n  \n}',
    tests: [
      { args: ['abc'], expected: 'cba' },
      { args: ['OpenAI'], expected: 'IAnepO' },
      { args: [''], expected: '' }
    ],
    hint: 'Split into characters with split(""), reverse the array, then join("").',
    explanation: 'return str.split("").reverse().join(""); splits into an array of characters, reverses it and joins back into a string.'
  },
  {
    id: 'c4', title: 'Find the Largest', difficulty: 'Intermediate', xp: 50,
    brief: 'Write <code>maxOf(arr)</code> that returns the largest number in an array (assume non-empty).',
    starter: 'function maxOf(arr) {\n  // your code here\n  \n}',
    tests: [
      { args: [[3, 7, 2, 9]], expected: 9 },
      { args: [[-5, -2, -9]], expected: -2 },
      { args: [[42]], expected: 42 }
    ],
    hint: 'Use Math.max with the spread operator: Math.max(...arr).',
    explanation: 'return Math.max(...arr); spreads the array into individual arguments and returns the largest value.'
  },
  {
    id: 'c5', title: 'FizzBuzz Filter', difficulty: 'Advanced', xp: 70,
    brief: 'Write <code>fizzBuzz(n)</code> that returns "FizzBuzz" if n is divisible by both 3 and 5, "Fizz" if divisible by 3, "Buzz" if divisible by 5, otherwise the number itself.',
    starter: 'function fizzBuzz(n) {\n  // your code here\n  \n}',
    tests: [
      { args: [15], expected: 'FizzBuzz' },
      { args: [9], expected: 'Fizz' },
      { args: [10], expected: 'Buzz' },
      { args: [7], expected: 7 }
    ],
    hint: 'Check n % 15 === 0 first, then n % 3 and n % 5.',
    explanation: 'Check the divisible-by-both case first (n % 15 === 0), because 15 is divisible by both 3 and 5 — ordering matters!'
  },
  {
    id: 'c6', title: 'Prompt Token Counter', difficulty: 'Advanced', xp: 80,
    brief: 'Write <code>wordCount(prompt)</code> that returns the number of words in a prompt string (split on whitespace; ignore extra spaces).',
    starter: 'function wordCount(prompt) {\n  // your code here\n  \n}',
    tests: [
      { args: ['write a blog post'], expected: 4 },
      { args: ['  act   as   an expert  '], expected: 4 },
      { args: [''], expected: 0 }
    ],
    hint: 'Trim the string, then split on /\\s+/ and handle the empty string case.',
    explanation: 'return prompt.trim() ? prompt.trim().split(/\\s+/).length : 0; handles extra whitespace and empty input correctly.'
  }
];

const AI_TOOLS = [
  { id: 't1', name: 'ChatGPT', icon: '💬', category: 'Chat & Writing', desc: 'A conversational AI assistant from OpenAI, widely used for writing, brainstorming and coding help.', fact: 'Launched in November 2022, it reached one million users in just five days.' },
  { id: 't2', name: 'Midjourney', icon: '🎨', category: 'Image Generation', desc: 'A text-to-image generator known for highly stylized, artistic visuals, accessed mainly through Discord.', fact: 'It is named after the literary journal founded by James Joyce.' },
  { id: 't3', name: 'Claude', icon: '🧠', category: 'Chat & Writing', desc: 'An AI assistant from Anthropic, designed for helpful, harmless and honest responses with long context.', fact: 'It is named after Claude Shannon, the father of information theory.' },
  { id: 't4', name: 'GitHub Copilot', icon: '⌨️', category: 'Coding', desc: 'An AI pair programmer that suggests code completions directly inside your editor.', fact: 'It was trained on public code repositories and launched in 2021.' },
  { id: 't5', name: 'DALL·E', icon: '🖼️', category: 'Image Generation', desc: 'OpenAI’s text-to-image model that creates images from natural language descriptions.', fact: 'The name combines DALL·E (the artist) and WALL·E (the robot).' },
  { id: 't6', name: 'ElevenLabs', icon: '🔊', category: 'Audio & Voice', desc: 'A voice AI platform that produces remarkably natural text-to-speech and voice cloning.', fact: 'Its voices are used by creators, audiobook publishers and games.' },
  { id: 't7', name: 'Notion AI', icon: '📝', category: 'Productivity', desc: 'AI built into the Notion workspace for writing, summarizing and searching your notes.', fact: 'It can summarize long documents into concise action items.' },
  { id: 't8', name: 'Runway', icon: '🎬', category: 'Video & Creative', desc: 'A creative AI suite for generating and editing video, including text-to-video generation.', fact: 'Filmmakers use it for green-screen style effects without a green screen.' },
  { id: 't9', name: 'Perplexity', icon: '🔎', category: 'Search & Research', desc: 'An AI answer engine that searches the web and cites sources in its responses.', fact: 'It aims to answer questions with sources rather than just links.' },
  { id: 't10', name: 'Gemini', icon: '✨', category: 'Chat & Multimodal', desc: 'Google’s multimodal AI model family, integrated into products like Search and Workspace.', fact: 'Gemini was designed from the start to handle text, images, audio and video.' },
  { id: 't11', name: 'Canva Magic Studio', icon: '🪄', category: 'Design', desc: 'A suite of AI design tools inside Canva for generating images, copy and presentation magic.', fact: 'Magic Write can draft social captions on demand.' },
  { id: 't12', name: 'Whisper', icon: '🎙️', category: 'Audio & Voice', desc: 'OpenAI’s open-source speech recognition model for accurate transcription and translation.', fact: 'It was trained on a massive multilingual audio dataset.' }
];

const PROMPT_CHALLENGES = [
  {
    id: 'p1', title: 'The Blog Outline', difficulty: 'Beginner', xp: 30,
    scenario: 'You want an outline for a blog post about starting a side hustle with AI. Write a prompt that gets a useful, structured outline.',
    criteria: [
      { word: 'role', label: 'Defines a role or perspective', points: 20 },
      { word: 'side hustle', label: 'Mentions the topic', points: 20 },
      { word: 'outline', label: 'Specifies the deliverable', points: 20 },
      { word: 'audience', label: 'Names a target audience', points: 20 },
      { word: 'headings', label: 'Requests structure/headings', points: 20 }
    ],
    example: 'Take the role of an experienced content strategist. Create a detailed outline for a beginner-friendly blog post about starting an AI-powered side hustle. My audience is busy professionals with no technical background. Include 5–7 clear headings with 2–3 bullet points under each, plus a short introduction and conclusion.',
    explanation: 'Strong prompts specify a role, clear topic, desired format, audience and structural requirements. This removes ambiguity and gives the model constraints to work within.'
  },
  {
    id: 'p2', title: 'Customer Reply', difficulty: 'Intermediate', xp: 40,
    scenario: 'A customer complains that their order arrived late. Write a prompt that produces a professional, empathetic support reply.',
    criteria: [
      { word: 'customer support', label: 'Sets a support role', points: 20 },
      { word: 'empathetic', label: 'Requests empathy/tone', points: 20 },
      { word: 'apolog', label: 'Includes an apology', points: 20 },
      { word: 'solution', label: 'Asks for a solution', points: 20 },
      { word: 'concise', label: 'Sets length/conciseness', points: 20 }
    ],
    example: 'You are a customer support specialist. Write an empathetic and concise reply to a customer whose order arrived late. Apologize sincerely, acknowledge the inconvenience, offer a concrete solution (such as a discount code or expedited replacement), and close with a friendly line. Keep it under 120 words.',
    explanation: 'Effective support prompts define the role, tone, required elements (apology + solution) and length so the reply is consistent with brand voice.'
  },
  {
    id: 'p3', title: 'Data Analysis', difficulty: 'Intermediate', xp: 50,
    scenario: 'You have monthly revenue numbers and want an AI to analyze them. Write a prompt that asks for trends, anomalies and recommendations.',
    criteria: [
      { word: 'data analyst', label: 'Sets an analyst role', points: 20 },
      { word: 'trend', label: 'Asks for trends', points: 20 },
      { word: 'anomal', label: 'Asks for anomalies', points: 20 },
      { word: 'recommend', label: 'Asks for recommendations', points: 20 },
      { word: 'format', label: 'Specifies output format', points: 20 }
    ],
    example: 'Act as a senior data analyst. Analyze the following monthly revenue data: [paste data]. Identify key trends, flag any anomalies, and give three actionable recommendations to grow revenue. Format your answer as a table followed by a short bullet-point summary.',
    explanation: 'Naming the analysis tasks explicitly (trends, anomalies, recommendations) and setting the output format produces a focused, decision-ready response.'
  },
  {
    id: 'p4', title: 'Email Campaign', difficulty: 'Advanced', xp: 60,
    scenario: 'Write a prompt for a persuasive email campaign announcing a new AI course, with a clear call-to-action and constraints on tone.',
    criteria: [
      { word: 'copywriter', label: 'Sets a copywriter role', points: 20 },
      { word: 'audience', label: 'Defines the audience', points: 20 },
      { word: 'call-to-action', label: 'Requires a CTA', points: 20 },
      { word: 'subject line', label: 'Requests subject lines', points: 20 },
      { word: 'word', label: 'Sets a word limit', points: 20 }
    ],
    example: 'You are a direct-response copywriter. Write a short email campaign announcing our new AI Profit course for small business owners. Include three subject-line options, keep the body under 200 words, use an enthusiastic but professional tone, and end with a clear call-to-action to enroll today.',
    explanation: 'Advanced prompts stack constraints: role, audience, deliverables, length, tone and CTA. Each constraint narrows the output toward exactly what you need.'
  },
  {
    id: 'p5', title: 'Debugging Assistant', difficulty: 'Advanced', xp: 70,
    scenario: 'Write a prompt that helps debug a JavaScript function, asking for explanation, root cause and fixed code without changing behavior.',
    criteria: [
      { word: 'engineer', label: 'Sets an engineer role', points: 20 },
      { word: 'bug', label: 'Identifies the bug task', points: 20 },
      { word: 'explain', label: 'Asks for an explanation', points: 20 },
      { word: 'fixed code', label: 'Requests corrected code', points: 20 },
      { word: 'behavior', label: 'Adds a behavior constraint', points: 20 }
    ],
    example: 'Act as a senior JavaScript engineer. Review the function below: [paste code]. Identify the bug, explain the root cause in plain language, and provide the fixed code. Do not change the function’s intended behavior or its public interface.',
    explanation: 'A great debugging prompt supplies the code, asks for diagnosis and a fix, and adds constraints that protect existing behavior — reducing the chance of unwanted rewrites.'
  }
];

const DAILY_TRACKS = [
  {
    day: 1, title: 'Foundations of AI', focus: 'Understand the landscape',
    tasks: [
      { id: 'd1t1', text: 'Complete the Beginner quiz (all 10 questions)', points: 20 },
      { id: 'd1t2', text: 'Identify 3 AI tools in the Tool Identifier game', points: 15 },
      { id: 'd1t3', text: 'Read the "What is AI?" brief in the dashboard', points: 10 }
    ]
  },
  {
    day: 2, title: 'Prompting Essentials', focus: 'Talk to AI effectively',
    tasks: [
      { id: 'd2t1', text: 'Finish the "The Blog Outline" prompt challenge', points: 20 },
      { id: 'd2t2', text: 'Score 80%+ on any prompt challenge', points: 20 },
      { id: 'd2t3', text: 'Complete 5 quiz questions in Intermediate', points: 15 }
    ]
  },
  {
    day: 3, title: 'AI for Business', focus: 'Turn AI into profit',
    tasks: [
      { id: 'd3t1', text: 'Complete the "Email Campaign" prompt challenge', points: 25 },
      { id: 'd3t2', text: 'Answer 3 business-category quiz questions', points: 15 },
      { id: 'd3t3', text: 'Solve the "Count Vowels" coding challenge', points: 20 }
    ]
  },
  {
    day: 4, title: 'Build with Code', focus: 'Developer fundamentals',
    tasks: [
      { id: 'd4t1', text: 'Solve 2 coding challenges', points: 30 },
      { id: 'd4t2', text: 'Identify 5 AI tools correctly', points: 20 },
      { id: 'd4t3', text: 'Complete the Advanced quiz (all 10 questions)', points: 30 }
    ]
  },
  {
    day: 5, title: 'Tools & Automation', focus: 'Work smarter',
    tasks: [
      { id: 'd5t1', text: 'Score 100% in a Tool ID game round', points: 25 },
      { id: 'd5t2', text: 'Solve the "FizzBuzz Filter" challenge', points: 25 },
      { id: 'd5t3', text: 'Earn 200 total points', points: 20 }
    ]
  },
  {
    day: 6, title: 'Advanced Concepts', focus: 'Go deeper',
    tasks: [
      { id: 'd6t1', text: 'Answer 5 Advanced quiz questions', points: 20 },
      { id: 'd6t2', text: 'Finish the "Debugging Assistant" prompt challenge', points: 25 },
      { id: 'd6t3', text: 'Solve any 3 coding challenges', points: 30 }
    ]
  },
  {
    day: 7, title: 'Boardroom Mastery', focus: 'Prove your skills',
    tasks: [
      { id: 'd7t1', text: 'Complete all 30 quiz questions', points: 40 },
      { id: 'd7t2', text: 'Complete all 6 coding challenges', points: 40 },
      { id: 'd7t3', text: 'Earn 5 achievement badges', points: 30 }
    ]
  }
];

const BADGES = [
  { id: 'b1', name: 'First Steps', icon: '🌱', desc: 'Complete your first quiz', check: p => p.stats.quizCompleted >= 1 },
  { id: 'b2', name: 'Sharp Mind', icon: '🧠', desc: 'Score 100% on a quiz', check: p => p.stats.perfectQuizzes >= 1 },
  { id: 'b3', name: 'Code Apprentice', icon: '💻', desc: 'Solve your first coding challenge', check: p => p.stats.challengesSolved >= 1 },
  { id: 'b4', name: 'Tool Scout', icon: '🔍', desc: 'Identify 10 AI tools correctly', check: p => p.stats.toolsIdentified >= 10 },
  { id: 'b5', name: 'Prompt Pro', icon: '✍️', desc: 'Complete 3 prompt challenges', check: p => p.stats.promptsCompleted >= 3 },
  { id: 'b6', name: 'Streak Keeper', icon: '🔥', desc: 'Maintain a 3-day learning streak', check: p => p.streak >= 3 },
  { id: 'b7', name: 'Century Club', icon: '💯', desc: 'Earn 100 total points', check: p => p.points >= 100 },
  { id: 'b8', name: 'Boardroom Elite', icon: '👑', desc: 'Earn 500 total points', check: p => p.points >= 500 },
  { id: 'b9', name: 'Quiz Master', icon: '🏆', desc: 'Answer all 30 quiz questions', check: p => p.stats.questionsAnswered >= 30 },
  { id: 'b10', name: 'Track Finisher', icon: '📅', desc: 'Complete all 7 daily tracks', check: p => p.stats.tracksCompleted >= 7 }
];

const SAMPLE_PLAYERS = [
  { name: 'Alex Morgan', points: 1240, avatar: 'AM', title: 'AI Consultant' },
  { name: 'Priya Shah', points: 1085, avatar: 'PS', title: 'Prompt Engineer' },
  { name: 'Marcus Lee', points: 920, avatar: 'ML', title: 'Automation Coach' },
  { name: 'Sofia Reyes', points: 760, avatar: 'SR', title: 'Content Strategist' },
  { name: 'Daniel Kim', points: 640, avatar: 'DK', title: 'Indie Founder' },
  { name: 'Emma Wilson', points: 510, avatar: 'EW', title: 'Marketing Lead' },
  { name: 'James Carter', points: 385, avatar: 'JC', title: 'Developer' },
  { name: 'Nina Patel', points: 240, avatar: 'NP', title: 'Student' }
];

const AI_BRIEF = [
  { term: 'Artificial Intelligence', text: 'Machines that mimic human intelligence — learning, reasoning and problem-solving.' },
  { term: 'Machine Learning', text: 'A branch of AI where systems learn patterns from data instead of hard-coded rules.' },
  { term: 'Generative AI', text: 'Models that create new content — text, images, audio, code — from prompts.' },
  { term: 'Prompt Engineering', text: 'The craft of designing precise inputs to get reliable, high-quality AI outputs.' }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { QUIZ_QUESTIONS, CODING_CHALLENGES, AI_TOOLS, PROMPT_CHALLENGES, DAILY_TRACKS, BADGES, SAMPLE_PLAYERS, AI_BRIEF };
}
