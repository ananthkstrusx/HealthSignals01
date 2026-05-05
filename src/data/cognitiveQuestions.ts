
export interface CognitiveQuestion {
  id: string;
  category: string;
  question: string;
  type: 'multiple-choice' | 'number-input' | 'text-input' | 'drawing' | 'memory-recall';
  options?: string[];
  correctAnswer?: string | number;
  timeLimit?: number; // in seconds
  instructions?: string;
  scoring: {
    maxPoints: number;
    criteria: string;
  };
  translations: {
    [languageCode: string]: {
      question: string;
      options?: string[];
      instructions?: string;
    };
  };
}

export const COGNITIVE_ASSESSMENT_QUESTIONS: CognitiveQuestion[] = [
  // Memory Assessment
  {
    id: 'memory-1',
    category: 'memory',
    question: 'Please remember these three words: Apple, Bicycle, Window. We will ask you to recall them later.',
    type: 'text-input',
    timeLimit: 30,
    instructions: 'Listen carefully and try to remember these words',
    scoring: {
      maxPoints: 3,
      criteria: 'One point per word correctly recalled'
    },
    translations: {
      ms: {
        question: 'Sila ingat tiga perkataan ini: Epal, Basikal, Tingkap. Kami akan meminta anda untuk mengingatnya kemudian.',
        instructions: 'Dengar dengan teliti dan cuba ingat perkataan-perkataan ini'
      },
      ar: {
        question: 'يرجى تذكر هذه الكلمات الثلاث: تفاحة، دراجة، نافذة. سنطلب منك استدعاءها لاحقاً.',
        instructions: 'استمع بعناية وحاول تذكر هذه الكلمات'
      }
    }
  },
  {
    id: 'memory-2',
    category: 'memory',
    question: 'What were the three words I asked you to remember earlier?',
    type: 'text-input',
    correctAnswer: 'Apple, Bicycle, Window',
    scoring: {
      maxPoints: 3,
      criteria: 'One point per word correctly recalled'
    },
    translations: {
      ms: {
        question: 'Apakah tiga perkataan yang saya minta anda ingat tadi?'
      },
      ar: {
        question: 'ما هي الكلمات الثلاث التي طلبت منك تذكرها سابقاً؟'
      }
    }
  },
  // Attention Assessment
  {
    id: 'attention-1',
    category: 'attention',
    question: 'Count backwards from 100 by 7s. Stop when you reach 65 or below.',
    type: 'text-input',
    correctAnswer: '100, 93, 86, 79, 72, 65',
    timeLimit: 120,
    scoring: {
      maxPoints: 5,
      criteria: 'One point per correct number in sequence'
    },
    translations: {
      ms: {
        question: 'Kira mundur dari 100 dengan mengurangkan 7. Berhenti apabila mencapai 65 atau ke bawah.'
      },
      ar: {
        question: 'اعد بالعكس من 100 بطرح 7. توقف عندما تصل إلى 65 أو أقل.'
      }
    }
  },
  {
    id: 'attention-2',
    category: 'attention',
    question: 'Spell the word "WORLD" backwards.',
    type: 'text-input',
    correctAnswer: 'DLROW',
    timeLimit: 60,
    scoring: {
      maxPoints: 5,
      criteria: 'One point per correct letter position'
    },
    translations: {
      ms: {
        question: 'Ejakan perkataan "DUNIA" secara terbalik.'
      },
      ar: {
        question: 'تهجى كلمة "عالم" بالعكس.'
      }
    }
  },
  // Language Assessment
  {
    id: 'language-1',
    category: 'language',
    question: 'Name as many animals as you can in 60 seconds.',
    type: 'text-input',
    timeLimit: 60,
    scoring: {
      maxPoints: 20,
      criteria: 'One point per unique animal named'
    },
    translations: {
      ms: {
        question: 'Namakan seberapa banyak haiwan yang anda boleh dalam masa 60 saat.'
      },
      ar: {
        question: 'اذكر أكبر عدد من الحيوانات يمكنك في 60 ثانية.'
      }
    }
  },
  {
    id: 'language-2',
    category: 'language',
    question: 'What do these objects have in common: Apple, Orange, Banana?',
    type: 'text-input',
    correctAnswer: 'They are all fruits',
    scoring: {
      maxPoints: 2,
      criteria: 'Points for identifying category or common characteristics'
    },
    translations: {
      ms: {
        question: 'Apakah persamaan objek-objek ini: Epal, Oren, Pisang?'
      },
      ar: {
        question: 'ما القاسم المشترك بين هذه الأشياء: تفاحة، برتقالة، موزة؟'
      }
    }
  },
  // Reasoning Assessment
  {
    id: 'reasoning-1',
    category: 'reasoning',
    question: 'If you have 3 apples and give away 1, then buy 2 more, how many apples do you have?',
    type: 'number-input',
    correctAnswer: 4,
    scoring: {
      maxPoints: 2,
      criteria: 'Full points for correct answer, partial for showing work'
    },
    translations: {
      ms: {
        question: 'Jika anda mempunyai 3 epal dan memberikan 1, kemudian membeli 2 lagi, berapa banyak epal yang anda ada?'
      },
      ar: {
        question: 'إذا كان لديك 3 تفاحات وأعطيت واحدة، ثم اشتريت 2 أخريين، كم تفاحة لديك؟'
      }
    }
  },
  {
    id: 'reasoning-2',
    category: 'reasoning',
    question: 'Complete the pattern: 2, 4, 8, 16, ?',
    type: 'number-input',
    correctAnswer: 32,
    scoring: {
      maxPoints: 3,
      criteria: 'Points for identifying pattern and correct answer'
    },
    translations: {
      ms: {
        question: 'Lengkapkan corak: 2, 4, 8, 16, ?'
      },
      ar: {
        question: 'أكمل النمط: 2، 4، 8، 16، ؟'
      }
    }
  },
  // Visuospatial Assessment
  {
    id: 'visuospatial-1',
    category: 'visuospatial',
    question: 'Draw a clock showing the time 10:15',
    type: 'drawing',
    instructions: 'Draw a circle, add numbers 1-12, and position the hands correctly',
    scoring: {
      maxPoints: 6,
      criteria: 'Points for circle, numbers, hour hand, minute hand positioning'
    },
    translations: {
      ms: {
        question: 'Lukis jam yang menunjukkan masa 10:15',
        instructions: 'Lukis bulatan, tambah nombor 1-12, dan letakkan jarum dengan betul'
      },
      ar: {
        question: 'ارسم ساعة تُظهر الوقت 10:15',
        instructions: 'ارسم دائرة، أضف الأرقام 1-12، وضع العقارب بشكل صحيح'
      }
    }
  },
  // Executive Function
  {
    id: 'executive-1',
    category: 'executive',
    question: 'Plan a route from your home to the grocery store. What steps would you take?',
    type: 'text-input',
    scoring: {
      maxPoints: 4,
      criteria: 'Points for logical sequence, consideration of obstacles, detail'
    },
    translations: {
      ms: {
        question: 'Rancang laluan dari rumah anda ke kedai runcit. Apakah langkah-langkah yang akan anda ambil?'
      },
      ar: {
        question: 'خطط لطريق من منزلك إلى متجر البقالة. ما هي الخطوات التي ستتخذها؟'
      }
    }
  }
];

export const ASSESSMENT_CATEGORIES = {
  memory: 'Memory',
  attention: 'Attention & Concentration',
  language: 'Language & Communication',
  reasoning: 'Abstract Reasoning',
  visuospatial: 'Visuospatial Skills',
  executive: 'Executive Function'
};

export const getQuestionsByCategory = (category: string) => {
  return COGNITIVE_ASSESSMENT_QUESTIONS.filter(q => q.category === category);
};

export const getTranslatedQuestion = (question: CognitiveQuestion, languageCode: string) => {
  const translation = question.translations[languageCode];
  if (translation) {
    return {
      ...question,
      question: translation.question,
      options: translation.options || question.options,
      instructions: translation.instructions || question.instructions
    };
  }
  return question;
};
