import { Directionality } from '@angular/cdk/bidi';
import { TestBed } from '@angular/core/testing';
import { provideTesting } from '../../../testing/provide-testing';
import { LanguageService } from './language-service';

describe('LanguageService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: provideTesting('ar') });
  });

  it('starts in Arabic and changes the whole document', async () => {
    const language = TestBed.inject(LanguageService);
    await language.init();
    expect([document.documentElement.lang, document.documentElement.dir]).toEqual(['ar', 'rtl']);

    await language.toggle();
    expect([document.documentElement.lang, document.documentElement.dir]).toEqual(['en', 'ltr']);
    expect(TestBed.inject(Directionality).value).toBe('ltr');
  });

  it('remembers the choice', async () => {
    await TestBed.inject(LanguageService).use('en');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: provideTesting('ar') });
    const language = TestBed.inject(LanguageService);
    await language.init();
    expect(language.current()).toBe('en');
  });
});
