import { Injectable } from '@angular/core';

export interface EmailDraftContext {
  recipientEmail?: string;
  subject: string;
  body: string;
  threadSubject?: string;
  senderEmail?: string;
  provider?: 'mailto' | 'gmail' | 'platform';
}

@Injectable({ providedIn: 'root' })
export class NoteActionClientService {
  openDraft(context: EmailDraftContext): boolean {
    if (context.provider && context.provider !== 'mailto') {
      return false;
    }

    return this.openMailClient(
      context.recipientEmail,
      this.withThreadReplyPrefix(context.subject, context.threadSubject),
      context.body
    );
  }

  openMailClient(recipient: string | undefined, subject: string, body: string): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    const encodedRecipient = recipient?.trim() ? encodeURIComponent(recipient.trim()) : '';
    const mailtoHref = `mailto:${encodedRecipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoHref;
    return true;
  }

  copyText(text: string): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return Promise.resolve(false);
    }

    return navigator.clipboard.writeText(text).then(
      () => true,
      () => false
    );
  }

  private withThreadReplyPrefix(subject: string, threadSubject?: string): string {
    const trimmed = subject.trim();
    if (!trimmed) {
      return threadSubject ? `Re: ${threadSubject}` : 'Re: Follow-up';
    }

    return /^re:\s*/i.test(trimmed) ? trimmed : `Re: ${trimmed}`;
  }

  private withThreadContext(body: string, threadSubject?: string, senderEmail?: string): string {
    const trimmedBody = body.trim();
    const threadLine = threadSubject ? `This continues our thread about ${threadSubject}.` : 'This continues our current thread.';
    const senderLine = senderEmail ? `

Sending from my default email account: ${senderEmail}.` : '';

    return `${trimmedBody}\n\n${threadLine}${senderLine}`;
  }
}
