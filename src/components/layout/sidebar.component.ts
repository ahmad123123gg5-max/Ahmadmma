
import { Component, input, output, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AIService } from '../../services/ai.service';

@Component({
  selector: 'app-sidebar',
  imports: [CommonModule],
  template: `
    <aside [class.w-0]="isCollapsed()" [class.border-none]="isCollapsed()" [class.lg:w-80]="!isCollapsed()" [class.w-80]="!isCollapsed()"
           class="fixed lg:relative h-full glass border-e border-white/5 flex flex-col z-50 transition-all duration-500 overflow-y-auto no-scrollbar bg-white/5 shadow-2xl">
      
      <!-- Content - Only visible when NOT collapsed -->
      @if (!isCollapsed()) {
        <div class="p-4 flex flex-col items-center h-full">
          <div class="w-full flex items-center justify-between mb-6">
            <div class="flex items-center gap-4 overflow-hidden transition-all duration-500">
              <div class="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-xl shadow-2xl shadow-indigo-500/20 shrink-0 transform hover:rotate-6 transition">S</div>
              <span class="text-xl font-black tracking-tighter text-white whitespace-nowrap">SmartEdge <span class="text-indigo-400">AI</span></span>
            </div>
            <button (click)="toggleSidebar.emit()" class="w-12 h-12 rounded-xl glass hover:bg-white/10 transition flex items-center justify-center text-white text-xl shrink-0">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <nav class="w-full flex-1 px-2 space-y-10 mt-6 animate-in fade-in duration-500">
            @for (section of filteredNavSections; track section.label) {
              <div>
                <p class="px-4 text-[9px] font-black uppercase tracking-[0.4em] text-slate-600 mb-4 whitespace-nowrap">{{ section.label }}</p>
                <div class="space-y-2">
                  @for (item of section.items; track item.id) {
                    <button (click)="onItemClick(item.id)" 
                            [class.bg-indigo-600]="activePage() === item.id" 
                            [class.text-white]="activePage() === item.id"
                            [class.shadow-3xl]="activePage() === item.id"
                            class="w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-white/5 transition-all duration-300 group text-slate-400 relative">
                      <i [class]="item.icon + ' text-xl w-6 text-center group-hover:text-indigo-400 transition ' + (activePage() === item.id ? 'text-white' : '')"></i>
                      <span class="font-bold text-sm group-hover:text-white transition tracking-tight whitespace-nowrap">{{ item.label }}</span>
                    </button>
                  }
                </div>
              </div>
            }
          </nav>

          <div class="w-full p-4 mt-auto border-t border-white/5 bg-slate-950/20 animate-in fade-in duration-500">
            <button (click)="logout.emit()" class="w-full flex items-center gap-4 p-4 rounded-2xl text-rose-500 hover:bg-rose-500/10 transition-all group">
              <i class="fa-solid fa-right-from-bracket text-xl w-6 text-center group-hover:rotate-12 transition"></i>
              <span class="font-black uppercase tracking-widest text-[10px] whitespace-nowrap">تسجيل الخروج</span>
            </button>
          </div>
        </div>
      }
    </aside>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`.shadow-3xl { box-shadow: 0 20px 40px rgba(79,70,229,0.3); }`]
})
export class SidebarComponent {
  ai = inject(AIService);
  activePage = input.required<string>();
  isCollapsed = input.required<boolean>();
  pageChange = output<string>();
  logout = output<void>();
  toggleSidebar = output<void>();

  onItemClick(id: string) {
    this.pageChange.emit(id);
    // Auto-close on navigation as requested
    this.toggleSidebar.emit();
  }

  get filteredNavSections() {
    return this.navSections.map(section => ({
      ...section,
      items: section.items.filter(item => {
        if (item.id === 'admin') return this.ai.userRole() === 'admin';
        if (item.id === 'teacher') return this.ai.userRole() === 'teacher' || this.ai.userRole() === 'admin';
        return true;
      })
    })).filter(section => section.items.length > 0);
  }

  navSections = [
    { label: 'الأساسي والتحليل', items: [
      { id: 'overview', label: 'مركز القيادة الذكي', icon: 'fa-solid fa-chart-line' },
      { id: 'levels', label: 'مستوى الطالب', icon: 'fa-solid fa-chart-simple' },
    ]},
    { label: 'الأدوات التعليمية', items: [
      { id: 'tutor', label: 'المعلم المستمر', icon: 'fa-solid fa-brain' },
      { id: 'quiz', label: 'اختبارات الذكاء', icon: 'fa-solid fa-bolt' },
      { id: 'timer', label: 'المؤقت الذكي', icon: 'fa-solid fa-stopwatch' },
      { id: 'journey', label: 'مخطط الدراسة', icon: 'fa-solid fa-calendar-check' },
      { id: 'research', label: 'مختبر الأبحاث', icon: 'fa-solid fa-microscope' },
    ]},
    { label: 'المختبرات المتقدمة', items: [
      { id: 'lab', label: 'المحاكي الافتراضي', icon: 'fa-solid fa-flask-vial' },
      { id: 'transform', label: 'مختبر المحتوى', icon: 'fa-solid fa-wand-magic-sparkles' },
      { id: 'conversation', label: 'مدرب اللغات', icon: 'fa-solid fa-microphone-lines' },
    ]},
    { label: 'التعاون والمجتمع', items: [
      { id: 'community', label: 'شبكة الطلاب', icon: 'fa-solid fa-users-viewfinder' },
    ]}
  ];
}
