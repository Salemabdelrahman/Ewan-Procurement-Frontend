import { Component, inject } from '@angular/core';
import { LanguageService } from '@core/i18n/language-service';
import { Button } from '@shared/ui/button/button';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { BusinessSection } from './sections/business-section';
import { DataSection } from './sections/data-section';
import { FeedbackSection } from './sections/feedback-section';
import { FilesSection } from './sections/files-section';
import { FormsSection } from './sections/forms-section';
import { NavigationSection } from './sections/navigation-section';
import { PopupsSection } from './sections/popups-section';
import { WorkflowInboxSection } from './sections/workflow-inbox-section';
import { WorkflowSection } from './sections/workflow-section';

/** Component names and samples are for developers, so they are not translated. */
@Component({
  selector: 'app-ui-kit-page',
  imports: [
    BusinessSection,
    Button,
    DataSection,
    FeedbackSection,
    FilesSection,
    FormsSection,
    NavigationSection,
    PopupsSection,
    Tab,
    Tabs,
    WorkflowInboxSection,
    WorkflowSection,
  ],
  template: `
    <header class="top">
      <h1>Ewan UI Kit</h1>
      <button appButton type="button" icon="language" (click)="language.toggle()">
        {{ language.other().toUpperCase() }}
      </button>
    </header>
    <main>
      <app-tabs label="Component groups">
        <ng-template appTab="forms" label="Forms"><app-forms-section /></ng-template>
        <ng-template appTab="popups" label="Popups"><app-popups-section /></ng-template>
        <ng-template appTab="files" label="Files"><app-files-section /></ng-template>
        <ng-template appTab="data" label="Data"><app-data-section /></ng-template>
        <ng-template appTab="feedback" label="Feedback"><app-feedback-section /></ng-template>
        <ng-template appTab="navigation" label="Navigation">
          <app-navigation-section />
        </ng-template>
        <ng-template appTab="business" label="Business"><app-business-section /></ng-template>
        <ng-template appTab="workflow" label="Workflow"><app-workflow-section /></ng-template>
        <ng-template appTab="inbox" label="Pending requests">
          <app-workflow-inbox-section />
        </ng-template>
      </app-tabs>
    </main>
  `,
  styles: `
    :host {
      display: block;
      max-width: 76rem;
      margin-inline: auto;
      padding: var(--space-6) var(--space-4);
    }

    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-block-end: var(--space-4);
    }
  `,
})
export class UiKitPage {
  protected readonly language = inject(LanguageService);
}
