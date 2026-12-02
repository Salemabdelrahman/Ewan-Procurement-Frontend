import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { Button } from '@shared/ui/button/button';
import { DialogShell } from '@shared/ui/dialog/dialog-shell/dialog-shell';

@Component({
  selector: 'app-sample-dialog',
  imports: [Button, DialogShell],
  templateUrl: './sample-dialog.html',
})
export class SampleDialog {
  protected readonly ref = inject(DialogRef);
}
