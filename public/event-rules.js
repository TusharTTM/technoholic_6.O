/*
 * Technoholic 6.0 — official event rulebooks.
 *
 * This file is the single source of truth for the published rules. It is a
 * classic script (not a module) so that the Vite site, the standalone
 * registration chat in public/ and the tests can all read the same data:
 *
 *   window.TECHNOHOLIC_EVENT_RULES  — the rulebooks, transcribed from the PDFs
 *   window.TECHNOHOLIC_RULES_SEARCH — plain-language lookup over those rules
 *
 * Edit only this file when the organisers issue a revised rulebook. Keep every
 * line faithful to the signed document; do not add rules that were not issued.
 */
(function (window) {
  'use strict';

  var THEME = {
    name: 'SANKALP',
    tagline: 'Recode the future, Rebuild the planet.',
  };

  /*
   * Registration event ⇄ rulebook mapping. This is the bot's config: one row
   * per competition, in registration order. `ruleId` is the key the site and
   * the chat use, `shortName` is the printed event name from the rulebook and
   * `buttonLabel` is what the registration chat shows and accepts.
   */
  var CONFIG = [
    {
      event: 'Devibes AI',
      ruleId: 'devibes-ai',
      shortName: 'Vibe coding',
      buttonLabel: 'Devibes AI · Vibe coding',
      rulebook: 'Vibe Coding Competition',
      file: 'RulebookofVibecodingg.pdf',
      asks: ['vibe coding', 'vibecoding', 'vibe', 'devibe', 'devibes', 'devibes ai', 'ai agent'],
    },
    {
      event: 'Prompt4Planet',
      ruleId: 'prompt4planet',
      shortName: 'Poster · AI image',
      buttonLabel: 'Prompt4Planet · Poster',
      rulebook: 'AI Image Generation Competition',
      file: 'Rule for poster event.pdf',
      asks: ['poster', 'poster event', 'poster making', 'prompt for planet', 'prompt4planet', 'ai image generation'],
    },
    {
      event: 'EcoHype',
      ruleId: 'ecohype',
      shortName: 'Reel making',
      buttonLabel: 'EcoHype · Reel',
      rulebook: 'Reel Making Competition',
      file: 'Rule book for reel event.pdf',
      asks: ['reel', 'reel event', 'reel making', 'reel making competition', 'ecohype', 'eco hype'],
    },
    {
      event: 'Project Expo',
      ruleId: 'project-expo',
      shortName: 'Project Expo',
      buttonLabel: 'Project Expo',
      rulebook: 'Project Expo — 3 Minute Presentation',
      file: 'Project_Expo_Rules_and_Regulations_3_Minute_Presentation-1.pdf',
      asks: ['project expo', 'expo', 'project', 'project presentation', '3 minute presentation', 'three minute presentation'],
    },
  ];

  var EVENTS = [
    {
      id: 'devibes-ai',
      name: 'Devibes AI',
      shortName: 'Vibe coding',
      buttonLabel: 'Devibes AI · Vibe coding',
      aliases: ['vibe coding', 'vibe coding competition', 'devibes', 'devibes ai', 'coding', 'ai agent', 'ai agents'],
      rulesTitle: 'Vibe Coding Competition',
      summary:
        'An individual one-hour competition. Build a working AI agent with AI-powered coding tools, using at least three prompts, around a social cause.',
      meta: [
        { label: 'Date', value: '19 December 2026' },
        { label: 'Starting time', value: '2:00 PM' },
        { label: 'Duration', value: '1 hour' },
        { label: 'Participation', value: 'Individual — 1 participant per entry' },
        { label: 'Approved tool', value: 'Google Gemini only' },
      ],
      sections: [
        {
          id: 'participation',
          title: 'Participation rules',
          lines: [
            'Each participant must work individually.',
            'Team participation is not allowed.',
            'Participants must complete their AI Agents within the given time.',
          ],
        },
        {
          id: 'vibe-coding',
          title: 'Vibe coding rules',
          lines: [
            'Participants must use AI-powered coding tools to create their AI Agents.',
            'Prompt requirement: participants must build and refine their AI Agent using a minimum of 3 prompts.',
            'Participants can build websites, web applications, chatbots or other digital AI Agents.',
            'Participants should use clear and effective prompts to guide the AI.',
            'AI Agents should be functional, creative and useful.',
            'Participants must understand the basic purpose and working of their AI Agents.',
            "Copying another participant's AI Agent is strictly prohibited.",
          ],
        },
        {
          id: 'tools',
          title: 'Tools',
          lines: [
            'Participants must only use Google Gemini to build their AI Agents.',
            'Only organiser-approved tools and platforms may be used.',
            'Participants must not use unauthorised external assistance.',
            'Participants must report technical problems to the organiser.',
          ],
        },
        {
          id: 'project',
          title: 'Project requirements',
          lines: [
            'Core focus and theme: participants must build an AI Agent or digital solution centred around a clear purpose and social cause.',
            'Complete functionality: all features and functionalities within the AI Agent must be actively working — no broken links or non-functional placeholders.',
            'UI/UX and purpose alignment: the interface and user experience must directly align with the core purpose of the AI Agent.',
            "Essential system modules: depending on the theme, the application should incorporate practical features such as notifications, dashboards, alerts, reporting and data saving.",
            'AI Agents must demonstrate the effective use of AI-powered coding.',
            'The interface should be simple, intuitive and user-friendly.',
            'Creativity, originality and end-to-end functionality will be strongly encouraged.',
            'Participants must complete their AI Agents within the one-hour time limit.',
          ],
        },
        {
          id: 'submission',
          title: 'Submission rules',
          lines: [
            'Participants must submit their AI Agents before the deadline.',
            'Participants should provide the AI Agent link or demonstrate the working AI Agent, along with proof of their prompt history (minimum 3 prompts), as instructed.',
            'Late submissions may be disqualified.',
            'Participants should be ready to briefly explain their AI Agents and their purpose.',
          ],
        },
        {
          id: 'general',
          title: 'General rules',
          lines: [
            'Maintain discipline throughout the competition.',
            'Follow the instructions of the event coordinator.',
            'Do not create harmful, misleading or inappropriate content.',
            'Respect other participants and their work.',
            "The organiser's decision will be final.",
          ],
        },
      ],
      notes: [
        'Approved tools: Google Gemini only (further instructions to be announced by the organiser).',
        'The organiser will announce the approved tools, exact submission format and judging criteria before the competition.',
      ],
    },
    {
      id: 'prompt4planet',
      name: 'Prompt4Planet',
      shortName: 'Poster · AI image',
      buttonLabel: 'Prompt4Planet · Poster',
      aliases: ['prompt4planet', 'prompt 4 planet', 'poster', 'poster making', 'poster competition', 'ai image generation', 'image generation', 'image', 'sankalp'],
      rulesTitle: 'AI Image Generation Competition',
      summary:
        'A prompt-writing and one-shot image generation competition under the theme SANKALP. The platform and theme are announced on the spot, and every participant gets exactly one generation attempt.',
      meta: [
        { label: 'Platform and theme', value: 'Announced on the spot' },
        { label: 'Prompt writing', value: '15 minutes, handwritten, on paper' },
        { label: 'Generation attempts', value: 'One — no editing or regeneration' },
        { label: 'Image ratio', value: '3:4 portrait, professional poster format' },
        { label: 'File name', value: 'Name_RegistrationNo_EventIDNo (example: Rahul_12345_EVT01)' },
      ],
      sections: [
        {
          id: 'seating',
          title: 'Seating arrangement',
          lines: [
            'Seats will not be assigned. Participants may sit anywhere they wish.',
          ],
        },
        {
          id: 'platform',
          title: 'AI platform and theme',
          lines: [
            'The AI platform and competition theme will be announced on the spot.',
            'Participants must use their own Gmail or email accounts.',
          ],
        },
        {
          id: 'prompts',
          title: 'Prompt writing',
          lines: [
            '15 minutes will be given to write the prompt on paper.',
            'Prompts must be written independently and submitted before using the computer.',
            'No changes will be allowed after submission.',
          ],
        },
        {
          id: 'generation',
          title: 'One-time image generation',
          lines: [
            'Only ONE attempt to generate the final image is permitted.',
            'Editing, regeneration or modification is strictly prohibited.',
          ],
        },
        {
          id: 'no-ai',
          title: 'No AI assistance',
          lines: [
            'Using ChatGPT, Gemini or any other AI tool for prompt writing is strictly prohibited.',
            'The typed prompt must exactly match the handwritten prompt.',
          ],
        },
        {
          id: 'naming',
          title: 'File naming',
          lines: [
            'Save the final image using the format Name_RegistrationNo_EventIDNo.',
            'Example: Rahul_12345_EVT01',
          ],
        },
        {
          id: 'image',
          title: 'Image requirements',
          lines: [
            'Aspect ratio: 3:4 (portrait).',
            'The image must follow a professional poster format.',
          ],
        },
        {
          id: 'time',
          title: 'Time and submission',
          lines: [
            'Complete and submit the image within the given time limit.',
            'Ensure that the final image is saved correctly.',
          ],
        },
        {
          id: 'general',
          title: 'General rules',
          lines: [
            'No external assistance or unauthorised resources are permitted.',
            'Participants must maintain discipline and follow all instructions.',
            'Any violation of the rules may result in disqualification.',
            "The organisers' decision will be final.",
          ],
        },
      ],
      notes: ['Think creatively. Write precisely. Generate brilliantly.'],
    },
    {
      id: 'ecohype',
      name: 'EcoHype',
      shortName: 'Reel making',
      buttonLabel: 'EcoHype · Reel',
      aliases: ['ecohype', 'eco hype', 'reel', 'reel making', 'reel making competition', 'video', 'short video'],
      rulesTitle: 'Reel Making Competition',
      summary:
        'Create an original 30–50 second reel on the topic allotted by the organisers, within 30 minutes, using only approved websites, AI platforms and editing tools.',
      meta: [
        { label: 'Planning and making time', value: '30 minutes — the timer starts when the topic is allotted' },
        { label: 'Reel length', value: '30–50 seconds' },
        { label: 'File format', value: 'MP4' },
        { label: 'File name', value: 'RegistrationNo_CollegeName' },
        { label: 'Prompt attempts', value: 'Maximum 3 attempts, keeping the original prompt as the base' },
      ],
      sections: [
        {
          id: 'seating',
          title: 'Seating arrangement',
          lines: [
            'Participants may occupy any available computer in the IT lab.',
            'Every participant must be seated before the competition begins and must use only that system throughout.',
          ],
        },
        {
          id: 'topic',
          title: 'Topic allotment',
          lines: [
            'The organisers will allot a topic to each participant.',
            'The reel must be based strictly on the allotted topic. Changing or exchanging the topic is not permitted.',
          ],
        },
        {
          id: 'tools',
          title: 'Approved websites and tools',
          lines: [
            'Participants must use only the websites, AI platforms and editing tools approved by the organisers.',
            'The approved list will be shared before the competition. Use of any other tool is strictly prohibited.',
          ],
        },
        {
          id: 'duration',
          title: 'Competition duration',
          lines: [
            'Participants will have 30 minutes to plan, create, edit and submit the reel.',
            'The timer starts when the topic is allotted. All work must be completed within this time.',
          ],
        },
        {
          id: 'reel-length',
          title: 'Reel duration',
          lines: [
            'The final reel must be 30–50 seconds long.',
            'Reels outside this duration are liable to a penalty or disqualification.',
          ],
        },
        {
          id: 'content',
          title: 'Content and theme',
          lines: [
            'The reel must strictly match the allotted topic and the theme SANKALP: "Recode the future, Rebuild the planet."',
            'Participants must make their reel related to the theme.',
            "Storytelling, animation, AI-generated visuals, text, voiceovers, transitions and background music may be used only through approved tools.",
          ],
        },
        {
          id: 'prompts',
          title: 'Prompt attempts and restrictions',
          lines: [
            'Participants may make a maximum of 3 attempts to create or improve the prompt.',
            'The original prompt must not be completely changed or replaced; only improvements or small changes to the first submitted prompt are allowed.',
            'The original prompt must remain the basis for all three attempts.',
          ],
        },
        {
          id: 'originality',
          title: 'Originality of content',
          lines: [
            'Participants must create their own idea and creative approach.',
            "Copying another participant's reel, or submitting a complete pre-made reel or work prepared before the competition, is strictly prohibited.",
          ],
        },
        {
          id: 'ai-prompts',
          title: 'AI-generated prompts',
          lines: [
            'All prompts must be written by the participant during the competition.',
            'Using AI tools to create, write, rewrite or improve prompts is strictly prohibited.',
          ],
        },
        {
          id: 'submission',
          title: 'Final submission',
          lines: [
            'Participants must submit one final reel before the deadline, using the method announced by the organisers.',
            'The reel cannot be edited or replaced after submission.',
          ],
        },
        {
          id: 'file',
          title: 'File format and naming',
          lines: [
            'The final reel must be submitted in MP4 format.',
            'The file must be saved as RegistrationNo_CollegeName.',
            'Participants must ensure that the file is saved correctly and can be played.',
          ],
        },
        {
          id: 'evaluation',
          title: 'Evaluation criteria',
          lines: [
            'Each reel will be assessed by the judges on the following criteria.',
            'Creativity and originality.',
            'Relevance to the topic.',
            'Understanding of sustainable development.',
            'Clarity of message.',
            'Storytelling and engagement.',
            'Visual presentation.',
            'Editing and flow.',
            'Audio quality.',
            'Effective use of approved tools.',
            'Overall impact.',
            'Technical quality and specifications.',
          ],
        },
        {
          id: 'conduct',
          title: 'Appropriate content and conduct',
          lines: [
            'The reel must be respectful and suitable for a college competition. Its message must encourage awareness and responsible action.',
            'Participants must behave respectfully and maintain discipline throughout the competition.',
            'Instructions from the event coordinators, volunteers and judges must be followed strictly.',
          ],
        },
        {
          id: 'technical',
          title: 'Technical difficulties',
          lines: [
            'In case of a technical problem, the participant must inform the assigned coordinator immediately.',
            'Changing the computer, account or workstation without permission is not allowed.',
            'Any extra time for a verified technical issue will be decided by the organisers.',
          ],
        },
        {
          id: 'prohibited',
          title: 'Prohibited activities',
          lines: [
            'These activities are strictly prohibited.',
            'Using websites, apps, software, online resources or editing tools that have not been approved by the organisers.',
            'Changing or exchanging the topic given by the organisers.',
            "Copying another participant's work, using a complete pre-made reel or submitting work prepared before the competition.",
            'Using AI tools to create, write, rewrite or improve prompts.',
            'Getting help from, or giving help to, another participant or any outside person while making the reel.',
            "Using mobile phones, messaging apps, personal storage devices or pre-prepared media without the organisers' permission.",
            'Changing your assigned computer, account or workstation without permission.',
            'Creating or submitting offensive, discriminatory, misleading or otherwise inappropriate content.',
          ],
        },
      ],
      notes: ['Make every frame count. Inspire sustainable change.'],
    },
    {
      id: 'project-expo',
      name: 'Project Expo',
      shortName: 'Project Expo',
      buttonLabel: 'Project Expo',
      aliases: ['project expo', 'expo', 'project', 'project presentation', '3 minute presentation', 'three minute presentation'],
      rulesTitle: 'Project Expo — 3 Minute Presentation',
      summary:
        'Showcase an innovative project inspired by SANKALP — "Recode the future, Rebuild the planet." Teams of 1 to 4 members present a working model, prototype, application or practical concept in 3 minutes.',
      meta: [
        { label: 'Date', value: '19 December 2026' },
        { label: 'Venue', value: 'KBP College, Thane' },
        { label: 'Team size', value: '1 to 4 members, including the Team Head' },
        { label: 'Presentation time', value: '3 minutes per team' },
        { label: 'Submission', value: 'PPT presentation mandatory · demo video optional' },
        { label: 'Theme', value: 'SANKALP — "Recode the future, Rebuild the planet."' },
      ],
      sections: [
        {
          id: 'participation',
          title: 'Team participation',
          lines: [
            'Each team may consist of 1 to 4 members.',
            'All team members must be registered for the event and should contribute to the project.',
            'Only registered team members may present or answer questions about the project.',
            'Participants must follow the instructions of the event coordinators and remain at their assigned stall or display area during the event, except when permitted.',
          ],
        },
        {
          id: 'theme',
          title: 'Project theme and eligibility',
          lines: [
            'Projects must align with the SANKALP theme and address an environmental or sustainability-related problem, such as pollution, climate action, waste management, biodiversity, conservation, clean energy, water management, or sustainable living.',
            'Projects may be working models, prototypes, software applications, AI-based solutions, automation systems, or well-developed technical concepts.',
            'Projects should address a clear problem, need, or practical use case.',
            'The project title, objective, and core functionality must be clearly explained.',
            'Projects combining multiple domains are welcome, provided the contribution of each technology is explained.',
          ],
        },
        {
          id: 'requirements',
          title: 'Project requirements',
          lines: [
            'A working demonstration or functional prototype is strongly preferred and may strengthen evaluation.',
            'Participants must ensure that the main features demonstrated are functional and that there are no broken links or non-functional placeholders presented as completed features.',
            'The user interface, model design, or physical setup should be suitable for the project’s purpose and easy to understand.',
            'Participants must explain the basic working principle, technologies used, and the role of GenAI, IoT, or automation in the project.',
            'Any AI-generated content, data, or assistance used in the project must be represented honestly. Participants must not make false claims about capabilities, accuracy, or results.',
            'Projects must be original. Reusing open-source components or references is allowed where appropriate, but their use must be acknowledged and the team’s own contribution must be clear.',
          ],
        },
        {
          id: 'presentation',
          title: 'Presentation and demonstration',
          lines: [
            'Each team will receive only 3 minutes to present the project.',
            'The presentation must be concise and cover the problem statement, objective, proposed solution, technologies or components used, working demonstration, and environmental relevance.',
            'The presentation should cover the problem statement, objective, proposed solution, technology or components used, working demonstration, and practical application.',
            'All team members should be prepared to explain their contribution and answer questions from the judges.',
            'Participants must keep the demonstration ready and avoid unnecessary setup delays.',
            'Judges may ask questions about the design, code, data, hardware, limitations, and future improvements.',
          ],
        },
        {
          id: 'submission',
          title: 'Submission components',
          lines: [
            'A PowerPoint presentation (PPT) is mandatory for every team.',
            'Source code or relevant project files must be provided where applicable and as instructed by the organisers.',
            'Dataset, API, library, or external resource references must be included where applicable.',
            'A demo video is optional but recommended, especially for projects that require internet access, remote services, or a setup that may be difficult to reproduce at the venue.',
            'A project poster should be prepared and displayed if required by the organisers.',
            'Teams must submit all required materials before the announced deadline and in the format specified by the organisers.',
          ],
        },
        {
          id: 'judging',
          title: 'Judging criteria',
          lines: [
            'Innovation and originality of the idea.',
            'Effective and meaningful use of GenAI, IoT, or Automation.',
            'Practical applicability and relevance to a real-world problem.',
            'Functionality and quality of the working demonstration.',
            'Technical understanding and implementation.',
            'Clarity of explanation and presentation.',
            'Creativity, design, and user-friendliness.',
            'Quality of the prototype, model, or application and its potential impact.',
          ],
        },
        {
          id: 'disqualification',
          title: 'Disqualification criteria',
          lines: [
            'Plagiarism, copying another team’s project, or presenting another person’s work as the team’s own.',
            'Use or presentation of harmful, unsafe, biased, unethical, or inappropriate content or functionality.',
            'Misrepresentation of the project’s working status, results, data, AI capabilities, or team contribution.',
            'Violation of event instructions, unauthorised assistance, or deliberate disruption of other participants.',
            'Failure to comply with safety requirements or repeated refusal to follow the instructions of the organisers.',
          ],
        },
        {
          id: 'technical',
          title: 'Technical setup and requirements',
          lines: [
            'Teams should bring their own laptop or required computing device, charger, and any necessary accessories.',
            'Teams using hardware or IoT models should bring all required sensors, controllers, cables, power supplies, and backup components.',
            'Bring an extension board or power strip if required; use it safely and only with organiser approval.',
            'Ensure all devices are fully charged or can be connected to power.',
            'Ensure required software, drivers, browsers, datasets, and project files are installed or available before the event.',
            'If the project requires internet access, ensure that it can operate with the available connection and prepare an offline or recorded backup where possible.',
            'Participants are responsible for the safe handling of their equipment and for keeping their setup organised.',
          ],
        },
        {
          id: 'safety',
          title: 'Safety and responsible technology',
          lines: [
            'All hardware must be safe to operate and must not expose participants or visitors to electrical, mechanical, chemical, heat, laser, UV, or other hazards.',
            'High-voltage equipment, open flames, hazardous chemicals, sharp components, or potentially dangerous demonstrations are not permitted without prior written approval and appropriate safety measures.',
            'Do not collect personal information from visitors or use cameras, microphones, or sensors to record people without appropriate permission.',
            'Projects must respect privacy, security, accessibility, and responsible use of technology.',
            'The organisers may stop or restrict any demonstration considered unsafe or unsuitable.',
          ],
        },
        {
          id: 'conduct',
          title: 'General rules and conduct',
          lines: [
            'Maintain discipline and professional conduct throughout the event.',
            'Respect judges, coordinators, volunteers, other teams, and their projects.',
            'Do not interfere with another team’s equipment, display, or presentation.',
            'Keep the assigned area clean and return borrowed equipment as instructed.',
            'Follow all announcements and instructions issued by the organisers.',
            'The organisers’ decision regarding judging, rules, and event-related disputes will be final and binding.',
          ],
        },
      ],
      notes: [
        'Before the event: test the complete project and presentation in advance, and keep a backup of the PPT, source code, dataset, and project files on a USB drive or cloud storage.',
        'Export and finalise the files at least 30 minutes before the submission deadline, where possible, and use the exact file-naming format announced by the organisers.',
        'Check that demo videos play correctly and that shared links are accessible.',
      ],
    },
  ];

  /*
   * Plain-language lookup. A visitor can ask "how long should the reel be?",
   * "which tool is allowed for vibe coding" or "what is the file name for the
   * poster" and get the rulebook lines that answer it.
   *
   * Matching is deliberately conservative: a query word only counts when it
   * appears as a whole word in a rule line, its section heading or the event
   * name, so short words such as "ai" or "3d" cannot match inside "said" or
   * "3d12". Synonyms fold the words people actually type ("time", "duration",
   * "deadline") onto the rulebook's words, and a stem fallback matches word
   * beginnings in both directions ("submit" finds "submission").
   */
  var STOP_WORDS = {};
  ('a an and any are as at be been being but by can could do does did for from had has have how i if in into is it its me my no nor not of on or our should so some than that the their them then there these they this those to was we were what when where which who why will with would you your about get got tell give need must one two participants participant also only all rules rule guidelines guideline follow following maintain').split(/\s+/).forEach(function (word) {
    if (word) STOP_WORDS[word] = true;
  });

  var SYNONYMS = {
    when: 'date',
    schedule: 'date',
    scheduled: 'date',
    timing: 'duration',
    time: 'duration',
    times: 'duration',
    long: 'duration',
    length: 'duration',
    lengths: 'duration',
    minute: 'duration',
    minutes: 'duration',
    second: 'duration',
    seconds: 'duration',
    hour: 'duration',
    hours: 'duration',
    deadline: 'submission',
    submit: 'submission',
    uploaded: 'submission',
    upload: 'submission',
    late: 'submission',
    marks: 'evaluation',
    mark: 'evaluation',
    judging: 'evaluation',
    judges: 'evaluation',
    judged: 'evaluation',
    score: 'evaluation',
    scoring: 'evaluation',
    rank: 'evaluation',
    prize: 'evaluation',
    markss: 'evaluation',
    team: 'team',
    teams: 'team',
    group: 'team',
    members: 'members',
    teammate: 'members',
    teammates: 'members',
    solo: 'individual',
    alone: 'individual',
    single: 'individual',
    eligibility: 'participation',
    eligible: 'participation',
    tool: 'tools',
    tool: 'tools',
    software: 'tools',
    apps: 'apps',
    app: 'apps',
    chrome: 'tools',
    filename: 'naming',
    filenames: 'naming',
    saved: 'saved',
    rename: 'naming',
    title: 'naming',
    banned: 'prohibited',
    forbidden: 'prohibited',
    disallowed: 'prohibited',
    cheat: 'prohibited',
    cheating: 'prohibited',
    disqualified: 'prohibited',
    disqualification: 'prohibited',
    allowed: 'permitted',
    allow: 'permitted',
    permit: 'permitted',
    use: 'use',
    used: 'use',
    using: 'use',
    ratio: 'ratio',
    resolution: 'ratio',
    size: 'ratio',
    format: 'format',
    mp4: 'format',
    video: 'reel',
    videos: 'reel',
    poster: 'poster',
    image: 'image',
    images: 'image',
    picture: 'image',
    prompt: 'prompt',
    prompts: 'prompt',
    theme: 'theme',
    topic: 'topic',
  };

  function normaliseLine(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function foldWord(word) {
    if (word.length > 3 && word.slice(-1) === 's' && word.slice(-2) !== 'ss') return word.slice(0, -1);
    return word;
  }

  function tokens(query) {
    var raw = normaliseLine(query).split(' '), seen = {}, out = [];
    raw.forEach(function (word) {
      if (!word) return;
      var synonym = SYNONYMS[word];
      if (!synonym && STOP_WORDS[word]) return;
      var token = foldWord(synonym || word);
      var shortest = /^[0-9]+$/.test(token) ? 1 : 2;
      if (STOP_WORDS[token] || token.length < shortest || seen[token]) return;
      seen[token] = true;
      out.push(token);
    });
    return out;
  }

  // Whole-word match with a one-way stem fallback: "submit" matches
  // "submission", "reel" matches "reels", but "ai" never matches "said".
  function hasWord(haystackWords, token) {
    for (var i = 0; i < haystackWords.length; i += 1) {
      var word = haystackWords[i];
      if (word === token) return true;
      if (token.length >= 4 && word.indexOf(token) === 0) return true;
      if (word.length >= 4 && token.indexOf(word) === 0) return true;
    }
    return false;
  }

  function countHits(haystackWords, queryTokens) {
    var hits = 0;
    queryTokens.forEach(function (token) {
      if (hasWord(haystackWords, token)) hits += 1;
    });
    return hits;
  }

  function wordsOf(text) {
    var normalised = normaliseLine(text);
    return normalised ? normalised.split(' ') : [];
  }

  function matchesEventName(event, query) {
    var normalised = ' ' + normaliseLine(query) + ' ';
    var names = [event.name, event.rulesTitle].concat(event.aliases || []);
    return names.some(function (name) {
      var candidate = normaliseLine(name);
      return candidate && normalised.indexOf(' ' + candidate + ' ') !== -1;
    });
  }

  function sectionSearch(query, limit) {
    var queryTokens = tokens(query);
    var max = typeof limit === 'number' && limit > 0 ? limit : 4;
    if (!queryTokens.length) return [];

    var scoped = EVENTS.filter(function (event) {
      return matchesEventName(event, query);
    });
    var pool = scoped.length ? scoped : EVENTS;
    var results = [];

    pool.forEach(function (event) {
      var eventWords = wordsOf(event.name + ' ' + event.rulesTitle);
      var sections = (event.meta || []).length
        ? [{ id: 'details', title: 'Event details', lines: event.meta.map(function (item) { return item.label + ': ' + item.value; }) }].concat(event.sections)
        : event.sections;
      sections.forEach(function (section) {
        var sectionWords = wordsOf(section.title);
        section.lines.forEach(function (line) {
          var lineWords = wordsOf(line);
          var lineHits = countHits(lineWords, queryTokens);
          if (!lineHits) return;
          // Event details (date, time, duration, participation) answer the most
          // common questions, so they get a small, explicit boost.
          var score = 3 * lineHits + countHits(sectionWords, queryTokens) + countHits(eventWords, queryTokens) + (section.id === 'details' ? 2 : 0);
          results.push({
            score: score,
            eventId: event.id,
            eventName: event.name,
            rulesTitle: event.rulesTitle,
            sectionId: section.id,
            sectionTitle: section.title,
            line: line,
          });
        });
      });
    });

    results.sort(function (a, b) {
      return b.score - a.score;
    });

    var seen = {}, unique = [];
    results.forEach(function (result) {
      var key = result.eventId + '|' + result.line;
      if (seen[key]) return;
      seen[key] = true;
      unique.push(result);
    });
    return unique.slice(0, max);
  }

  function ruleLines(event) {
    var lines = [];
    event.sections.forEach(function (section) {
      section.lines.forEach(function (line) {
        lines.push(line);
      });
    });
    return lines;
  }

  /*
   * Resolve anything a student might call an event to its rulebook: the event
   * name ("Prompt4Planet"), the printed rulebook name ("AI Image Generation
   * Competition"), the short form ("poster", "reel", "vibe coding") or the
   * chat button label ("EcoHype · Reel").
   */
  function namesFor(event) {
    var config = CONFIG.filter(function (row) {
      return row.ruleId === event.id;
    })[0];
    var names = [event.id, event.name, event.rulesTitle, event.shortName, event.buttonLabel];
    if (config) names = names.concat([config.event, config.rulebook, config.shortName, config.buttonLabel], config.asks || []);
    return names.concat(event.aliases || []).filter(Boolean);
  }

  function find(id) {
    var wanted = normaliseLine(id);
    if (!wanted) return null;
    return EVENTS.filter(function (event) {
      return namesFor(event).some(function (name) {
        return normaliseLine(name) === wanted;
      });
    })[0] || null;
  }

  window.TECHNOHOLIC_EVENT_RULES = {
    theme: THEME,
    config: CONFIG,
    events: EVENTS,
    find: find,
    namesFor: namesFor,
    allRuleLines: ruleLines,
    normaliseLine: normaliseLine,
  };

  window.TECHNOHOLIC_RULES_SEARCH = sectionSearch;
})(window);
