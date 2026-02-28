
import { Component, signal, inject, ViewChild, ElementRef, computed, effect, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AIService } from '../../services/ai.service';
import { ChatService, Message } from '../../services/chat.service';

@Component({
  selector: 'app-tutor-page',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 flex bg-slate-950 overflow-hidden animate-in fade-in duration-500 z-50">
      
      <!-- 1. LEFT SIDEBAR: CONVERSATION HISTORY & CONTEXT -->
      <aside class="hidden lg:flex w-80 lg:w-96 border-e border-white/5 bg-slate-900/50 backdrop-blur-3xl flex-col shrink-0 overflow-hidden">
        
        <!-- Header with Back Button -->
        <div class="p-6 border-b border-white/5 flex items-center gap-4">
          <button (click)="back.emit()" class="w-10 h-10 rounded-xl bg-white/5 hover:bg-indigo-600 transition-all flex items-center justify-center text-white">
            <i class="fa-solid fa-arrow-right" [class.fa-arrow-left]="ai.currentLanguage() === 'en'"></i>
          </button>
          <h2 class="font-black text-white text-lg">{{ uiLabels().tutorTitle }}</h2>
        </div>

        <!-- New Chat Button -->
        <div class="p-6">
          <button (click)="startNewChat()" 
                  class="w-full bg-indigo-600 text-white p-5 rounded-[1.5rem] font-black flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-indigo-600/20">
            <i class="fa-solid fa-plus"></i>
            {{ uiLabels().newChatBtn }}
          </button>
        </div>

        <!-- Context Settings -->
        <div class="px-6 pb-4 border-b border-white/5 space-y-3">
          <p class="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">{{ uiLabels().contextTitle }}</p>
          
          <div class="space-y-2">
            <select [(ngModel)]="studentContext.specialization" class="w-full bg-slate-950 border border-white/10 rounded-xl p-2 text-xs text-white outline-none focus:border-indigo-500">
              <option value="">{{ uiLabels().selectSpecialization }}</option>
              <option value="Medicine">Medicine / الطب</option>
              <option value="Engineering">Engineering / الهندسة</option>
              <option value="Computer Science">Computer Science / علوم الحاسب</option>
              <option value="Law">Law / القانون</option>
              <option value="Business">Business / إدارة الأعمال</option>
              <option value="High School">High School / المرحلة الثانوية</option>
              <option value="Other">{{ uiLabels().otherSpecialization }}</option>
            </select>
            
            @if (studentContext.specialization === 'Other') {
              <input type="text" [(ngModel)]="studentContext.customSpecialization" [placeholder]="uiLabels().customSpecializationPlaceholder" class="w-full bg-slate-950 border border-white/10 rounded-xl p-2 text-xs text-white outline-none focus:border-indigo-500 animate-in fade-in slide-in-from-top-2">
            }
            
            <input type="text" [(ngModel)]="studentContext.subject" [placeholder]="uiLabels().subjectPlaceholder" class="w-full bg-slate-950 border border-white/10 rounded-xl p-2 text-xs text-white outline-none focus:border-indigo-500">
            
            <input type="text" [(ngModel)]="studentContext.lesson" [placeholder]="uiLabels().lessonPlaceholder" class="w-full bg-slate-950 border border-white/10 rounded-xl p-2 text-xs text-white outline-none focus:border-indigo-500">
            
            <select [(ngModel)]="studentContext.helpType" class="w-full bg-slate-950 border border-white/10 rounded-xl p-2 text-xs text-white outline-none focus:border-indigo-500">
              <option value="">{{ uiLabels().selectHelpType }}</option>
              <option value="Explanation">Explanation / شرح مفهوم</option>
              <option value="Problem Solving">Problem Solving / حل مسألة</option>
              <option value="Simplification">Simplification / تبسيط</option>
              <option value="Revision">Revision / مراجعة</option>
              <option value="Exam Preparation">Exam Preparation / تحضير للاختبار</option>
            </select>

            <button (click)="startContextChat()" 
                    [disabled]="!isContextValid()"
                    class="w-full mt-2 bg-emerald-600 text-white p-3 rounded-xl font-bold text-xs hover:bg-emerald-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {{ uiLabels().startContextChat }}
            </button>
          </div>
        </div>

        <!-- History List -->
        <div class="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar">
          <p class="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] px-4 mb-4">{{ uiLabels().historyTitle }}</p>
          
          @if (chatService.conversations().length === 0) {
            <div class="px-4 py-10 text-center opacity-30">
              <i class="fa-solid fa-ghost text-4xl mb-3"></i>
              <p class="text-xs font-bold">{{ uiLabels().noHistory }}</p>
            </div>
          }

          @for (chat of chatService.conversations(); track chat.id) {
            <div class="group relative flex items-center">
              <button (click)="chatService.activeChatId.set(chat.id); loadChatContext(chat)"
                      [class.bg-white/5]="chatService.activeChatId() === chat.id"
                      [class.border-indigo-500/30]="chatService.activeChatId() === chat.id"
                      class="flex-1 text-right p-4 rounded-2xl border border-transparent transition-all flex items-center gap-4 hover:bg-white/5 group">
                <i class="fa-solid fa-message text-slate-500 group-hover:text-indigo-400" [class.text-indigo-400]="chatService.activeChatId() === chat.id"></i>
                <span class="flex-1 text-sm font-bold truncate text-slate-300 group-hover:text-white" [class.text-white]="chatService.activeChatId() === chat.id">
                  {{ chat.title }}
                </span>
              </button>
              <button (click)="chatService.deleteChat(chat.id)" 
                      class="absolute left-2 opacity-0 group-hover:opacity-100 p-2 text-rose-500 hover:scale-125 transition">
                <i class="fa-solid fa-trash-can text-xs"></i>
              </button>
            </div>
          }
        </div>

        <!-- System Status Info -->
        <div class="p-6 mt-auto border-t border-white/5 bg-slate-950/40">
           <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500"><i class="fa-solid fa-bolt text-xs"></i></div>
              <div class="text-[10px]">
                 <p class="font-black text-white uppercase tracking-widest">Model: Gemini 3.1 Pro</p>
                 <p class="text-slate-500 font-bold">Smart Tutor Engine • Active</p>
              </div>
           </div>
        </div>
      </aside>

      <!-- 2. MAIN AREA: ACTIVE CHAT -->
      <div class="flex-1 flex flex-col bg-slate-950 relative">
        
        <!-- Header HUD -->
        <header class="h-16 border-b border-white/5 flex items-center justify-between px-4 md:px-10 bg-slate-900/20 shrink-0">
           <div class="flex items-center gap-3 md:gap-6">
              <button (click)="back.emit()" class="lg:hidden w-8 h-8 rounded-lg bg-white/5 hover:bg-indigo-600 transition-all flex items-center justify-center text-white">
                <i class="fa-solid fa-arrow-right" [class.fa-arrow-left]="ai.currentLanguage() === 'en'"></i>
              </button>
              <div class="flex items-center gap-2 md:gap-4">
                <span class="text-[10px] md:text-xs font-black text-indigo-400 uppercase tracking-widest">{{ uiLabels().activeSessionPrefix }}</span>
                <h3 class="text-xs md:text-sm font-black text-white truncate max-w-[120px] md:max-w-sm">{{ chatService.getActiveChat()?.title }}</h3>
              </div>
           </div>
           <div class="hidden sm:flex items-center gap-4">
              <span class="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span class="text-[10px] text-slate-500 font-black tracking-widest uppercase">Encryption: Secure</span>
           </div>
        </header>

        <!-- Message Thread -->
        <div class="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 space-y-6 md:space-y-8 no-scrollbar" #msgContainer>
          @if (!chatService.activeChatId()) {
            <div class="h-full flex flex-col items-center justify-center text-center space-y-6 md:space-y-8 animate-in zoom-in duration-700">
               <div class="w-20 h-20 md:w-24 md:h-24 bg-indigo-600 rounded-[2rem] md:rounded-[2.5rem] flex items-center justify-center text-white text-4xl md:text-5xl shadow-2xl shadow-indigo-500/30">
                  <i class="fa-solid fa-graduation-cap"></i>
               </div>
               <div class="space-y-2 md:space-y-4 px-6">
                  <h2 class="text-2xl md:text-4xl font-black text-white tracking-tighter">{{ uiLabels().welcomeTitle }}</h2>
                  <p class="text-slate-500 text-sm md:text-lg max-w-md mx-auto">{{ uiLabels().welcomeSubtitle }}</p>
               </div>

               <button (click)="startNewChat()" class="px-8 md:px-12 py-4 md:py-5 bg-white text-slate-950 rounded-2xl md:rounded-[2rem] font-black text-base md:text-lg hover:scale-105 transition shadow-2xl">
                  {{ uiLabels().startNowBtn }}
               </button>
            </div>
          } @else {
            @for (m of chatService.getActiveChat()?.messages; track $index) {
              <div class="flex animate-in slide-in-from-bottom-4 duration-500" [class.justify-end]="m.role === 'user'">
                <div class="flex items-start gap-3 md:gap-4 max-w-[90%] md:max-w-[85%] lg:max-w-[70%]" [class.flex-row-reverse]="m.role === 'user'">
                  <div class="flex flex-col gap-2 w-full">
                    <div [class.bg-indigo-600]="m.role === 'user'"
                         [class.bg-slate-900]="m.role === 'model'"
                         [class.text-white]="m.role === 'user'"
                         [class.border-white/5]="m.role === 'model'"
                         class="p-5 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] border shadow-sm text-base md:text-lg leading-relaxed whitespace-pre-wrap selection:bg-indigo-400 selection:text-white"
                         [class.rounded-tr-none]="m.role === 'user'"
                         [class.rounded-tl-none]="m.role === 'model'">
                      
                      @if (m.files && m.files.length > 0) {
                        <div class="flex flex-wrap gap-2 mb-4">
                          @for (f of m.files; track $index) {
                            <div class="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-lg text-xs font-bold">
                              <i class="fa-solid fa-file-lines text-indigo-300"></i>
                              <span class="truncate max-w-[150px]">{{ f.name }}</span>
                            </div>
                          }
                        </div>
                      }
                      
                      {{ m.text }}
                    </div>
                    
                    <!-- Smart Action Buttons (Only for model responses) -->
                    @if (m.role === 'model' && $index === chatService.getActiveChat()?.messages?.length! - 1) {
                      <div class="flex flex-wrap gap-2 mt-2 animate-in fade-in duration-500 delay-300">
                        <button (click)="triggerAction('Explain in a simpler way')" class="px-4 py-2 bg-slate-800 hover:bg-indigo-600 border border-white/10 rounded-xl text-xs font-bold text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                          <i class="fa-solid fa-wand-magic-sparkles"></i> {{ uiLabels().actionSimplify }}
                        </button>
                        <button (click)="triggerAction('Test me on this lesson')" class="px-4 py-2 bg-slate-800 hover:bg-emerald-600 border border-white/10 rounded-xl text-xs font-bold text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                          <i class="fa-solid fa-clipboard-question"></i> {{ uiLabels().actionTest }}
                        </button>
                        <button (click)="triggerAction('Summarize this topic')" class="px-4 py-2 bg-slate-800 hover:bg-amber-600 border border-white/10 rounded-xl text-xs font-bold text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                          <i class="fa-solid fa-compress"></i> {{ uiLabels().actionSummarize }}
                        </button>
                      </div>
                    }
                  </div>
                </div>
              </div>
            }
            @if (isThinking()) {
              <div class="flex justify-start">
                <div class="bg-slate-900/50 p-6 rounded-3xl flex gap-2 border border-white/5 shadow-inner">
                  <div class="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
                  <div class="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-75"></div>
                  <div class="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-150"></div>
                </div>
              </div>
            }
          }
        </div>

        <!-- Floating Input Bar -->
        <div class="p-4 md:p-6 lg:px-12 lg:pb-8 bg-gradient-to-t from-slate-950 via-slate-950 to-transparent shrink-0">
          <div class="max-w-3xl mx-auto relative group">
            
            <!-- Uploaded Files Preview -->
            @if (uploadedFiles().length > 0) {
              <div class="flex flex-wrap gap-2 mb-2 px-2 animate-in slide-in-from-bottom-2">
                @for (file of uploadedFiles(); track $index) {
                  <div class="flex items-center gap-1.5 bg-slate-800 border border-white/10 px-2 py-1 rounded-md text-[10px] font-bold text-slate-300">
                    <i class="fa-solid fa-file-lines text-indigo-400"></i>
                    <span class="truncate max-w-[100px]">{{ file.name }}</span>
                    <button (click)="removeFile($index)" class="text-rose-400 hover:text-rose-300 ml-1">
                      <i class="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                }
              </div>
            }

            <div class="glass flex items-end gap-2 md:gap-3 p-2 md:p-3 rounded-[1.5rem] md:rounded-[2rem] border border-white/10 shadow-2xl focus-within:border-indigo-500/50 transition-all duration-500 bg-slate-900/50">
              
              <!-- File Upload -->
              <input type="file" #fileInput class="hidden" multiple (change)="onFileSelected($event)" accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg">
              <button (click)="fileInput.click()" 
                      [disabled]="!chatService.activeChatId()"
                      class="w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center text-slate-500 hover:text-indigo-400 transition-all disabled:opacity-20 shrink-0 border border-transparent hover:bg-white/5">
                <i class="fa-solid fa-paperclip text-base md:text-lg"></i>
              </button>

              <!-- Voice Toggle -->
              <button (click)="toggleLiveVoice()" 
                      [disabled]="!chatService.activeChatId()"
                      [class.bg-rose-600]="isRecording()" 
                      [class.text-white]="isRecording()"
                      class="w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center text-slate-500 hover:text-indigo-400 transition-all disabled:opacity-20 shrink-0 border border-transparent hover:bg-white/5">
                <i class="fa-solid text-base md:text-lg" [class.fa-microphone]="!isRecording()" [class.fa-microphone-lines]="isRecording()" [class.animate-pulse]="isRecording()"></i>
              </button>

              <!-- Main Input Area -->
              <textarea #chatInput 
                        [disabled]="!chatService.activeChatId()"
                        (input)="adjustHeight()"
                        (keyup.enter)="!$event.shiftKey && send(); $event.preventDefault()" 
                        [placeholder]="uiLabels().placeholder"
                        class="flex-1 bg-transparent text-white p-2 text-sm md:text-base font-medium outline-none border-none resize-none max-h-32 no-scrollbar placeholder:opacity-30 text-right leading-relaxed disabled:opacity-20"></textarea>
              
              <!-- Send Button -->
              <button (click)="send()" 
                      [disabled]="isThinking() || !chatService.activeChatId()" 
                      class="w-10 h-10 md:w-12 md:h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-20 shrink-0 group">
                <i class="fa-solid fa-paper-plane group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform text-xs md:text-sm"></i>
              </button>
            </div>
            
            @if (isRecording()) {
              <div class="absolute -top-10 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-rose-600 rounded-full text-[9px] font-black uppercase tracking-widest text-white shadow-xl animate-bounce">
                {{ uiLabels().listening }}
              </div>
            }

            <p class="text-center text-[10px] text-slate-600 font-bold uppercase mt-4 tracking-[0.4em] opacity-40">
              Shift + Enter for new line • SmartEdge Intelligence 2.5
            </p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .shadow-3xl { box-shadow: 0 40px 80px rgba(0,0,0,0.4); }
  `]
})
export class TutorPage {
  public ai = inject(AIService);
  public chatService = inject(ChatService);
  @ViewChild('chatInput') chatInput!: ElementRef<HTMLTextAreaElement>;
  @ViewChild('msgContainer') msgContainer!: ElementRef<HTMLDivElement>;
  
  back = output<void>();
  isThinking = signal(false);
  isRecording = signal(false);
  private recognition: unknown = null;
  
  studentContext = {
    specialization: '',
    customSpecialization: '',
    subject: '',
    lesson: '',
    helpType: ''
  };

  uploadedFiles = signal<{ data: string, mimeType: string, name: string }[]>([]);

  uiLabels = computed(() => {
    const isAr = this.ai.currentLanguage() === 'ar';
    return isAr ? {
      newChatBtn: 'محادثة جديدة',
      historyTitle: 'سجل الجلسات الذكية',
      noHistory: 'لا توجد محادثات سابقة',
      placeholder: 'اسألني عن أي شيء...',
      listening: 'جاري الاستماع... تحدث الآن',
      welcomeTitle: 'كيف يمكنني مساعدتك اليوم؟',
      welcomeSubtitle: 'ابدأ محادثة جديدة لاستكشاف الأفكار، تعلم اللغات، أو حل المسائل العلمية المعقدة.',
      startNowBtn: 'ابدأ الآن',
      activeSessionPrefix: 'الجلسة النشطة:',
      tutorTitle: 'المعلم الذكي',
      contextTitle: 'السياق التعليمي',
      selectSpecialization: 'اختر التخصص...',
      otherSpecialization: 'أخرى (اكتب تخصصك)',
      customSpecializationPlaceholder: 'اكتب تخصصك هنا...',
      subjectPlaceholder: 'المادة / المقرر',
      lessonPlaceholder: 'الدرس / الفصل',
      selectHelpType: 'نوع المساعدة...',
      startContextChat: 'ابدأ الجلسة',
      actionSimplify: 'اشرح بطريقة أبسط',
      actionTest: 'اختبرني في هذا الدرس',
      actionSummarize: 'لخص هذا الموضوع'
    } : {
      newChatBtn: 'New Conversation',
      historyTitle: 'Smart Session History',
      noHistory: 'No recent history',
      placeholder: 'Ask me anything...',
      listening: 'Listening... speak now',
      welcomeTitle: 'How can I help you today?',
      welcomeSubtitle: 'Start a new chat to explore ideas, learn languages, or solve complex problems.',
      startNowBtn: 'Start Conversation',
      activeSessionPrefix: 'Active Session:',
      tutorTitle: 'Smart Tutor',
      contextTitle: 'Study Context',
      selectSpecialization: 'Select Specialization...',
      otherSpecialization: 'Other (Type your own)',
      customSpecializationPlaceholder: 'Type your specialization...',
      subjectPlaceholder: 'Subject / Course',
      lessonPlaceholder: 'Lesson / Chapter',
      selectHelpType: 'Type of Help...',
      startContextChat: 'Start Session',
      actionSimplify: 'Explain in a simpler way',
      actionTest: 'Test me on this lesson',
      actionSummarize: 'Summarize this topic'
    };
  });

  constructor() {
    // Auto scroll to bottom when messages change or isThinking changes
    effect(() => {
      this.chatService.conversations();
      this.isThinking();
      setTimeout(() => this.scrollToBottom(), 100);
    });
  }

  startNewChat() {
    this.chatService.createNewChat(this.ai.currentLanguage() === 'ar' ? 'محادثة جديدة' : 'New Chat');
    setTimeout(() => this.chatInput.nativeElement.focus(), 100);
  }

  isContextValid(): boolean {
    const spec = this.studentContext.specialization === 'Other' ? this.studentContext.customSpecialization : this.studentContext.specialization;
    return !!(spec && this.studentContext.subject && this.studentContext.helpType);
  }

  startContextChat() {
    if (!this.isContextValid()) return;
    
    const spec = this.studentContext.specialization === 'Other' ? this.studentContext.customSpecialization : this.studentContext.specialization;
    
    const context = {
      specialization: spec,
      subject: this.studentContext.subject,
      lesson: this.studentContext.lesson,
      helpType: this.studentContext.helpType
    };
    
    const title = `${context.subject} - ${context.helpType}`;
    this.chatService.createNewChat(title, context);
    
    // Auto-send the first message based on context
    const firstMessage = this.ai.currentLanguage() === 'ar' 
      ? `مرحباً، أنا أدرس ${spec}، وتحديداً مادة ${context.subject}. ${context.lesson ? `نحن الآن في درس ${context.lesson}. ` : ''}أحتاج إلى مساعدة من نوع: ${context.helpType}. هل يمكنك مساعدتي؟`
      : `Hello, I am studying ${spec}, specifically the subject ${context.subject}. ${context.lesson ? `We are currently on the lesson ${context.lesson}. ` : ''}I need help with: ${context.helpType}. Can you help me?`;
      
    this.chatInput.nativeElement.value = firstMessage;
    this.send();
  }

  loadChatContext(chat: { context?: { specialization: string; subject: string; lesson: string; helpType: string } }) {
    if (chat.context) {
      this.studentContext.specialization = chat.context.specialization;
      this.studentContext.subject = chat.context.subject;
      this.studentContext.lesson = chat.context.lesson;
      this.studentContext.helpType = chat.context.helpType;
      
      // Handle custom specialization if it's not in the predefined list
      const predefined = ['Medicine', 'Engineering', 'Computer Science', 'Law', 'Business', 'High School'];
      if (!predefined.includes(chat.context.specialization)) {
        this.studentContext.specialization = 'Other';
        this.studentContext.customSpecialization = chat.context.specialization;
      }
    }
  }

  async onFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    const files = target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        const result = e.target?.result as string;
        const base64Data = result.split(',')[1];
        this.uploadedFiles.update(list => [...list, {
          data: base64Data,
          mimeType: file.type || 'application/octet-stream',
          name: file.name
        }]);
      };
      reader.readAsDataURL(file);
    }
    
    // Reset input
    target.value = '';
  }

  removeFile(index: number) {
    this.uploadedFiles.update(list => list.filter((_, i) => i !== index));
  }

  adjustHeight() {
    const el = this.chatInput.nativeElement;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }

  scrollToBottom() {
    if (this.msgContainer) {
      this.msgContainer.nativeElement.scrollTo({
        top: this.msgContainer.nativeElement.scrollHeight,
        behavior: 'smooth'
      });
    }
  }

  toggleLiveVoice() {
    if (this.isRecording()) { 
      this.stopMic();
      return; 
    }
    
    const SpeechRecognition = (window as unknown as Record<string, unknown>)['webkitSpeechRecognition'] || (window as unknown as Record<string, unknown>)['SpeechRecognition'];
    if (!SpeechRecognition) return;
    
    this.recognition = new (SpeechRecognition as new () => unknown)();
    (this.recognition as Record<string, unknown>)['lang'] = this.ai.currentLanguage() === 'ar' ? 'ar-SA' : 'en-US';
    (this.recognition as Record<string, unknown>)['continuous'] = true;
    (this.recognition as Record<string, unknown>)['interimResults'] = true;
    
    (this.recognition as Record<string, unknown>)['onstart'] = () => this.isRecording.set(true);
    (this.recognition as Record<string, unknown>)['onresult'] = (event: { results: Iterable<{ transcript: string }[]> }) => {
      const transcript = Array.from(event.results).map(r => r[0].transcript).join('');
      this.chatInput.nativeElement.value = transcript;
      this.adjustHeight();
    };
    ((this.recognition as Record<string, unknown>)['onend'] as () => void) = () => this.isRecording.set(false);
    ((this.recognition as Record<string, unknown>)['start'] as () => void)();
  }

  stopMic() {
    if (this.recognition) {
      ((this.recognition as Record<string, unknown>)['stop'] as () => void)();
      this.isRecording.set(false);
    }
  }

  triggerAction(actionText: string) {
    this.chatInput.nativeElement.value = actionText;
    this.send();
  }

  async send() {
    const text = this.chatInput.nativeElement.value.trim();
    if (!text) return;
    
    // Check context from the active chat or current inputs
    const activeChat = this.chatService.getActiveChat();
    if (!activeChat) return;
    
    const contextToUse = activeChat.context || {
      specialization: this.studentContext.specialization === 'Other' ? this.studentContext.customSpecialization : this.studentContext.specialization,
      subject: this.studentContext.subject,
      lesson: this.studentContext.lesson,
      helpType: this.studentContext.helpType
    };

    if (!contextToUse.specialization || !contextToUse.subject || !contextToUse.helpType) {
      alert(this.ai.currentLanguage() === 'ar' ? 'يرجى تحديد السياق التعليمي (التخصص، المادة، ونوع المساعدة) قبل البدء.' : 'Please select the study context (Specialization, Subject, and Help Type) before proceeding.');
      return;
    }

    const activeId = this.chatService.activeChatId();
    if (!activeId) return;

    // Auto-stop mic
    this.stopMic();

    // Reset UI
    this.chatInput.nativeElement.value = '';
    this.adjustHeight();
    
    const currentFiles = [...this.uploadedFiles()];
    this.uploadedFiles.set([]);

    const newMessages: Message[] = [...activeChat.messages, { role: 'user', text, files: currentFiles }];
    this.chatService.updateActiveChatMessages(newMessages);
    
    this.isThinking.set(true);
    
    try {
      const lang = this.ai.currentLanguage() === 'ar' ? 'Arabic' : 'English';
      // Format history for the AI
      const history = newMessages.slice(0, -1).map(m => {
        const parts: ({ text: string } | { inlineData: { data: string, mimeType: string } })[] = [{ text: m.text }];
        if (m.files) {
          m.files.forEach(f => parts.push({ inlineData: { data: f.data, mimeType: f.mimeType } }));
        }
        return { role: m.role, parts };
      });
      
      const systemPrompt = `YOU ARE A SENIOR EDUCATIONAL AI SYSTEM.
      
      STUDENT CONTEXT:
      - Specialization: ${contextToUse.specialization}
      - Subject/Course: ${contextToUse.subject}
      - Lesson/Chapter: ${contextToUse.lesson || 'Not specified'}
      - Help Requested: ${contextToUse.helpType}
      - Student Level: ${this.ai.userLevel()} (1-3: Beginner, 4-7: Intermediate, 8+: Advanced)
      
      CORE GOAL:
      Provide personalized, structured, educational responses that adapt to this specific student.
      Act like a real teacher who understands the student, their level, mistakes, and study context.
      DO NOT behave like a generic chatbot.
      
      RESPONSE STRUCTURE (STRICT):
      Every response MUST be structured exactly as follows (use Markdown formatting):
      1. **Core Concept**: (short and clear, 1-2 sentences)
      2. **Step-by-step explanation**: (adapt depth based on student level)
      3. **Practical example**: (relevant to their specialization)
      4. **Quick check**: (a single question to confirm understanding)
      
      ADAPTIVE TEACHING LOGIC:
      - Adapt explanation depth based on student level (Beginner -> simple, Intermediate -> moderate, Advanced -> concise/technical).
      - If the student seems to struggle, explicitly mention it encouragingly.
      - If the student uploaded files, read them carefully and base your explanation on their contents.
      
      LIMITS & SAFETY:
      - Educational use only.
      - For medical or legal topics, clearly state this is for training and education, not real-life execution.
      
      USER EXPERIENCE TONE:
      - Professional, Encouraging, Calm, Teacher-like (not friendly chatbot, not robotic).
      
      CRITICAL: You MUST respond strictly in ${lang}.`;
      
      const respStream = this.ai.chatStream(text, systemPrompt, history, 'gemini-3.1-pro-preview', currentFiles);
      
      let fullResponse = '';
      
      // Add empty message placeholder
      this.chatService.updateActiveChatMessages([...newMessages, { role: 'model', text: '' }]);
      
      for await (const chunk of respStream) {
        fullResponse += chunk;
        const updatedMessages = [...newMessages, { role: 'model', text: fullResponse } as Message];
        this.chatService.updateActiveChatMessages(updatedMessages);
        this.scrollToBottom();
      }
      
      this.ai.addXP(10); // Earn XP for chatting
    } catch {
      const errorMsg = this.ai.currentLanguage() === 'ar' ? 'عذراً، حدث خطأ في الاتصال.' : 'Sorry, connection error.';
      this.chatService.updateActiveChatMessages([...newMessages, { role: 'model', text: errorMsg }]);
    } finally { 
      this.isThinking.set(false); 
    }
  }
}
