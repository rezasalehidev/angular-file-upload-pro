import { Directive, TemplateRef, inject } from '@angular/core';
import type { UploadQueueItem, UploadStats } from '../core/types';

export interface DropzoneSlotContext {
  readonly open: () => void;
  readonly isDragging: boolean;
  readonly disabled: boolean;
  readonly stats: UploadStats;
}

export interface FileItemSlotContext {
  readonly $implicit: UploadQueueItem;
  readonly item: UploadQueueItem;
  readonly index: number;
  readonly start: () => void;
  readonly pause: () => void;
  readonly resume: () => void;
  readonly retry: () => void;
  readonly remove: () => void;
}

export interface SummarySlotContext {
  readonly $implicit: UploadStats;
  readonly stats: UploadStats;
  readonly startAll: () => void;
  readonly pauseAll: () => void;
  readonly retryFailed: () => void;
  readonly clearCompleted: () => void;
  readonly clearAll: () => void;
}

@Directive({
  selector: 'ng-template[afuDropzone]',
  standalone: true,
})
export class AfuDropzoneSlotDirective {
  readonly template = inject<TemplateRef<DropzoneSlotContext>>(TemplateRef);
}

@Directive({
  selector: 'ng-template[afuFileItem]',
  standalone: true,
})
export class AfuFileItemSlotDirective {
  readonly template = inject<TemplateRef<FileItemSlotContext>>(TemplateRef);
}

@Directive({
  selector: 'ng-template[afuSummary]',
  standalone: true,
})
export class AfuSummarySlotDirective {
  readonly template = inject<TemplateRef<SummarySlotContext>>(TemplateRef);
}

@Directive({
  selector: 'ng-template[afuEmpty]',
  standalone: true,
})
export class AfuEmptySlotDirective {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}
