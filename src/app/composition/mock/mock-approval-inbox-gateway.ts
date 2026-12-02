import { Injectable } from '@angular/core';
import { ApprovalInboxGateway } from '@features/workflow/application/approval-inbox-gateway';
import {
  Assignee,
  PendingRequest,
  RequestDetailField,
} from '@features/workflow/domain/pending-request.model';
import { delay, Observable, of } from 'rxjs';

const request = (
  id: string,
  code: string,
  type: string,
  requester: string,
  unit: [string, string] | null,
  step: string,
  canReassign = false,
  canReject = true,
): PendingRequest => ({
  id,
  requestId: `req-${id}`,
  requestCode: code,
  requestTypeName: type,
  requesterName: requester,
  unitId: unit?.[0] ?? null,
  unitName: unit?.[1] ?? null,
  stepName: step,
  stepStatusName: 'قيد الانتظار',
  createdAt: '2026-11-18T09:00:00Z',
  dueAt: '2026-11-19T09:00:00Z',
  canReassign,
  canReject,
});

/** Development only. Decisions remove the request from the list until the page is reloaded. */
@Injectable()
export class MockApprovalInboxGateway extends ApprovalInboxGateway {
  private items: PendingRequest[] = [
    request(
      '1',
      '202611186114',
      'طلب احتياج',
      'أحمد عبدالنبي أحمد سليمان',
      ['u3', 'تقنية المعلومات'],
      'المدير المباشر',
      true,
    ),
    request(
      '2',
      '202611186115',
      'طلب احتياج',
      'سارة محمد العتيبي',
      ['u5', 'المشتريات'],
      'مدير المستودع',
    ),
    request(
      '3',
      '202611186116',
      'طلب احتياج',
      'خالد عمر الشهري',
      ['u4', 'الدعم الفني'],
      'المدير المباشر',
      true,
    ),
    request('4', 'PO-2026-0041', 'أمر شراء', 'مؤسسة النخبة للتوريدات', null, 'لجنة المشتريات'),
    request(
      '5',
      'PO-2026-0042',
      'أمر شراء',
      'شركة الأفق التجارية',
      null,
      'الإدارة المالية',
      false,
      false,
    ),
    request(
      '6',
      '202610186120',
      'طلب سلفة',
      'منى سالم القحطاني',
      ['u8', 'سكنات الأعمال'],
      'الموارد البشرية',
    ),
  ];

  override pending(requestCode?: string): Observable<readonly PendingRequest[]> {
    const code = requestCode?.trim();
    return this.reply(
      code ? this.items.filter((item) => item.requestCode.includes(code)) : [...this.items],
    );
  }

  override approve(item: PendingRequest): Observable<void> {
    return this.remove(item);
  }

  override reject(item: PendingRequest): Observable<void> {
    return this.remove(item);
  }

  override details(item: PendingRequest): Observable<readonly RequestDetailField[]> {
    return this.reply([
      { key: 'type', label: 'نوع الطلب', value: item.requestTypeName },
      { key: 'date', label: 'تاريخ الطلب', value: '2026-11-18' },
      { key: 'requester', label: 'مقدم الطلب', value: item.requesterName },
      { key: 'unit', label: 'القسم', value: item.unitName ?? '—' },
      { key: 'warehouse', label: 'المستودع', value: 'المستودع الرئيسي - الرياض' },
      { key: 'priority', label: 'الأولوية', value: 'عاجل' },
      { key: 'total', label: 'القيمة التقديرية', value: '12,500.00 ر.س' },
      { key: 'notes', label: 'ملاحظات', value: 'استبدال أجهزة قسم الدعم الفني' },
      {
        key: 'lines',
        label: 'الأصناف',
        value: [
          { الصنف: 'حاسب محمول', الكمية: '4', الوحدة: 'قطعة', 'السعر التقديري': '2,500.00' },
          { الصنف: 'شاشة 27 بوصة', الكمية: '4', الوحدة: 'قطعة', 'السعر التقديري': '625.00' },
        ],
      },
    ]);
  }

  override assignees(): Observable<readonly Assignee[]> {
    return this.reply([
      { id: 'e3', name: 'زياد فهد' },
      { id: 'e4', name: 'ريم خالد' },
      { id: 'e6', name: 'عبدالله سعيد' },
    ]);
  }

  override reassign(item: PendingRequest): Observable<void> {
    return this.remove(item);
  }

  private remove(item: PendingRequest): Observable<void> {
    this.items = this.items.filter((entry) => entry.id !== item.id);
    return this.reply(undefined);
  }

  private reply<T>(value: T): Observable<T> {
    return of(value).pipe(delay(400));
  }
}
