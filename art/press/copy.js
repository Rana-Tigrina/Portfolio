const github = 'https://github.com/Rana-Tigrina/',
  mail = 'munawwar9022@gmail.com'
const projects = [
  {
    name: 'UrjaLens',
    section: 'Energy',
    title: 'UrjaLens',
    fig: 'Tariff audit',
    bg: '#f6efe4',
    text: 'UrjaLens recalculates charges on a Delhi electricity bill and links each difference to the tariff rule behind it.',
    tags: 'Python · LangGraph · ChromaDB · FastAPI',
    repo: 'UrjaLens-AI-Electricity-Bill-Auditor-for-Indian-MSMEs',
    details: [
      [
        'Read the bill',
        'A user checks the extracted meter and demand values against the original page. The main workflow covers standard BRPL industrial kVAh bills in Delhi.',
      ],
      [
        'Keep the arithmetic exact',
        'Python recalculates supported charges and rounds each line to paise. The comparison covers energy, fixed demand, excess demand and summer time-of-day adjustments. Taxes and unsupported charges stay outside the comparison.',
      ],
      [
        'Trace the difference',
        'LangGraph coordinates the calculation and retrieves relevant rules from ChromaDB. The report links each finding to a source. A language model can explain a rule, but it never calculates the amount.',
      ],
    ],
  },
  {
    name: 'Claimline',
    title: 'Claimline',
    section: 'Healthcare',
    fig: 'Payment review',
    bg: '#eef0ef',
    text: 'Trace a healthcare payment back to the claim, the contract and the rate that applied on the day of care.',
    tags: 'Python · Contract extraction · Reconciliation',
    repo: 'AI-healthcare-claims-auditor',
    demo: 'https://ai-healthcare-claims-auditor.vercel.app/#guide',
    details: [
      [
        'Compare one service at a time',
        'An agreement can change the price of one service while leaving a neighbouring line untouched. Claimline pairs each clause with a schedule row, date and service setting.',
      ],
      [
        'Keep both discrepancies',
        'In the synthetic demo, one service has a $7 excess and another has a $24.80 shortfall. A single net total would hide one of the questions the reviewer needs to ask.',
      ],
      [
        'Keep the examiner involved',
        'The workspace separates screening, rate approval and payment investigation. Reviewers can inspect the source document before using a rate. The public demo uses synthetic data.',
      ],
    ],
  },
  {
    name: 'Document Q&A',
    title: 'Document<br>Q&amp;A',
    section: 'Retrieval',
    fig: 'Source extraction',
    bg: '#edf1f6',
    text: 'Ask a question across scans, tables and web pages. Open the passage the answer came from.',
    tags: 'Docling · RapidOCR · BM25 · ChromaDB',
    repo: 'Multimodal-QnA-Rag',
    details: [
      [
        'Read locally',
        'I use Docling and RapidOCR to extract text and layout on the device. A document can be a scanned page, a table or an image.',
      ],
      [
        'Search twice',
        'A keyword search preserves exact names and numbers. A vector search catches related wording. Reciprocal rank fusion combines the two ranked lists before the model sees the evidence.',
      ],
      [
        'Choose where inference runs',
        'The same retrieval pipeline supports local inference through llama.cpp and cloud inference through Groq. Readers can open the source excerpt and check the answer.',
      ],
    ],
  },
  {
    name: 'Therapy Notes',
    title: 'Therapy<br>Notes',
    section: 'Speech',
    fig: 'Speech analysis',
    bg: '#f6ece7',
    text: 'Therapy Notes transcribes a recorded session and drafts notes for a clinician to check against the transcript.',
    tags: 'Python · Flask · Speech recognition · Gemma',
    repo: 'AI-Therpy-Notes-Maker',
    details: [
      [
        'Start with speech',
        'The tool accepts recorded sessions and microphone input. A local speech pipeline and a hosted recogniser support different deployment environments.',
      ],
      [
        'Preserve the transcript',
        'The transcription stage runs separately from note generation so a clinician can revisit what was actually said.',
      ],
      [
        'Check the draft',
        'A synthesis step organises the session into a structured note. A separate verification pass checks the draft before clinical review.',
      ],
    ],
  },
  {
    name: 'Civic RTI',
    title: 'Civic RTI',
    section: 'Public services',
    fig: 'Request drafting',
    bg: '#f5f0e6',
    text: 'Turn a civic complaint into a request for public records or a first appeal. Drafting runs locally.',
    tags: 'Python · BM25 · SQLite · Rule engine',
    repo: 'RTI-RAG',
    details: [
      [
        'From complaint to record',
        'A resident describes a broken streetlight or a water outage. The tool classifies the issue and chooses a template for the relevant records.',
      ],
      [
        'Use predictable rules',
        'I used explicit routing tables for supported cities and BM25 to find relevant references in a local SQLite collection. This path runs without an external language model.',
      ],
      [
        'Leave gaps visible',
        'When an officer or address is unknown, the draft contains an explicit placeholder. The applicant reviews it before filing.',
      ],
    ],
  },
]
const jobs = [
  [
    'Uncia Technologies',
    'AI Developer',
    'Nov 2026 – Present',
    'I build Pulse to automate internal workflows. I demo changes to leadership every day, then use their feedback to decide what ships on Friday.',
  ],
  [
    'Jan Elaaj',
    'AI Engineer',
    'Dec 2024 – Jul 2025',
    'I used BioClinicalBERT for symptom extraction and built a retrieval pipeline with Pinecone to bring context from previous sessions into conversations.',
  ],
  [
    'Qapp.ai',
    'AI Engineer Intern',
    'Jun – Sep 2024',
    'I built a drag-and-drop editor for connecting language models to tools, APIs for video interviews and a way to deploy Llama and Mistral from the browser.',
  ],
]
export { projects, jobs, github, mail }

export const publications = [
  {
    title: 'The Impact of AI Educational Tools on Cognitive Processes: A Systematic Review',
    venue: 'IEEE · IC-SIT 2026',
    label: 'AI in education',
    text: 'When does an AI tutor help someone think? We reviewed 25 studies on critical thinking, self-assessment and problem-solving. Guided practice helped students reason through problems. Unrestricted use could undermine critical thinking.',
    url: 'https://ieeexplore.ieee.org/document/11735829',
    action: 'Read on IEEE Xplore',
    award: 'https://ic-sit.in/best-paper/',
  },
  {
    title: 'Beyond words: Multimodal approach to teletherapy using eye gaze and facial expressions',
    venue: 'CRC Press · Book chapter',
    label: 'Teletherapy',
    text: 'What gets lost when therapy moves to a video call? We combined gaze tracking and facial expression recognition to study nonverbal cues that a transcript misses.',
    url: 'https://doi.org/10.1201/9781003731689-3',
    action: 'Read the chapter',
  },
]

// The expanded timeline follows the supplied CVs. Keep the short versions
// above for the profile drawer and the role titles for the 3D card file.
export const workHistory = [
  {
    title: 'From a daily demo to a Friday release',
    focus: 'Pulse · Internal automation',
    steps: ['Brief', 'Demo', 'Release'],
    summary:
      'I build Pulse, an AI system that automates internal work at Uncia. I work directly with leadership to decide which steps to automate and what to ship.',
    notes: [
      [
        'Build the workflow',
        'I turn requirements from leadership into working features for Pulse. Automating the internal steps has cut weeks from the time needed to deliver projects to clients.',
      ],
      [
        'Test the idea every day',
        'I run a short demo each day so people can see a proposed workflow in action. Their feedback shapes the next iteration.',
      ],
      [
        'Release on Friday',
        'By the end of the week, the team has seen the feature evolve. I ship the changes in our Friday release.',
      ],
    ],
  },
  {
    title: 'Giving conversations a memory',
    focus: 'BioClinicalBERT · Gemini · Pinecone',
    steps: ['Symptoms', 'Dialogue', 'Recall'],
    summary:
      'I built a mental health conversation system. BioClinicalBERT extracted symptoms from text, and Gemini used those signals to guide follow-up questions.',
    notes: [
      [
        'Identify symptoms',
        'I used BioClinicalBERT to identify symptoms in a conversation. This gave the next stage structured information alongside the original text.',
      ],
      [
        'Carry the conversation forward',
        'I integrated Gemini 2.0 Flash for multi-turn dialogue and to generate hypotheses from the extracted symptoms.',
      ],
      [
        'Recall earlier sessions',
        'I designed a retrieval pipeline in Pinecone. It brought relevant details from previous sessions back into the conversation.',
      ],
    ],
  },
  {
    title: 'Building agents on a canvas',
    focus: 'Visual editor · Video APIs · Open models',
    steps: ['Connect', 'Run', 'Deploy'],
    summary:
      'I built a drag-and-drop editor that let people connect language models to tools. I also worked on video interview APIs and model deployment in the browser.',
    notes: [
      [
        'Connect the components',
        'I designed a visual workflow editor for orchestrating language models. The drag-and-drop approach reduced the time it took to build an agent by 90%.',
      ],
      [
        'Run a video interview',
        'I built APIs for automated video analysis and pipelines that conducted interviews using AI.',
      ],
      [
        'Deploy from a browser',
        'I built a frontend for deploying Llama 3.1 and Mistral. People could work with open models without needing to set up the deployment themselves.',
      ],
    ],
  },
]
