// Common language functionality
class LanguageManager {
  constructor() {
    this.currentLang = 'en';
    this.translations = {
      en: {
        welcome: 'Welcome to the Game',
        pressStart: 'Press Start',
        langEn: 'EN',
        langRu: 'RU',
        menu: 'Menu',
        option1: 'Option 1',
        option2: 'Option 2',
        option3: 'Option 3',
        settings: 'Settings',
        quadrant1: 'Quadrant 1',
        quadrant2: 'Quadrant 2',
        quadrant3: 'Quadrant 3',
        quadrant4: 'Quadrant 4',
        content1: 'Content for first quadrant',
        content2: 'Content for second quadrant',
        content3: 'Content for third quadrant',
        content4: 'Content for fourth quadrant'
      },
      ru: {
        welcome: 'Добро пожаловать в игру',
        pressStart: 'Нажмите Старт',
        langEn: 'АНГ',
        langRu: 'РУС',
        menu: 'Меню',
        option1: 'Опция 1',
        option2: 'Опция 2',
        option3: 'Опция 3',
        settings: 'Настройки',
        quadrant1: 'Квадрант 1',
        quadrant2: 'Квадрант 2',
        quadrant3: 'Квадрант 3',
        quadrant4: 'Квадрант 4',
        content1: 'Содержание первого квадранта',
        content2: 'Содержание второго квадранта',
        content3: 'Содержание третьего квадранта',
        content4: 'Содержание четвертого квадранта'
      }
    };
    
    this.init();
  }
  
  init() {
    // Load saved language preference
    const savedLang = localStorage.getItem('selectedLanguage');
    if (savedLang && this.translations[savedLang]) {
      this.currentLang = savedLang;
    }
    
    // Set up language switch buttons if they exist
    this.setupLanguageSwitchers();
    
    // Apply translations to elements with data-i18n attribute
    this.translatePage();
  }
  
  setupLanguageSwitchers() {
    const langButtons = document.querySelectorAll('.lang-btn');
    if (!langButtons.length) return;
    
    langButtons.forEach(btn => {
      const langCode = btn.id.replace('lang-', '');
      
      btn.addEventListener('click', () => {
        this.setLanguage(langCode);
      });
      
      // Set active state based on current language
      if (langCode === this.currentLang) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }
  
  setLanguage(lang) {
    if (!this.translations[lang]) return;
    
    this.currentLang = lang;
    localStorage.setItem('selectedLanguage', lang);
    
    // Update active states
    document.querySelectorAll('.lang-btn').forEach(btn => {
      const btnLang = btn.id.replace('lang-', '');
      if (btnLang === lang) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    
    // Translate the page
    this.translatePage();
  }
  
  translatePage() {
    // Translate elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.getAttribute('data-i18n');
      if (this.translations[this.currentLang][key]) {
        element.textContent = this.translations[this.currentLang][key];
      }
    });
    
    // Show/hide elements based on language
    document.querySelectorAll('[data-lang]').forEach(element => {
      if (element.getAttribute('data-lang') === this.currentLang) {
        element.style.display = 'block';
      } else {
        element.style.display = 'none';
      }
    });
  }
  
  getCurrentLanguage() {
    return this.currentLang;
  }
  
  getTranslation(key) {
    return this.translations[this.currentLang][key] || key;
  }
}

// Initialize language manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.langManager = new LanguageManager();
});