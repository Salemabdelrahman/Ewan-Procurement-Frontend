import { Directive, effect, inject, input, TemplateRef, ViewContainerRef } from '@angular/core';
import { SessionStore } from './session-store';

/** `*appCan="'requisitions.create'"` shows the element only to users with the permission. */
@Directive({ selector: '[appCan]' })
export class Can {
  readonly appCan = input.required<string>();

  constructor() {
    const template = inject(TemplateRef);
    const container = inject(ViewContainerRef);
    const session = inject(SessionStore);
    effect(() => {
      const allowed = session.hasPermission(this.appCan());
      if (allowed && container.length === 0) {
        container.createEmbeddedView(template);
      } else if (!allowed) {
        container.clear();
      }
    });
  }
}
