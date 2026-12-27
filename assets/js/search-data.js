// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-about",
    title: "About",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-reading",
          title: "Reading",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/reading/";
          },
        },{id: "nav-writing",
          title: "Writing",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/blog/";
          },
        },{id: "nav-projects",
          title: "Projects",
          description: "Explore Ara Khan’s work on AI coding agents, model evaluation and inference costs, alongside interactive art, data visualizations and talks.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/projects/";
          },
        },{id: "nav-resume",
          title: "Resume",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/cv/";
          },
        },{id: "nav-travel",
          title: "Travel",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/travel/";
          },
        },{id: "nav-photography",
          title: "Photography",
          description: "A full-bleed grid of photographs, grouped by project.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/photography/";
          },
        },{id: "nav-pixel-board",
          title: "Pixel Board",
          description: "collaborative pixel art, leave your mark",
          section: "Navigation",
          handler: () => {
            window.location.href = "/pixels/";
          },
        },{id: "post-career-advice-for-the-ai-world",
        
          title: "Career advice for the AI world",
        
        description: "Five pieces of career advice for a world where agents do the work.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2026/12/01/career-advice-for-the-ai-world.html";
          
        },
      },{id: "post-skiing",
        
          title: "Skiing",
        
        description: "How learning to ski taught me to love the discomfort of learning anything.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2026/06/19/skiing.html";
          
        },
      },{id: "post-art",
        
          title: "Art",
        
        description: "On graffiti, paintings, and why art might be our best defense against cynicism.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2026/06/19/art.html";
          
        },
      },{id: "post-the-gift-of-an-agonizing-limerence",
        
          title: "The gift of an agonizing limerence",
        
        description: "The gift of an agonizing limerence",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2026/04/26/limerance.html";
          
        },
      },{id: "post-to-my-future-son",
        
          title: "To My Future Son",
        
        description: "",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2026/01/21/son.html";
          
        },
      },{id: "post-lessons-from-traveling-to-30-countries",
        
          title: "Lessons from Traveling to 30 Countries",
        
        description: "Lessons from traveling to 30 countries",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2026/01/05/travelling.html";
          
        },
      },{id: "post-mountain-of-spirits",
        
          title: "Mountain of Spirits",
        
        description: "Finding transcendence on the slopes of Mont Tremblant",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2025/12/15/mountain-of-spirits.html";
          
        },
      },{id: "post-i-hope-it-happens-for-you",
        
          title: "I Hope It Happens For You",
        
        description: "On matchmaking, love, and the magic of bringing people together",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2025/08/10/i-hope-it-happens-for-you.html";
          
        },
      },{id: "post-messages-to-24-people-i-know",
        
          title: "Messages to 24 People I Know",
        
        description: "Anonymous letters to people who shaped my life",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2025/03/05/messages-to-24-people.html";
          
        },
      },{id: "post-with-or-without-you",
        
          title: "With or Without You",
        
        description: "Finding your tribe by seeking those who do weird shit with or without you",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2025/01/10/with-or-without-you.html";
          
        },
      },{id: "post-the-bike-trip-that-never-was",
        
          title: "The Bike Trip that Never Was",
        
        description: "Choosing between a cross-continental bike trip and building AGI",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2024/12/20/bike-trip-that-never-was.html";
          
        },
      },{id: "post-faith-is-all-you-need",
        
          title: "Faith is All You Need",
        
        description: "Why belief in your work transforms everything",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2024/12/15/faith-is-all-you-need.html";
          
        },
      },{id: "post-on-looking-inwards",
        
          title: "On Looking Inwards",
        
        description: "",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/philosophy/2024/05/06/inwards.html";
          
        },
      },{id: "books-1984",
          title: '1984',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/1984.html";
            },},{id: "books-and-the-mountains-echoed",
          title: 'And the Mountains Echoed',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/and_the_mountains_echoed.html";
            },},{id: "books-born-to-run-a-hidden-tribe-superathletes-and-the-greatest-race-the-world-has-never-seen",
          title: 'Born to Run: A Hidden Tribe, Superathletes, and the Greatest Race the World...',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/born_to_run.html";
            },},{id: "books-cross-country-a-3-700-mile-run-to-explore-unseen-america",
          title: 'Cross Country: A 3,700-Mile Run to Explore Unseen America',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/cross_country.html";
            },},{id: "books-dignity-seeking-respect-in-back-row-america",
          title: 'Dignity: Seeking Respect in Back Row America',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/dignity.html";
            },},{id: "books-gravity-and-grace",
          title: 'Gravity and Grace',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/gravity_and_grace.html";
            },},{id: "books-into-the-wild",
          title: 'Into the Wild',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/into_the_wild.html";
            },},{id: "books-letters-to-a-young-poet",
          title: 'Letters to a Young Poet',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/letters_to_a_young_poet.html";
            },},{id: "books-love-in-the-void-where-god-finds-us",
          title: 'Love in the Void: Where God Finds Us',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/love_in_the_void.html";
            },},{id: "books-sovietistan-travels-in-turkmenistan-kazakhstan-tajikistan-kyrgyzstan-and-uzbekistan",
          title: 'Sovietistan: Travels in Turkmenistan, Kazakhstan, Tajikistan, Kyrgyzstan, and Uzbekistan',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/sovietistan.html";
            },},{id: "books-the-almanack-of-naval-ravikant-a-guide-to-wealth-and-happiness",
          title: 'The Almanack of Naval Ravikant: A Guide to Wealth and Happiness',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/the_almanack_of_naval_ravikant.html";
            },},{id: "books-the-bed-of-procrustes-philosophical-and-practical-aphorisms",
          title: 'The Bed of Procrustes: Philosophical and Practical Aphorisms',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/the_bed_of_procrustes.html";
            },},{id: "books-the-kite-runner",
          title: 'The Kite Runner',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/the_kite_runner.html";
            },},{id: "books-the-metamorphosis",
          title: 'The Metamorphosis',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/the_metamorphosis.html";
            },},{id: "books-the-stranger",
          title: 'The Stranger',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/the_stranger.html";
            },},{id: "news-i-have-joined-cline",
          title: 'I have joined Cline',
          description: "",
          section: "News",handler: () => {
              window.location.href = "/news/announcement_2.html";
            },},{id: "news-i-joined-replit-as-a-member-of-technical-staff-to-work-on-evals-and-inference-replit-acquired-cline-where-i-was-a-founding-engineer",
          title: 'I joined Replit as a Member of Technical Staff to work on evals...',
          description: "",
          section: "News",},{id: "projects-4mb-backyard",
          title: '4MB backyard',
          description: "We turned a real backyard into a tractor game for a $16 touchscreen.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/4mb-backyard/";
            },},{id: "projects-agentic-ai-writings",
          title: 'Agentic AI writings',
          description: "Essays and short posts on coding agents, self-hosted inference, model evaluation and AI safety.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/AgenticAi/";
            },},{id: "projects-cline-39-s-analog-art",
          title: 'Cline&amp;#39;s Analog Art',
          description: "On loneliness, soulfulness, and making beautiful things with your hands while building the future",
          section: "Projects",handler: () => {
              window.location.href = "/projects/ClineAnalogArt/";
            },},{id: "projects-a-practical-guide-to-hill-climbing",
          title: 'A Practical Guide to Hill Climbing',
          description: "Iterative improvement for AI coding agents",
          section: "Projects",handler: () => {
              window.location.href = "/projects/HillClimbing/";
            },},{id: "projects-an-ai-system-to-take-over-the-world",
          title: 'An AI system to take over the world',
          description: "What happens when an AI can copy itself across machines and there’s no single place to switch it off?",
          section: "Projects",handler: () => {
              window.location.href = "/projects/an-ai-system-to-take-over-the-world/";
            },},{id: "projects-aros",
          title: 'arOS',
          description: "my whole website, reimagined as a tiny desktop operating system. drag the windows around.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/arOS/";
            },},{id: "projects-white-shirt-project",
          title: 'White Shirt Project',
          description: "",
          section: "Projects",handler: () => {
              window.location.href = "/projects/communalArt/";
            },},{id: "projects-computer-use-field-notes",
          title: 'Computer Use Field Notes',
          description: "Eval runs to improve computer-use UX — OSWorld experiments on smaller screenshots, running task notes, and batched GUI actions, with every trace public.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/computerUseFieldNotes/";
            },},{id: "projects-deepseek-wins-imo-gold-on-12-cents",
          title: 'DeepSeek wins IMO Gold on 12 cents',
          description: "DeepSeek V4 Flash scored 30/42 on IMO 2026 in Cline, clearing the gold cutoff for $0.12 — about 140 times cheaper than Claude Fable 5.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/deepseek-wins-imo-gold-on-12-cents/";
            },},{id: "projects-priviledged-homelessness",
          title: 'Priviledged Homelessness',
          description: "",
          section: "Projects",handler: () => {
              window.location.href = "/projects/homelessness/";
            },},{id: "projects-if-we-could-just",
          title: 'If we could just',
          description: "An interactive boil-text experience. It opens with the &quot;you didn&#39;t know that&quot; confessions, then asks if we could just — pick a path (be lovers, be friends, stop talking) and watch it unravel phrase by phrase behind accreting frames, ending in a screen that keeps splitting into &quot;love you&quot;.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/ifWeCouldJust/";
            },},{id: "projects-the-math-of-llm-inference",
          title: 'The Math of LLM Inference',
          description: "How to save millions by self-hosting LLMs — the math of inference and the real dollars, grounded in production traffic.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/inferenceMath/";
            },},{id: "projects-llm-visualization",
          title: 'LLM Visualization',
          description: "A GPT drawn at full resolution — all 85,728 parameters, every activation, and a guided walkthrough from tokens to output probabilities. Runs the model live in your browser.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/llmVisualization/";
            },},{id: "projects-mathematics-of-love",
          title: 'Mathematics of Love',
          description: "",
          section: "Projects",handler: () => {
              window.location.href = "/projects/mathmaking/";
            },},{id: "projects-11-840-tps-on-a-single-gpu",
          title: '11,840 TPS on a single GPU',
          description: "Nearly doubling Nemotron throughput on one GB300, with interactive explainers for speculative decoding, scheduling, and self-tuning inference.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/nemotronInference/";
            },},{id: "projects-open-sourcing-my-health",
          title: 'Open-sourcing my health',
          description: "Eight years of my own health data, from genome to blood tests to sleep, drawn as three interactive pages, with a short film and the data behind each one.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/openHealth/";
            },},{id: "projects-open-sourcing-evals-for-open-weight-agents",
          title: 'Open-sourcing evals for open-weight agents',
          description: "The Hill Climber&#39;s Checklist for evaluating open-weight agents, with scores, tradeoffs, and public traces.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/open-weight-agent-evals/";
            },},{id: "projects-public-speaking",
          title: 'Public Speaking',
          description: "Talks and conference videos on AI agents, evals, and machine learning",
          section: "Projects",handler: () => {
              window.location.href = "/projects/publicSpeaking/";
            },},{id: "projects-the-reading-map",
          title: 'The Reading Map',
          description: "An interactive 3D galaxy of 10,000+ reading highlights, placed by meaning (sentence embeddings → 3D UMAP) and clustered into themes like love, money, fear, and writing. Rotate it, fly into it, hover a point to read the quote and where it&#39;s from, and click a theme to fly to it. Fast, self-contained, and mobile-friendly — with a banner back to the full quotes list and flashcards.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/readingMap/";
            },},{id: "projects-recursive-self-improvement-for-coding-agents",
          title: 'Recursive Self Improvement for Coding Agents',
          description: "How one prompt turned a 17-hour autonomous hill climb into an 88.8% state-of-the-art Terminal-Bench 2.1 score.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/recursiveSelfImprovement/";
            },},{id: "projects-my-room-scanned",
          title: 'My room, scanned',
          description: "iPhone LiDAR → interactive photoreal 3D room, LiteReality-style",
          section: "Projects",handler: () => {
              window.location.href = "/projects/roomLidar/";
            },},{id: "projects-using-tensorflow-in-ruby-with-tensorflow-rb",
          title: 'Using TensorFlow in Ruby with tensorflow.rb',
          description: "See how I used the tensorflow.rb gem to add tensors, build graphs with Protocol Buffers and classify images with Inception-v3 in Ruby.",
          section: "Projects",handler: () => {
              window.location.href = "/projects/rubyTensorflow/";
            },},{id: "projects-but-you-are-just-a-quot-content-creator-quot",
          title: 'But you are just a &amp;quot;content creator&amp;quot;',
          description: "",
          section: "Projects",handler: () => {
              window.location.href = "/projects/writers/";
            },},{
        id: 'social-cv',
        title: 'CV',
        section: 'Socials',
        handler: () => {
          window.open("/assets/pdf/arafat_khan_resume.pdf", "_blank");
        },
      },{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%61%72%61%66%61%74.%64%61.%6B%68%61%6E@%67%6D%61%69%6C.%63%6F%6D", "_blank");
        },
      },{
        id: 'social-github',
        title: 'GitHub',
        section: 'Socials',
        handler: () => {
          window.open("https://github.com/arafatkatze", "_blank");
        },
      },{
        id: 'social-instagram',
        title: 'Instagram',
        section: 'Socials',
        handler: () => {
          window.open("https://instagram.com/arafatkatze", "_blank");
        },
      },{
        id: 'social-linkedin',
        title: 'LinkedIn',
        section: 'Socials',
        handler: () => {
          window.open("https://www.linkedin.com/in/arafatkatze", "_blank");
        },
      },{
        id: 'social-rss',
        title: 'RSS Feed',
        section: 'Socials',
        handler: () => {
          window.open("/feed.xml", "_blank");
        },
      },{
        id: 'social-x',
        title: 'X',
        section: 'Socials',
        handler: () => {
          window.open("https://twitter.com/arafatkatze", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
