
import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LandingComponent } from './components/landing.component';
import { AuthComponent } from './components/auth.component';
import { SidebarComponent } from './components/layout/sidebar.component';
import { AIService } from './services/ai.service';
import { ChatService } from './services/chat.service';

// Page Components
import { TutorPage } from './components/pages/tutor.page';
import { QuizPage } from './components/pages/quiz.page';
import { ResearchPage } from './components/pages/research.page';
import { PricingPage } from './components/pages/pricing.page';
import { ProfilePage } from './components/pages/profile.page';
import { AdminPage } from './components/pages/admin.page';
import { TeacherPage } from './components/pages/teacher.page';
import { SettingsPage } from './components/pages/settings.page';
import { NotificationsPage } from './components/pages/notifications.page';
import { MarketplacePage } from './components/pages/marketplace.page';
import { ContentTransformPage } from './components/pages/content-transform.page';
import { LabPage } from './components/pages/lab.page';
import { PlannerPage } from './components/pages/planner.page';
import { LevelsPage } from './components/pages/levels.page';
import { TimerPage } from './components/pages/timer.page';
import { AuroraBgComponent } from './components/shared/aurora-bg.component';
import { AchievementNotificationComponent } from './components/layout/achievement-notification.component';

export type AppView = 'landing' | 'auth' | 'dashboard';
export type DashboardPage = 
  'overview' | 'tutor' | 'quiz' | 'research' | 
  'levels' |
  'pricing' | 'profile' | 'admin' | 'teacher' | 'settings' | 
  'notifications' | 'marketplace' | 
  'transform' | 'lab' | 'planner' | 'timer';

@Component({
  selector: 'app-root',
  imports: [
    CommonModule, LandingComponent, AuthComponent, SidebarComponent,
    TutorPage, QuizPage, ResearchPage, 
    PricingPage, ProfilePage, LevelsPage,
    AdminPage, TeacherPage, SettingsPage, NotificationsPage, 
    MarketplacePage,
    ContentTransformPage, LabPage,
    PlannerPage, TimerPage, AuroraBgComponent, AchievementNotificationComponent
  ],
  template: `
    <div [class.dark]="isDarkMode()" [dir]="language() === 'ar' ? 'rtl' : 'ltr'" class="min-h-screen text-white transition-colors duration-500 relative">
      <app-aurora-bg></app-aurora-bg>
      <app-achievement-notification></app-achievement-notification>
      
      <!-- Global Switchers -->
      <div class="fixed bottom-6 right-6 z-[200] flex gap-4">
        <button (click)="toggleLanguage()" class="w-14 h-14 rounded-2xl glass shadow-3xl flex items-center justify-center font-black text-indigo-400 hover:scale-110 active:scale-90 transition border border-white/5">
          {{ language() === 'en' ? 'AR' : 'EN' }}
        </button>
        <button (click)="toggleTheme()" class="w-14 h-14 rounded-2xl glass shadow-3xl flex items-center justify-center text-amber-500 hover:scale-110 active:scale-90 transition border border-white/5">
          <i class="fa-solid text-xl" [class.fa-moon]="!isDarkMode()" [class.fa-sun]="isDarkMode()"></i>
        </button>
      </div>

      <!-- Main Router Emulator -->
      @if (view() === 'landing') {
        <app-landing (started)="setView('auth')"></app-landing>
      } @else if (view() === 'auth') {
        <app-auth (authSuccess)="setView('dashboard')"></app-auth>
      } @else if (view() === 'dashboard') {
        <div class="flex h-screen overflow-hidden">
          <app-sidebar [activePage]="activePage()" 
                       [isCollapsed]="sidebarCollapsed()" 
                       (toggleSidebar)="toggleSidebar()"
                       (pageChange)="activePage.set($event)" 
                       (logout)="setView('landing')"></app-sidebar>
          
          <main class="flex-1 overflow-y-auto no-scrollbar relative">
            @if (activePage() !== 'tutor') {
              <header class="sticky top-0 z-40 h-20 md:h-24 glass border-b border-white/5 flex items-center justify-between px-6 md:px-12 backdrop-blur-3xl transition-all shadow-2xl">
                <div class="flex items-center gap-3 md:gap-6">
                   <!-- Sidebar Toggle -->
                   <button (click)="toggleSidebar()" 
                           class="w-10 h-10 md:w-12 md:h-12 rounded-xl glass hover:bg-white/10 flex items-center justify-center text-white transition shadow-lg border border-white/5">
                     <i class="fa-solid fa-bars"></i>
                   </button>

                   @if (activePage() !== 'overview') {
                      <button (click)="activePage.set('overview')" 
                              class="group w-10 h-10 md:w-12 md:h-12 rounded-xl bg-white/5 hover:bg-indigo-600 transition-all duration-300 flex items-center justify-center text-white shadow-lg border border-white/10 active:scale-90">
                        <i class="fa-solid transition-transform duration-300" 
                           [class.group-hover:-translate-x-1]="language() === 'en'"
                           [class.group-hover:translate-x-1]="language() === 'ar'"
                           [class.fa-arrow-right]="language() === 'ar'" 
                           [class.fa-arrow-left]="language() === 'en'"></i>
                      </button>
                   }
                   <div class="w-1.5 h-8 md:w-2 md:h-10 bg-indigo-600 rounded-full"></div>
                   <h1 class="text-lg md:text-2xl font-black capitalize text-white tracking-tight truncate max-w-[150px] md:max-w-none">{{ getPageTitle(activePage()) }}</h1>
                </div>
                <div class="flex items-center gap-4 md:gap-8">
                  <button (click)="activePage.set('pricing')" class="flex items-center gap-2 glass p-2 px-4 rounded-xl border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 transition shadow-lg">
                     <i class="fa-solid fa-credit-card"></i>
                     <span class="font-black text-xs uppercase tracking-widest">الاشتراكات</span>
                  </button>
                  <div class="flex items-center gap-3 glass p-2 px-3 md:px-6 rounded-2xl border border-white/10">
                     <i class="fa-solid fa-coins text-amber-400 text-sm md:text-lg"></i>
                     <span class="font-black text-[10px] md:text-sm text-white tabular-nums">{{ ai.userXP() }} XP</span>
                  </div>
                  <button (click)="activePage.set('profile')" class="flex items-center gap-3 md:gap-4 glass p-1.5 md:p-2 px-4 md:px-6 rounded-2xl hover:bg-white/10 transition border border-white/10 shadow-xl">
                    <img [src]="ai.profileImage() || 'https://picsum.photos/100'" class="w-8 h-8 md:w-10 md:h-10 rounded-xl shadow-md border border-white/10 object-cover">
                    <div class="hidden md:block text-right">
                      <p class="text-sm font-black text-white">{{ ai.userName() }}</p>
                      <p class="text-[9px] text-slate-500 uppercase tracking-widest font-black">Pro Student</p>
                    </div>
                  </button>
                </div>
              </header>
            }

            <div [class]="activePage() === 'tutor' ? 'h-screen' : 'h-[calc(100vh-5rem)] md:h-[calc(100vh-6rem)]'">
              @switch (activePage()) {
                @case ('overview') { 
                  <div class="p-6 md:p-12 space-y-12 md:space-y-16 animate-in fade-in duration-1000">
                    <!-- Hero Section -->
                    <div class="bg-gradient-to-br from-indigo-600 via-indigo-900 to-slate-950 p-8 md:p-16 rounded-[2.5rem] md:rounded-[4.5rem] text-white shadow-3xl relative overflow-hidden group border border-white/10">
                       <div class="relative z-10 space-y-6 md:space-y-8">
                          <h2 class="text-4xl md:text-7xl font-black tracking-tighter leading-tight md:leading-none">مرحباً بك في <br> <span class="text-indigo-400">مركز القيادة الذكي</span></h2>
                          <p class="text-indigo-100 text-lg md:text-2xl opacity-90 leading-relaxed font-bold max-w-2xl">استكشف أدوات التعلم المتقدمة وابدأ رحلتك المعرفية اليوم.</p>
                          <div class="flex flex-col sm:flex-row gap-4 md:gap-6">
                             <button (click)="activePage.set('tutor')" class="bg-white text-slate-950 px-8 md:px-12 py-4 md:py-5 rounded-2xl md:rounded-[2rem] font-black text-lg md:text-xl hover:scale-105 transition shadow-2xl">ابدأ جلسة تعلم</button>
                          </div>
                       </div>
                       <!-- Decorative element -->
                       <div class="absolute -right-20 -bottom-20 w-96 h-96 bg-indigo-500/20 rounded-full blur-[100px] group-hover:bg-indigo-500/30 transition-all duration-1000"></div>
                    </div>

                    <!-- Navigation Grid -->
                    <div class="space-y-12">
                      <div class="flex items-center gap-4">
                        <div class="w-1.5 h-6 bg-indigo-500 rounded-full"></div>
                        <h3 class="text-xl md:text-2xl font-black text-white">الوصول السريع للأدوات</h3>
                      </div>
                      
                      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        @for (item of filteredNavItems; track item.id) {
                          <button (click)="activePage.set(item.id)" 
                                  class="group relative flex items-start gap-6 p-8 rounded-[2.5rem] glass border border-white/5 hover:border-indigo-500/30 hover:bg-white/5 transition-all duration-500 hover:-translate-y-2 shadow-xl text-right">
                            <div [class]="'w-16 h-16 md:w-20 md:h-20 rounded-3xl ' + item.color + ' flex items-center justify-center text-white text-2xl md:text-3xl shadow-lg group-hover:scale-110 transition-transform duration-500 shrink-0'">
                              <i [class]="'fa-solid ' + item.icon"></i>
                            </div>
                            <div class="space-y-2">
                              <h4 class="text-lg font-black text-white group-hover:text-indigo-400 transition-colors">{{ item.label }}</h4>
                              <p class="text-xs text-slate-500 font-bold leading-relaxed">{{ item.desc }}</p>
                            </div>
                            
                            <!-- Hover Glow -->
                            <div class="absolute inset-0 rounded-[2.5rem] bg-indigo-500/0 group-hover:bg-indigo-500/5 transition-colors duration-500"></div>
                          </button>
                        }
                      </div>
                    </div>
                  </div>
                }
                @case ('tutor') { <app-tutor-page (back)="activePage.set('overview')" /> }
                @case ('quiz') { <div class="p-6 md:p-12"><app-quiz-page /></div> }
                @case ('research') { <div class="p-6 md:p-12"><app-research-page /></div> }
                @case ('levels') { <div class="p-6 md:p-12"><app-levels-page /></div> }
                @case ('pricing') { <div class="p-6 md:p-12"><app-pricing-page /></div> }
                @case ('profile') { <div class="p-6 md:p-12"><app-profile-page /></div> }
                @case ('admin') { <div class="p-6 md:p-12"><app-admin-page /></div> }
                @case ('teacher') { <div class="p-6 md:p-12"><app-teacher-page /></div> }
                @case ('settings') { <div class="p-6 md:p-12"><app-settings-page /></div> }
                @case ('notifications') { <div class="p-6 md:p-12"><app-notifications-page /></div> }
                @case ('marketplace') { <div class="p-6 md:p-12"><app-marketplace-page /></div> }
                @case ('transform') { <div class="p-6 md:p-12"><app-content-transform-page /></div> }
                @case ('lab') { <div class="p-6 md:p-12"><app-lab-page /></div> }
                @case ('planner') { <app-planner-page (pageChange)="activePage.set($event)" /> }
                @case ('timer') { <div class="p-6 md:p-12"><app-timer-page /></div> }
              }
            </div>
          </main>
        </div>
      }
    </div>
  `,
  host: { 'class': 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  public ai = inject(AIService);
  public chatService = inject(ChatService);
  
  view = signal<AppView>('landing'); 
  activePage = signal<DashboardPage>('overview'); 
  sidebarCollapsed = signal(true);
  isDarkMode = signal(true);
  language = signal<'en' | 'ar'>('ar');

  navItems = [
    { id: 'tutor', label: 'المعلم الذكي', icon: 'fa-robot', color: 'bg-indigo-500', desc: 'مركز القيادة: تحكم في مسارك التعليمي بمساعدة الذكاء الاصطناعي.' },
    { id: 'quiz', label: 'الاختبارات الذكية', icon: 'fa-file-lines', color: 'bg-emerald-500', desc: 'مركز القيادة: قم بقياس مهاراتك وتجاوز التحديات الأكاديمية.' },
    { id: 'levels', label: 'مستوى الطالب', icon: 'fa-chart-simple', color: 'bg-amber-500', desc: 'مركز القيادة: استعرض مستواك الحقيقي وتقدمك الأكاديمي.' },
    { id: 'planner', label: 'مخطط الرحلة', icon: 'fa-map-location-dot', color: 'bg-blue-500', desc: 'مركز القيادة: خريطة طريق ذكية لإدارة وقتك ومواردك.' },
    { id: 'timer', label: 'المؤقت الذكي', icon: 'fa-stopwatch', color: 'bg-rose-500', desc: 'مركز القيادة: أدوات تركيز متقدمة لرفع كفاءة جلساتك الدراسية.' },
    { id: 'research', label: 'الباحث الأكاديمي', icon: 'fa-microscope', color: 'bg-purple-500', desc: 'مركز القيادة: بوابة الوصول إلى المعرفة العالمية والمصادر الموثوقة.' },
    { id: 'transform', label: 'تحويل المحتوى', icon: 'fa-wand-magic-sparkles', color: 'bg-orange-500', desc: 'مركز القيادة: حول بياناتك الخام إلى ملخصات وخرائط ذهنية.' },
    { id: 'lab', label: 'المختبر الافتراضي', icon: 'fa-flask', color: 'bg-teal-500', desc: 'مركز القيادة: بيئة تجريبية آمنة لاستكشاف العلوم والتقنية.' },
    { id: 'teacher', label: 'لوحة المعلم', icon: 'fa-chalkboard-user', color: 'bg-sky-500', desc: 'مركز القيادة: أدوات إشرافية متكاملة لإدارة العملية التعليمية.' },
    { id: 'settings', label: 'الإعدادات', icon: 'fa-gear', color: 'bg-zinc-500', desc: 'مركز القيادة: خصص بيئة عملك بما يتناسب مع احتياجاتك.' },
    { id: 'profile', label: 'الملف الشخصي', icon: 'fa-user', color: 'bg-indigo-400', desc: 'مركز القيادة: استعرض هويتك الأكاديمية وتتبع تقدمك العام.' },
  ];

  get filteredNavItems() {
    return this.navItems.filter(item => {
      if (item.id === 'admin') return this.ai.userRole() === 'admin';
      if (item.id === 'teacher') return this.ai.userRole() === 'teacher' || this.ai.userRole() === 'admin';
      return true;
    });
  }

  constructor() {
    (window as unknown as Record<string, unknown>)['appComponent'] = this;
  }

  toggleTheme() { this.isDarkMode.update(v => !v); }
  toggleSidebar() { this.sidebarCollapsed.update(v => !v); }
  toggleLanguage() { 
    this.language.update(l => l === 'en' ? 'ar' : 'en');
    this.ai.currentLanguage.set(this.language());
  }
  setView(v: AppView) { this.view.set(v); }

  getPageTitle(page: DashboardPage): string {
    const isAr = this.language() === 'ar';
    const titles: Record<DashboardPage, { ar: string, en: string }> = {
      overview: { ar: 'نظرة عامة', en: 'Overview' },
      tutor: { ar: 'المعلم الذكي', en: 'AI Tutor' },
      quiz: { ar: 'الاختبارات', en: 'Quizzes' },
      research: { ar: 'الباحث الأكاديمي', en: 'Academic Research' },
      levels: { ar: 'مستوى الطالب', en: 'Student Level' },
      pricing: { ar: 'الاشتراكات', en: 'Pricing' },
      profile: { ar: 'الملف الشخصي', en: 'Profile' },
      admin: { ar: 'الإدارة', en: 'Admin' },
      teacher: { ar: 'لوحة المعلم', en: 'Teacher Panel' },
      settings: { ar: 'الإعدادات', en: 'Settings' },
      notifications: { ar: 'التنبيهات', en: 'Notifications' },
      marketplace: { ar: 'المتجر', en: 'Marketplace' },
      transform: { ar: 'تحويل المحتوى', en: 'Content Transform' },
      lab: { ar: 'المختبر الافتراضي', en: 'Virtual Lab' },
      planner: { ar: 'مخطط الرحلة', en: 'Study Planner' },
      timer: { ar: 'المؤقت الذكي', en: 'Smart Timer' }
    };
    return isAr ? titles[page].ar : titles[page].en;
  }
}
