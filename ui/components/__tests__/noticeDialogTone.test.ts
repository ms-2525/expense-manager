import { noticeDialogTone } from '@/ui/components/noticeDialogTone';

describe('noticeDialogTone', () => {
  it('uses warning for friendly / validation notices', () => {
    expect(noticeDialogTone('notice')).toBe('warning');
  });

  it('uses danger only for real errors', () => {
    expect(noticeDialogTone('error')).toBe('danger');
  });
});
