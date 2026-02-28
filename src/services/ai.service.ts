
import { Injectable, signal, effect, inject } from '@angular/core';
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';

export interface BookMetadata {
  id: string;
  title: string;
  subtitle?: string;
  authors: string[];
  description: string;
  isbn10?: string;
  isbn13: string;
  publisher: string;
  publicationYear: number;
  language: string;
  pageCount: number;
  categories: string[];
  coverImage: string;
  previewLink?: string;
  isPublicDomain: boolean;
  rating: number;
}

export interface QuizQuestion {
  q: string;
  o: string[];
  a: number;
  e: string;
}

export interface TutorConversationRecord {
  timestamp: string;
  userMessage: string;
  aiResponse: string;
  studentName: string;
  topic: string;
}

// Fixed missing exports for Planner and Conversation pages
export interface StudyPlanTask {
  time: string;
  topic: string;
  type: string;
  importance: 'high' | 'medium' | 'low';
}

export interface StudyPlanDay {
  day: string;
  tasks: StudyPlanTask[];
  dailyHours: number;
  isFinished: boolean;
  completedTaskCount: number;
  uncompletedTaskCount: number;
}

export interface LanguageCorrection {
  original: string;
  corrected: string;
  explanation: string;
  pronunciationTips: string;
}

export interface ClinicalCase {
  vitals: { bp: string; heartRate: number; temp: number };
  patientInfo: string;
  questions: { options: string[]; answer: number }[];
}

export interface LabScenario {
  title: string;
  description: string;
  imagePrompt: string;
  steps: {
    instruction: string;
    options: string[];
    correctOption: number;
    failureConsequence: string;
  }[];
  items: { name: string, icon: string }[];
}

export interface SubjectLevel {
  name: string;
  level: number;
  xp: number;
  importance?: 'high' | 'medium' | 'low';
}

export interface PerformanceRecord {
  date: string;
  score: number;
  type: 'quiz' | 'simulation' | 'study';
  subject?: string;
  grade?: string;
}

@Injectable({ providedIn: 'root' })
export class AIService {
  private _ai: GoogleGenAI | null = null;

  // Profile Signals
  userName = signal<string>('أحمد العتيبي');
  specialization = signal<string>('');
  bio = signal<string>('');
  link = signal<string>('');
  profileImage = signal<string>('');
  coverImage = signal<string>('');
  
  // Privacy Signals
  isPublicProfile = signal<boolean>(true);
  shareStats = signal<boolean>(false);
  
  currentSubjects = signal<SubjectLevel[]>([]);
  quizzesCompleted = signal<number>(0);
  simulationsCompleted = signal<number>(0);
  totalStudyHours = signal<number>(0);
  performanceHistory = signal<PerformanceRecord[]>([]);

  private get ai(): GoogleGenAI {
    if (!this._ai) {
      // Use the injected GEMINI_API_KEY global
      const apiKey = typeof GEMINI_API_KEY !== 'undefined' ? GEMINI_API_KEY : '';
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not set.');
      }
      this._ai = new GoogleGenAI({ apiKey });
    }
    return this._ai;
  }
  
  currentLanguage = signal<'ar' | 'en'>('ar');
  
  private auth = inject(AuthService);
  private ns = inject(NotificationService);

  // سجلات المحادثات للمعلم
  tutorConversationHistory = signal<TutorConversationRecord[]>([]);

  // Gamification State - Initialized to 0 and persisted
  userXP = signal<number>(0);
  userLevel = signal<number>(1);
  lastLevelUp = signal<number | null>(null);
  userRole = signal<'student' | 'teacher' | 'admin'>('student');

  private levelThresholds = [0, 50, 150, 350, 750, 1750, 3750, 7750, 15750, 31750];

  constructor() {
    // Load local data as fallback
    const localXP = parseInt(localStorage.getItem('smartedge_user_xp') || '0');
    const localLevel = parseInt(localStorage.getItem('smartedge_user_level') || '1');
    const localRole = (localStorage.getItem('smartedge_user_role') as 'student' | 'teacher' | 'admin') || 'student';
    
    this.userXP.set(localXP);
    this.userLevel.set(localLevel);
    this.userRole.set(localRole);

    // Load Profile Data
    this.userName.set(localStorage.getItem('smartedge_user_name') || 'أحمد العتيبي');
    this.specialization.set(localStorage.getItem('smartedge_specialization') || '');
    this.bio.set(localStorage.getItem('smartedge_bio') || '');
    this.link.set(localStorage.getItem('smartedge_link') || '');
    this.profileImage.set(localStorage.getItem('smartedge_profile_image') || '');
    this.coverImage.set(localStorage.getItem('smartedge_cover_image') || '');
    this.isPublicProfile.set(localStorage.getItem('smartedge_is_public') !== 'false');
    this.shareStats.set(localStorage.getItem('smartedge_share_stats') === 'true');
    
    const localSubjects = localStorage.getItem('smartedge_subjects');
    if (localSubjects) this.currentSubjects.set(JSON.parse(localSubjects));
    
    this.quizzesCompleted.set(parseInt(localStorage.getItem('smartedge_quizzes_count') || '0'));
    this.simulationsCompleted.set(parseInt(localStorage.getItem('smartedge_sims_count') || '0'));
    this.totalStudyHours.set(parseFloat(localStorage.getItem('smartedge_study_hours') || '0'));
    
    const localHistory = localStorage.getItem('smartedge_performance_history');
    if (localHistory) this.performanceHistory.set(JSON.parse(localHistory));

    // Sync with AuthService profile
    effect(() => {
      const profile = this.auth.userProfile();
      if (profile) {
        this.userXP.set(profile.xp || 0);
        this.userLevel.set(profile.level || 1);
        this.userRole.set(profile.role || 'student');
      }
    });

    // Persist changes to Firestore if logged in, otherwise localStorage
    effect(() => {
      const xp = this.userXP();
      const level = this.userLevel();
      const role = this.userRole();

      localStorage.setItem('smartedge_user_xp', xp.toString());
      localStorage.setItem('smartedge_user_level', level.toString());
      localStorage.setItem('smartedge_user_role', role);

      // Persist Profile Data
      localStorage.setItem('smartedge_user_name', this.userName());
      localStorage.setItem('smartedge_specialization', this.specialization());
      localStorage.setItem('smartedge_bio', this.bio());
      localStorage.setItem('smartedge_link', this.link());
      localStorage.setItem('smartedge_profile_image', this.profileImage());
      localStorage.setItem('smartedge_cover_image', this.coverImage());
      localStorage.setItem('smartedge_is_public', this.isPublicProfile().toString());
      localStorage.setItem('smartedge_share_stats', this.shareStats().toString());
      
      localStorage.setItem('smartedge_subjects', JSON.stringify(this.currentSubjects()));
      localStorage.setItem('smartedge_quizzes_count', this.quizzesCompleted().toString());
      localStorage.setItem('smartedge_sims_count', this.simulationsCompleted().toString());
      localStorage.setItem('smartedge_study_hours', this.totalStudyHours().toString());
      localStorage.setItem('smartedge_performance_history', JSON.stringify(this.performanceHistory()));

      if (this.auth.currentUser()) {
        this.auth.updateProfile({ xp, level, role });
      }
    });
  }

  addPerformanceRecord(record: PerformanceRecord) {
    this.performanceHistory.update(h => [record, ...h].slice(0, 50));
  }

  updateSubjectXP(subjectName: string, xpAmount: number) {
    this.currentSubjects.update(subjects => {
      return subjects.map(s => {
        if (s.name === subjectName) {
          const newXP = s.xp + xpAmount;
          const newLevel = Math.floor(newXP / 100) + 1;
          return { ...s, xp: newXP, level: newLevel };
        }
        return s;
      });
    });
  }

  getNextLevelXP(): number {
    const lvl = this.userLevel();
    if (lvl < this.levelThresholds.length) {
      return this.levelThresholds[lvl];
    }
    return lvl * 5000;
  }

  addXP(amount: number) {
    this.userXP.update(xp => {
      const newXP = xp + amount;
      let nextThreshold = this.getNextLevelXP();
      
      // Check if we reached the next level threshold
      // Note: nextThreshold is the XP needed for the NEXT level
      while (newXP >= nextThreshold) {
        const nextLvl = this.userLevel() + 1;
        this.userLevel.set(nextLvl);
        this.lastLevelUp.set(nextLvl);
        setTimeout(() => this.lastLevelUp.set(null), 5000);
        nextThreshold = this.getNextLevelXP();
      }
      return newXP;
    });
  }

  resetProgress() {
    this.userXP.set(0);
    this.userLevel.set(1);
  }

  resetXP() {
    this.userXP.set(0);
  }

  getGrade(score: number): string {
    if (score >= 90) return 'A+';
    if (score >= 80) return 'A';
    if (score >= 70) return 'B';
    if (score >= 60) return 'C';
    if (score >= 50) return 'D';
    return 'F';
  }

  getFace(score: number): string {
    if (score >= 90) return '🤩';
    if (score >= 80) return '😊';
    if (score >= 70) return '🙂';
    if (score >= 60) return '😐';
    if (score >= 50) return '😟';
    return '😢';
  }

  private get languageName(): string {
    return this.currentLanguage() === 'ar' ? 'Arabic' : 'English';
  }

  private async retry<T>(fn: () => Promise<T>, retries: number = 3, delay: number = 2000): Promise<T> {
    try {
      return await fn();
    } catch (error: unknown) {
      const err = error as { message?: string };
      if (retries > 0 && (err.message?.includes('429') || err.message?.toLowerCase().includes('rate exceeded') || err.message?.toLowerCase().includes('quota'))) {
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.retry(fn, retries - 1, delay * 2);
      }
      throw error;
    }
  }

  async chat(message: string, systemInstruction: string, history: { role: string; parts: { text?: string, inlineData?: { data: string, mimeType: string } }[] }[] = [], model: string = 'gemini-2.5-flash', files: { data: string, mimeType: string }[] = []): Promise<string> {
    return this.retry(async () => {
      const chat = this.ai.chats.create({
        model: model,
        config: { 
          systemInstruction: `${systemInstruction}. CRITICAL: You MUST respond strictly in ${this.languageName}.` 
        },
        history: history
      });
      
      let messagePayload: string | ( { text: string } | { inlineData: { data: string, mimeType: string } })[] = message;
      if (files.length > 0) {
        messagePayload = [{ text: message }];
        files.forEach(f => {
          (messagePayload as ({ text: string } | { inlineData: { data: string, mimeType: string } })[]).push({
            inlineData: { data: f.data, mimeType: f.mimeType }
          });
        });
      }
      
      const response = await chat.sendMessage({ message: messagePayload as string });
      
      // Trigger notification for AI message
      this.ns.show(
        this.currentLanguage() === 'ar' ? 'رسالة من المعلم الذكي' : 'Message from AI Tutor',
        this.currentLanguage() === 'ar' ? 'لقد تلقيت رداً جديداً' : 'You have received a new response',
        'info',
        'fa-robot'
      );

      return response.text;
    });
  }

  async *chatStream(message: string, systemInstruction: string, history: { role: string; parts: { text?: string, inlineData?: { data: string, mimeType: string } }[] }[] = [], model: string = 'gemini-2.5-flash', files: { data: string, mimeType: string }[] = []) {
    // Streaming is harder to retry mid-stream, but we can retry the initial connection
    const chat = this.ai.chats.create({
      model: model,
      config: { 
        systemInstruction: `${systemInstruction}. CRITICAL: You MUST respond strictly in ${this.languageName}.`,
        thinkingConfig: { thinkingBudget: 0 }
      },
      history: history
    });
    
    let messagePayload: string | ( { text: string } | { inlineData: { data: string, mimeType: string } })[] = message;
    if (files.length > 0) {
      messagePayload = [{ text: message }];
      files.forEach(f => {
        (messagePayload as ({ text: string } | { inlineData: { data: string, mimeType: string } })[]).push({
          inlineData: { data: f.data, mimeType: f.mimeType }
        });
      });
    }
    
    const result = await chat.sendMessageStream({ message: messagePayload as string });
    for await (const chunk of result) {
      yield chunk.text;
    }
  }

  saveConversation(record: TutorConversationRecord) {
    this.tutorConversationHistory.update(history => [record, ...history]);
  }

  async analyzeMood(text: string): Promise<{mood: string, score: number, color: string, advice: string}> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Analyze the user's emotional state: "${text}". Return JSON with mood, score (0-100), color, advice in ${this.languageName}.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mood: { type: Type.STRING },
              score: { type: Type.NUMBER },
              color: { type: Type.STRING },
              advice: { type: Type.STRING }
            }
          }
        }
      });
      return JSON.parse(response.text);
    });
  }

  async generateQuiz(topic: string, count: number = 5, files: { data: string, mimeType: string }[] = [], language: 'ar' | 'en' = 'ar', quizType: 'mcq' | 'true_false' = 'mcq'): Promise<QuizQuestion[]> {
    return this.retry(async () => {
      const langName = language === 'ar' ? 'Arabic' : 'English';
      const typeInstruction = quizType === 'true_false' 
        ? "The quiz MUST consist of True/False questions only. Each question should have exactly 2 options: 'True' and 'False' (or their Arabic equivalents)."
        : "The quiz MUST consist of Multiple Choice Questions (MCQ) with 4 options each.";

      const parts: { text?: string; inlineData?: { data: string; mimeType: string } }[] = [
        { text: `Generate a quiz about ${topic}. Number of questions: ${count}. Language: ${langName}. 
        ${typeInstruction}
        CRITICAL: Return ONLY a JSON array of objects with properties: q (question), o (array of options), a (index of correct answer), e (explanation).
        If multiple files are provided, you MUST extract information from ALL of them to create a comprehensive quiz. The questions should represent a balanced mix of content from all provided documents.` }
      ];

      if (files.length > 0) {
        files.forEach(file => {
          parts.push({
            inlineData: {
              data: file.data,
              mimeType: file.mimeType
            }
          });
        });
      }

      const response = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                q: { type: Type.STRING },
                o: { type: Type.ARRAY, items: { type: Type.STRING } },
                a: { type: Type.INTEGER },
                e: { type: Type.STRING }
              },
              required: ["q", "o", "a", "e"]
            }
          }
        }
      });
      return JSON.parse(response.text);
    });
  }

  async globalSearch(query: string): Promise<BookMetadata[]> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Search for books: "${query}". Return JSON array.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                authors: { type: Type.ARRAY, items: { type: Type.STRING } },
                description: { type: Type.STRING },
                isbn13: { type: Type.STRING },
                publisher: { type: Type.STRING },
                publicationYear: { type: Type.INTEGER },
                language: { type: Type.STRING },
                pageCount: { type: Type.INTEGER },
                categories: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            }
          }
        }
      });
      const results: Record<string, unknown>[] = JSON.parse(response.text);
      return results.map(book => ({
        ...book as unknown as BookMetadata,
        rating: 4.5,
        isPublicDomain: true,
        coverImage: `https://covers.openlibrary.org/b/isbn/${book['isbn13']}-L.jpg`
      }));
    });
  }

  async academicHelper(query: string, task: string): Promise<string> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({ 
        model: 'gemini-3-flash-preview', 
        contents: `Academic Helper Task: ${task}. Topic: ${query}. Respond in ${this.languageName}.` 
      });
      return response.text;
    });
  }

  async generateStudyPlan(subjects: { name: string, importance: 'high' | 'medium' | 'low' }[], totalDailyHours: number, planType: 'daily' | 'weekly' | 'monthly', startDate?: string, endDate?: string): Promise<StudyPlanDay[]> {
    return this.retry(async () => {
      const subjectList = subjects.map(s => `${s.name} (Importance: ${s.importance})`).join(', ');
      const dateRange = (startDate && endDate) ? `from ${startDate} to ${endDate}` : `for a ${planType} period`;
      const prompt = `Create a study plan ${dateRange} for the following subjects: ${subjectList}. Allocate approximately ${totalDailyHours} hours per day for study. Each task should have a topic, type (e.g., 'reading', 'practice', 'revision'), and importance (high, medium, low). For each day, also include 'isFinished' (boolean), 'completedTaskCount' (number), and 'uncompletedTaskCount' (number). Respond strictly in JSON format, in ${this.languageName}.`;

      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING },
                dailyHours: { type: Type.NUMBER },
                isFinished: { type: Type.BOOLEAN },
                completedTaskCount: { type: Type.INTEGER },
                uncompletedTaskCount: { type: Type.INTEGER },
                tasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      time: { type: Type.STRING },
                      topic: { type: Type.STRING },
                      type: { type: Type.STRING },
                      importance: { type: Type.STRING }
                    }
                  }
                }
              }
            }
          }
        }
      });
      return JSON.parse(response.text);
    });
  }

  async transformContent(text: string, type: string): Promise<string> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({ 
        model: 'gemini-3-flash-preview', 
        contents: `Transform content into ${type}: ${text} in ${this.languageName}. Be concise and fast.` 
      });
      return response.text;
    });
  }

  async transcribeAudio(base64Data: string, mimeType: string): Promise<string> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          },
          { text: "Please transcribe this audio accurately. If it's in Arabic, transcribe it in Arabic. If it's in English, transcribe it in English. Return ONLY the transcription." }
        ]
      });
      return response.text;
    });
  }

  async analyzeLanguage(text: string): Promise<LanguageCorrection> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this sentence for grammar and pronunciation in the context of language learning: "${text}". Return JSON.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING },
              corrected: { type: Type.STRING },
              explanation: { type: Type.STRING },
              pronunciationTips: { type: Type.STRING }
            }
          }
        }
      });
      return JSON.parse(response.text);
    });
  }

  async generateSimulation(specialty: string): Promise<ClinicalCase> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate a realistic clinical case or simulation for the specialty: ${specialty}. Include vitals, patient info, and a multiple-choice question. Language: ${this.languageName}.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              vitals: {
                type: Type.OBJECT,
                properties: {
                  bp: { type: Type.STRING },
                  heartRate: { type: Type.NUMBER },
                  temp: { type: Type.NUMBER }
                }
              },
              patientInfo: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    answer: { type: Type.INTEGER }
                  }
                }
              }
            }
          }
        }
      });
      return JSON.parse(response.text);
    });
  }

  async generatePracticalLab(discipline: string, subject: string, language: string = 'ar', files: { data: string, mimeType: string }[] = []): Promise<LabScenario> {
    return this.retry(async () => {
      const langName = language === 'ar' ? 'Arabic' : 'English';
      
      const parts: { text?: string; inlineData?: { data: string; mimeType: string } }[] = [
        { text: `Create a fast, interactive practical training scenario for:
        Discipline: ${discipline}
        Subject: ${subject}
        
        Requirements:
        1. Title and short description.
        2. Image prompt for the scene.
        3. Exactly 3-4 steps with 3 options each (subtle differences).
        4. Correct option index and failure consequence for each step.
        5. 4 tools with FontAwesome icons.
        
        ${files.length > 0 ? 'Base the scenario on the provided documents.' : ''}
        Respond strictly in JSON. Language: ${langName}.` }
      ];

      if (files.length > 0) {
        files.forEach(file => {
          parts.push({
            inlineData: {
              data: file.data,
              mimeType: file.mimeType
            }
          });
        });
      }

      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              imagePrompt: { type: Type.STRING },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    instruction: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctOption: { type: Type.INTEGER },
                    failureConsequence: { type: Type.STRING }
                  }
                }
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    icon: { type: Type.STRING }
                  }
                }
              }
            }
          }
        }
      });

      return JSON.parse(response.text || '{}');
    });
  }

  async generateLabImage(prompt: string): Promise<string> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: `A professional 3D render of a laboratory or workspace for: ${prompt}. High detail, realistic lighting.` }] },
        config: { imageConfig: { aspectRatio: '16:9' } }
      });

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return '';
    });
  }

  async getPageContent(book: BookMetadata, page: number): Promise<string> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Simulate the content of page ${page} from the book "${book.title}" by ${book.authors.join(', ')}. Language: ${book.language}.`,
      });
      return response.text;
    });
  }

  async askAboutPage(bookTitle: string, pageContent: string, query: string): Promise<string> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Book: ${bookTitle}\nPage Content: ${pageContent}\nUser Question: ${query}\n\nProvide an academic answer in ${this.languageName}.`,
      });
      return response.text;
    });
  }

  async getMotivation(name: string, context: string): Promise<string> {
    return this.retry(async () => {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `User Name: ${name}. Context/Mood: ${context}. Generate a powerful, short motivational quote or insight in ${this.languageName}. Be inspiring and direct.`,
      });
      return response.text || '';
    });
  }

  async academicSearch(query: string, level: string = 'academic', language: string = 'ar'): Promise<{ text: string, sources: { title: string, uri: string }[] }> {
    return this.retry(async () => {
      const langName = language === 'ar' ? 'Arabic' : 'English';
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Perform a deep academic search about: "${query}". 
        Research Level: ${level} (academic, university, high school, or summarized).
        CRITICAL: Retrieve information from reliable academic sources (journals, universities, research papers).
        Structure the response in elegant, well-formatted paragraphs. 
        DO NOT GENERATE FAKE INFO. 
        Respond strictly in ${langName}.`,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = chunks
        .filter(c => c.web)
        .map(c => ({ title: c.web!.title || 'Source', uri: c.web!.uri }));

      return {
        text: response.text || '',
        sources: sources
      };
    });
  }
}
