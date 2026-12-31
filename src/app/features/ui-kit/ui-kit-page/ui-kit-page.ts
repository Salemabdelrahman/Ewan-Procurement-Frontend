import { Component, inject } from '@angular/core';
import { LanguageService } from '@core/i18n/language-service';
import { Button } from '@shared/ui/button/button';
import { Tab, Tabs } from '@shared/ui/tabs/tabs';
import { BusinessSection } from '../sections/business-section/business-section';
import { DataSection } from '../sections/data-section/data-section';
import { FeedbackSection } from '../sections/feedback-section/feedback-section';
import { FilesSection } from '../sections/files-section/files-section';
import { FormsSection } from '../sections/forms-section/forms-section';
import { NavigationSection } from '../sections/navigation-section/navigation-section';
import { PopupsSection } from '../sections/popups-section/popups-section';
import { WorkflowInboxSection } from '../sections/workflow-inbox-section/workflow-inbox-section';
import { WorkflowRequestsSection } from '../sections/workflow-requests-section/workflow-requests-section';
import { WorkflowSection } from '../sections/workflow-section/workflow-section';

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
    WorkflowRequestsSection,
    WorkflowSection,
  ],
  templateUrl: './ui-kit-page.html',
  styleUrl: './ui-kit-page.scss',
})
export class UiKitPage {
  protected readonly language = inject(LanguageService);
}
