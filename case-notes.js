const caseNotes = {
  "taal": {
    "theme": "city",
    "ask": "Can staggered arrivals relieve peak pressure in Old Delhi?",
    "fact": [
      "Synthetic",
      "Validation setting"
    ],
    "figure": "Scenario model",
    "steps": [
      [
        "Set a baseline",
        "Choose an arrival pattern and compare its pressure on streets, transit and energy demand."
      ],
      [
        "Stagger arrivals",
        "Test changes in when people arrive. The browser interface sends scenarios to the Python simulation."
      ],
      [
        "Compare trade-offs",
        "Compare outcomes with resident safeguards and visitor responses in view."
      ]
    ]
  },
  "muskmelon": {
    "theme": "time",
    "ask": "How do you answer a question whose answer changed over time?",
    "fact": [
      "4th",
      "VibeWright, NSUT Oblivion ’26"
    ],
    "figure": "Temporal retrieval",
    "steps": [
      [
        "Ingest dated evidence",
        "Knowledge Commits preserve the source and its date."
      ],
      [
        "Choose a time lens",
        "Retrieve records for a requested period and compare claims across dates."
      ],
      [
        "Inspect receipts",
        "Answer Receipts surface the evidence the model used, with an explicit boundary around missing information."
      ]
    ]
  },
  "chiraag": {
    "theme": "map",
    "ask": "Can a map explain why one walking route has less exposure after dark?",
    "fact": [
      "72%",
      "Of 50 pilot journeys had a lower-exposure alternative"
    ],
    "figure": "Pilot inputs and routing",
    "steps": [
      [
        "Map the network",
        "The archived pilot includes 3,970 road segments and 7,120 mapped lamps."
      ],
      [
        "Score exposure",
        "Separate uncertain lighting from observed unlit gaps and weight segments accordingly."
      ],
      [
        "Bound the detour",
        "Compare paths under a detour constraint. The pilot found a median 136 m of unlit road avoided."
      ]
    ]
  },
  "dharti": {
    "theme": "system",
    "ask": "How can reviewers trace the evidence behind readiness decisions along a corridor?",
    "fact": [
      "Merged",
      "Upstream PR #34"
    ],
    "figure": "Evidence workflow",
    "steps": [
      [
        "Record evidence",
        "Organize acquisition records and submitted evidence by corridor segment."
      ],
      [
        "Review gates",
        "Check readiness requirements and surface where evidence is missing."
      ],
      [
        "Publish a trace",
        "The prototype records review decisions. December work integrated FastAPI, PostGIS, and frontend changes."
      ]
    ]
  },
  "grove-vcr": {
    "theme": "vision",
    "ask": "Does adding a question-guided crop help a model reason about a scene?",
    "fact": [
      "15% → 40%",
      "Joint accuracy on the 20-question internal holdout"
    ],
    "figure": "Inference sequence",
    "steps": [
      [
        "Ground the image",
        "Use a full frame and a crop focused on the objects referenced in the question."
      ],
      [
        "Lock an answer",
        "Choose an answer using constrained inference before ranking explanations."
      ],
      [
        "Rank rationales",
        "Compare provided rationales using a feature-based ranker. Answer accuracy on the same holdout rose from 60% to 80%."
      ]
    ]
  },
  "pramaanbot": {
    "theme": "system",
    "ask": "How do you keep a legal draft grounded in statutes and case facts?",
    "fact": [
      "Local vault",
      "Browser case workspace"
    ],
    "figure": "Case workflow",
    "steps": [
      [
        "Collect facts",
        "Store case material and separate it from statutory references."
      ],
      [
        "Retrieve sources",
        "Normalize Hinglish input and connect it with the relevant legal corpus."
      ],
      [
        "Draft and check",
        "Use the case and cited material to prepare structured drafts and review generated output."
      ]
    ]
  },
  "jeevanmesh": {
    "theme": "network",
    "ask": "How can a rescue swarm continue coordinating after losing network contact?",
    "fact": [
      "Simulation",
      "Deployment context"
    ],
    "figure": "Swarm coordination",
    "steps": [
      [
        "Assign roles",
        "Scout, rescue and relay agents coordinate without a permanent central leader."
      ],
      [
        "Explore incrementally",
        "BubbleNet search adapts coverage around promising areas."
      ],
      [
        "Carry evidence",
        "Store-carry-forward relays pass telemetry between disconnected groups as they move."
      ]
    ]
  },
  "chronosync": {
    "theme": "system",
    "ask": "Can timetables respect room and instructor constraints while staying editable?",
    "fact": [
      "Cancellable",
      "Browser solver"
    ],
    "figure": "Scheduling pipeline",
    "steps": [
      [
        "Load constraints",
        "Roles, rooms, classes and preferences define what the scheduler can place."
      ],
      [
        "Search and repair",
        "Greedy seeding and genetic search propose schedules. Repair and local refinement improve them."
      ],
      [
        "Review changes",
        "A cancellable browser worker supports experimentation, with workspace import and version comparisons."
      ]
    ]
  },
  "nyayabot": {
    "theme": "system",
    "ask": "What can a statutory assistant do while keeping its core workflow local?",
    "fact": [
      "8 tools",
      "ReAct workflow"
    ],
    "figure": "On-device case flow",
    "steps": [
      [
        "Find a statute",
        "Retrieve local text using an Act-to-Section index."
      ],
      [
        "Check grounding",
        "Citation checks and ShieldAI guardrails constrain drafted responses."
      ],
      [
        "Store the result",
        "SQLite transactions preserve case state during workflow actions."
      ]
    ]
  },
  "ghartak": {
    "theme": "map",
    "ask": "How can mobile map interactions support a clearer late-night route comparison?",
    "fact": [
      "Team project",
      "Map and mobile interface contributions"
    ],
    "figure": "Route comparison",
    "steps": [
      [
        "Choose a trip",
        "Compare alternatives by time, mode and available route features."
      ],
      [
        "Keep the map usable",
        "Viewport and theme behavior help keep route visibility consistent on mobile."
      ],
      [
        "Review context",
        "Mapped features and activity proxies contextualize the route comparison."
      ]
    ]
  },
  "oon-nirnay": {
    "theme": "city",
    "ask": "What evidence would justify the next investment in a small wool business?",
    "fact": [
      "Zonal round",
      "Women Who Master GenAI"
    ],
    "figure": "Decision card",
    "steps": [
      [
        "Describe the batch",
        "Capture costs, evidence from buyers and the producer’s constraints."
      ],
      [
        "Compare options",
        "Test raw sales, cleaned wool, yarn trials and collective selling."
      ],
      [
        "Pick the next step",
        "The decision card records uncertainty, missing evidence and a practical action."
      ]
    ]
  },
  "skillforge": {
    "theme": "network",
    "ask": "How do you check what actually happened when an agent acts on a goal?",
    "fact": [
      "Deterministic",
      "Demo mode"
    ],
    "figure": "Agent execution trace",
    "steps": [
      [
        "Plan",
        "A workflow turns the goal into a sequence of tasks."
      ],
      [
        "Execute within limits",
        "Tools run through a bounded executor with progress reporting."
      ],
      [
        "Verify",
        "Persist evidence from the run so the reader can inspect the outcome."
      ]
    ]
  },
  "casmi": {
    "theme": "vision",
    "ask": "Which molecular candidates best explain the mass spectrum?",
    "fact": [
      "MRR@25",
      "Competition metric"
    ],
    "figure": "Ranking workflow",
    "steps": [
      [
        "Read spectra",
        "Start with precursor and fragmentation evidence."
      ],
      [
        "Rank candidates",
        "Compare candidate connectivities with reproducible ranking experiments."
      ],
      [
        "Log results",
        "Separate offline checks, team leaderboard scores and upstream reproductions."
      ]
    ]
  },
  "ntl-study": {
    "theme": "vision",
    "ask": "Does a training adjustment help attribution when the joint test conditions change?",
    "fact": [
      "−0.11 pp",
      "Joint balanced accuracy difference for the tested adjustment"
    ],
    "figure": "Fixed-benchmark comparison",
    "steps": [
      [
        "Freeze the benchmark",
        "Use a fixed split and frozen encoder to constrain the experiment."
      ],
      [
        "Compare controls",
        "Test seed-group adjustment against raw, random, PCA and privileged arms."
      ],
      [
        "Report the result",
        "The tested adjustment did not yield a meaningful joint benchmark improvement."
      ]
    ]
  }
};

caseNotes.chiraag.detail = {
  heading: "Central Delhi pilot",
  metrics: [["3,970", "Road segments"], ["7,120", "Mapped lamps"], ["136 m", "Median unlit road avoided"]]
};
caseNotes["grove-vcr"].detail = {
  heading: "Internal holdout results",
  caption: "20 image-disjoint questions. Values are percentages.",
  measures: [["Answer", 60, 80], ["Rationale", 40, 55], ["Joint", 15, 40]]
};
